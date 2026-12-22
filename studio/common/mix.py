"""A quiet ambient pad under the voice (made here, no music files), ducked while anyone speaks; writes mix.wav (48 kHz)."""
import json

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly, lfilter, butter

voice, sr = sf.read("voice.wav", dtype="float32")
voice = resample_poly(voice, 2, 1).astype(np.float32); sr = 48000
tl = json.load(open("timeline.json"))
n = len(voice); t = np.arange(n) / sr

CHORDS = [[130.81, 164.81, 196.0, 246.94], [110.0, 130.81, 164.81, 196.0], [87.31, 130.81, 174.61, 220.0], [98.0, 146.83, 196.0, 246.94]]
BAR = 8.0
pad = np.zeros(n, np.float32)
for i in range(int(n / sr / BAR) + 2):
    a, b = int(i * BAR * sr), int((i + 1) * BAR * sr + 2 * sr)
    seg = np.arange(max(0, b - a)) / sr
    env = np.clip(seg / 2.5, 0, 1) * np.clip((BAR + 2 - seg) / 2.5, 0, 1)
    tone = sum(np.sin(2 * np.pi * f * seg + k) * (0.6 if j else 1.0) + 0.25 * np.sin(2 * np.pi * f * 2.003 * seg)
               for j, (f, k) in enumerate(zip(CHORDS[i % 4], (0, 1, 2, 3))))
    tone *= env
    lo, hi = a, min(n, b)
    if lo < n:
        pad[lo:hi] += tone[: hi - lo].astype(np.float32)
bb, aa = butter(2, 900 / (sr / 2))
pad = lfilter(bb, aa, pad).astype(np.float32)
pad /= np.abs(pad).max() + 1e-9

# loudness: one quiet level for the whole film
level = np.zeros(n, np.float32)

for s in tl["scenes"]:
    level[int(s["start"] * sr): int(s["end"] * sr)] = 0.09
def smooth(x, w):   # a running mean by cumulative sums (fast on 30 million samples)
    c = np.concatenate([[0.0], np.cumsum(x, dtype=np.float64)]); h = w // 2
    i = np.arange(len(x)); lo = np.clip(i - h, 0, len(x)); hi = np.clip(i + h, 0, len(x))
    return ((c[hi] - c[lo]) / np.maximum(1, hi - lo)).astype(np.float32)
level = smooth(level, sr)
# duck under the voice
envv = smooth(np.abs(voice), int(0.3 * sr))
duck = 1 - 0.55 * np.clip(envv / 0.03, 0, 1)
fade = np.clip(t / 2.0, 0, 1) * np.clip((t[-1] - t) / 3.0, 0, 1)
mix = voice + pad * level * duck * fade
mix /= max(1.0, np.abs(mix).max() / 0.95)
sf.write("mix.wav", mix.astype(np.float32), sr)
print("mix", round(n / sr, 1), "s; peak", round(float(np.abs(mix).max()), 3))
