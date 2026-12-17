"""Generate calm, rhythmic ambient beds (code-only synthesis) for the reels.

Writes music/bed0.wav .. bed3.wav: 84 BPM, dreamy minor-key pads, a soft plucked
arpeggio, a gentle pulse, and a simple reverb. Each bed is ~80 s and loops cleanly.
Usage: python music.py
"""
import os
import numpy as np
import soundfile as sf

SR, BPM, BARS = 48000, 84, 28           # 28 bars at 84 BPM ~ 80 s
BEAT = 60 / BPM
HERE = os.path.dirname(os.path.abspath(__file__))
# i - VI - III - VII in A minor: Am9, Fmaj7, Cmaj7, G6 (two bars each)
CHORDS = [[57, 60, 64, 67, 71], [53, 57, 60, 64, 67], [48, 55, 59, 64, 67], [55, 59, 62, 64, 69]]
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def env(n, a, r):
    e = np.ones(n)
    na, nr = int(a * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x); acc = 0.0
    for i, v in enumerate(x):  # one-pole, fine for a few million samples once
        acc = (1 - a) * v + a * acc; y[i] = acc
    return y


def bed(transpose, seed):
    rng = np.random.default_rng(seed)
    n = int(BARS * 4 * BEAT * SR)
    out = np.zeros(n)
    t_all = np.arange(n) / SR
    bar = 4 * BEAT
    for b in range(BARS):
        chord = [m + transpose for m in CHORDS[(b // 2) % 4]]
        s, length = int(b * bar * SR), int(bar * SR)
        if b % 2 == 0:  # pad: detuned sines with slow swell over 2 bars
            L = min(int(2 * bar * SR), n - s); t = np.arange(L) / SR
            pad = sum(np.sin(2 * np.pi * hz(m) * d * t + rng.random() * 6) for m in chord for d in (0.997, 1.0, 1.003))
            out[s:s + L] += 0.018 * pad * env(L, 1.2, 1.4)
            sub = np.sin(2 * np.pi * hz(chord[0] - 12) * t)
            out[s:s + L] += 0.06 * sub * env(L, 0.8, 1.2)
        # arpeggio: 8th-note plucks up the chord, an octave higher
        for k in range(8):
            m = chord[[0, 2, 1, 3, 4, 3, 2, 1][k]] + 12
            st = s + int(k * BEAT / 2 * SR); L = int(0.9 * SR)
            if st + L > n: continue
            t = np.arange(L) / SR
            pl = (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-t * 5)
            out[st:st + L] += 0.05 * pl * (0.7 + 0.3 * (k % 2 == 0))
        # soft pulse on beats 1 and 3, shaker on off-beats
        for q in range(4):
            st = s + int(q * BEAT * SR)
            if q in (0, 2):
                L = int(0.35 * SR); t = np.arange(L) / SR
                kick = np.sin(2 * np.pi * (48 + 50 * np.exp(-t * 30)) * t) * np.exp(-t * 9)
                out[st:st + L] += 0.22 * kick[: max(0, min(L, n - st))]
            st2 = st + int(BEAT / 2 * SR); L = int(0.06 * SR)
            if st2 + L < n:
                out[st2:st2 + L] += 0.012 * rng.standard_normal(L) * np.exp(-np.arange(L) / SR * 60)
    # reverb: convolve with a decaying-noise impulse response
    ir_len = int(2.2 * SR); ir = rng.standard_normal(ir_len) * np.exp(-np.arange(ir_len) / SR * 3)
    ir = lowpass(ir, 3500); ir /= np.abs(ir).sum() / 6
    F = 1 << int(np.ceil(np.log2(n + ir_len)))
    wet = np.fft.irfft(np.fft.rfft(out, F) * np.fft.rfft(ir, F), F)[:n]
    # wrap the reverb tail to the start, so the bed loops without a gap
    tail = np.fft.irfft(np.fft.rfft(out, F) * np.fft.rfft(ir, F), F)[n:n + ir_len]
    wet[:len(tail)] += tail
    mix = 0.75 * out + 0.35 * wet
    mix /= np.abs(mix).max() / 0.9
    return np.stack([mix, np.roll(mix, int(0.012 * SR))], axis=1).astype(np.float32)  # slight stereo width


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "music"), exist_ok=True)
    for i, tr in enumerate([0, -2, 3, 5]):
        sf.write(os.path.join(HERE, "music", f"bed{i}.wav"), bed(tr, i + 1), SR)
        print("wrote music/bed%d.wav" % i)
