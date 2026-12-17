"""Generate the voiceover for black-hole.mp4 and mux it in.

Each line starts when its caption appears. If a line runs longer than its
slot, it is re-spoken slightly faster so it never overlaps the next one.

Needs: pip install kokoro-onnx soundfile, plus the model files
kokoro-v1.0.onnx and voices-v1.0.bin from
https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0).

Usage: python narrate.py MODEL_DIR [video.mp4] [out.mp4] [voice]
"""
import subprocess, sys, tempfile, os
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# (start seconds, slot end seconds, text) — matches the captions in index.html
LINES = [
    (0.3, 5.5, "What if you fell into a black hole?"),
    (5.6, 10.1, "First... size matters."),
    (10.2, 13.5, "Fall into a small one, and you won't even reach it."),
    (13.5, 17.1, "Your body gets stretched like a noodle. Spaghettification."),
    (17.2, 20.7, "So pick a giant. Four million times the Sun."),
    (20.7, 24.1, "Now you float right up to it, in one piece."),
    (24.2, 28.7, "But your friend sees you slow down..."),
    (28.7, 33.1, "turn red... and freeze at the edge."),
    (33.2, 36.3, "For you? You cross the event horizon..."),
    (36.3, 39.3, "and feel nothing at all."),
    (39.4, 42.9, "Now every path leads inward. Even light."),
    (42.9, 46.3, "The universe shrinks to a bright circle above you."),
    (46.4, 51.1, "Deeper in, the stretching catches up."),
    (51.2, 56.9, "You have about one minute, until the singularity."),
    (57.0, 61.8, "What happens there? Nobody knows."),
]
DUR = 62.0
SR = 24000


def main():
    model_dir = sys.argv[1]
    here = os.path.dirname(os.path.abspath(__file__))
    video = sys.argv[2] if len(sys.argv) > 2 else os.path.join(here, "black-hole.mp4")
    out = sys.argv[3] if len(sys.argv) > 3 else os.path.join(here, "black-hole-voiceover.mp4")
    voice = sys.argv[4] if len(sys.argv) > 4 else "am_michael"
    tts = Kokoro(os.path.join(model_dir, "kokoro-v1.0.onnx"), os.path.join(model_dir, "voices-v1.0.bin"))

    track = np.zeros(int(DUR * SR), dtype=np.float32)
    for start, end, text in LINES:
        slot, speed = end - start - 0.15, 1.0
        while True:
            audio, sr = tts.create(text, voice=voice, speed=speed, lang="en-us")
            loud = np.flatnonzero(np.abs(audio) > 1e-3)  # trim silence at both ends only
            if loud.size:
                audio = audio[loud[0] : loud[-1] + 1]
            if len(audio) / sr <= slot or speed >= 1.5:
                break
            speed = round(speed + 0.05, 2)
        assert sr == SR
        i = int(start * SR)
        seg = audio[: len(track) - i]
        track[i : i + len(seg)] += seg
        print(f"{start:5.1f}s  {len(audio)/sr:4.1f}s of {slot:4.1f}s  x{speed}  {text}")

    track /= max(1.0, np.abs(track).max() / 0.95)
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "voice.wav")
        sf.write(wav, track, SR)
        # voice up front, plus a quiet low drone bed that swells toward the end
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", video, "-i", wav,
            "-f", "lavfi", "-t", str(DUR), "-i", "sine=f=55:r=48000",
            "-f", "lavfi", "-t", str(DUR), "-i", "anoisesrc=c=brown:r=48000:a=0.5",
            "-filter_complex",
            "[2][3]amix=2,lowpass=f=220,volume='0.10+0.12*t/62':eval=frame,afade=t=in:d=2,afade=t=out:st=59:d=3[bed];"
            "[1]aresample=48000,loudnorm=I=-16:TP=-1.5[vo];"
            "[vo][bed]amix=inputs=2:duration=longest:normalize=0,apad,atrim=0:62[a]",
            "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
            "-t", str(DUR), "-movflags", "+faststart", out,
        ], check=True)
    print("Wrote", out)


if __name__ == "__main__":
    main()
