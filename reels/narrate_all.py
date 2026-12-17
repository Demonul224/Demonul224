"""Voice every beat of every reel with Kokoro TTS, then write:
  audio/<id>.wav  - the narration track for each reel
  timings.js      - beat start/length per reel, so the video follows the voice

Usage: python narrate_all.py MODEL_DIR [voice]
Needs: pip install kokoro-onnx soundfile, and kokoro-v1.0.onnx + voices-v1.0.bin
from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0).
"""
import json, os, re, subprocess, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
LEAD, GAP, TAIL, SR, MIN_TOTAL = 0.3, 0.45, 1.5, 24000, 61.0

def load_reels():
    js = "const R=require(%r);console.log(JSON.stringify(R.map(r=>({id:r.id,name:r.name,beats:r.beats.map(b=>b[1])}))))" % os.path.join(HERE, "reels.js")
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)

def speakable(text):
    t = text.replace("*", "")
    t = t.replace("LGM-1", "L G M one").replace("O B A F G K M", "O, B, A, F, G, K, M")
    t = t.replace("P L.", "P, L.").replace("al-Sufi", "al Sufi")
    return t

def main():
    model_dir = sys.argv[1]
    voice = sys.argv[2] if len(sys.argv) > 2 else "am_michael"
    tts = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))
    os.makedirs(os.path.join(HERE, "audio"), exist_ok=True)
    timings = {}
    for reel in load_reels():
        audios = []
        for line in reel["beats"]:
            audio, sr = tts.create(speakable(line), voice=voice, speed=1.0, lang="en-us")
            loud = np.flatnonzero(np.abs(audio) > 1e-3)
            if loud.size: audio = audio[loud[0]: loud[-1] + 1]
            audios.append(audio)
        durs = [max(len(a) / SR, 1.6) for a in audios]
        natural = LEAD + sum(durs) + GAP * (len(durs) - 1) + TAIL
        # never shorter than MIN_TOTAL: spread extra pause across the gaps (max +0.9s each), rest on the tail
        short = max(0.0, MIN_TOTAL - natural)
        gap = GAP + min(0.9, short / max(1, len(durs) - 1))
        tail = TAIL + max(0.0, MIN_TOTAL - (LEAD + sum(durs) + gap * (len(durs) - 1) + TAIL))
        clips, beats, t = [], [], LEAD
        for audio, d in zip(audios, durs):
            beats.append({"s": round(t, 3), "d": round(d, 3)})
            clips.append((t, audio))
            t += d + gap
        total = round(t - gap + tail, 3)
        track = np.zeros(int(total * SR) + 1, dtype=np.float32)
        for s, a in clips:
            i = int(s * SR); track[i: i + len(a)] += a
        track /= max(1.0, np.abs(track).max() / 0.95)
        sf.write(os.path.join(HERE, "audio", reel["id"] + ".wav"), track, SR)
        timings[reel["id"]] = {"beats": beats, "total": total}
        print(f"{reel['id']:28s} {total:5.1f}s  natural {natural:5.1f}s")
    with open(os.path.join(HERE, "timings.js"), "w") as f:
        f.write("window.TIMINGS=" + json.dumps(timings) + ";\n")
    print("total minutes:", round(sum(v["total"] for v in timings.values()) / 60, 1))

if __name__ == "__main__":
    main()
