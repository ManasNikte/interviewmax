"""Narrate a film with Kokoro (am_michael, as in Heat Ledger) and lay it on a timeline.
Run inside a film folder: reads lines.json, writes voice.wav + timeline.json. A line is spoken in pieces
split at "/", with a short pause between; clips are cached by text, so re-runs only speak changed lines."""
import hashlib, json, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
SR = 24000
VOICE, SPEED = "am_michael", 0.95
k = Kokoro(str(ROOT / "kmodel/kokoro-v1.0.onnx"), str(ROOT / "kmodel/voices-v1.0.bin"))
CACHE = Path("clips"); CACHE.mkdir(exist_ok=True)
lines = json.loads(Path("lines.json").read_text())
PAUSE, GAP = 0.28, 0.55
nscenes = max(l["scene"] for l in lines) + 1
LEAD = {n: 1.3 for n in range(nscenes)}; LEAD[0] = 2.4
TAIL = {n: 1.7 for n in range(nscenes)}; TAIL[nscenes - 1] = 6.5
for l in lines:   # optional per-line extra hold after it (seconds), for animations that need time
    l.setdefault("hold", 0)


def trim(a, thr=0.008):
    idx = np.where(np.abs(a) > thr)[0]
    return a if not len(idx) else a[max(0, idx[0] - int(0.03 * SR)): idx[-1] + int(0.06 * SR)]


def speak(text):
    key = hashlib.sha1(f"{VOICE}|{SPEED}|{text}".encode()).hexdigest()[:16]
    f = CACHE / f"{key}.wav"
    if f.exists():
        return sf.read(f, dtype="float32")[0]
    out = []
    parts = [p.strip() for p in text.split("/") if p.strip()]
    for i, p in enumerate(parts):
        a, sr = k.create(p, voice=VOICE, speed=SPEED, lang="en-us")
        out.append(trim(a.astype(np.float32)))
        if i < len(parts) - 1:
            out.append(np.zeros(int(PAUSE * SR), np.float32))
    a = np.concatenate(out)
    sf.write(f, a, SR)
    return a


t, scenes, audio = 0.0, [], []
for n in range(nscenes):
    L = [l for l in lines if l["scene"] == n]
    start = t
    t += LEAD[n]
    for i, l in enumerate(L):
        a = speak(l["say"])
        d = len(a) / SR
        l["start"], l["end"] = round(t, 3), round(t + d, 3)
        audio.append((t, a))
        t += d + l["hold"] + (GAP if i < len(L) - 1 else 0)
    t += TAIL[n]
    scenes.append({"n": n, "start": round(start, 3), "end": round(t, 3)})
mix = np.zeros(int(t * SR) + SR, np.float32)
for st, a in audio:
    i = int(st * SR)
    mix[i:i + len(a)] += a * 0.92
Path("timeline.json").write_text(json.dumps({"total": round(t, 3), "scenes": scenes, "lines": lines}, indent=1))
sf.write("voice.wav", mix, SR)
print(f"total {t:.1f} s ({t/60:.2f} min):", {s["n"]: round(s["end"] - s["start"], 1) for s in scenes})
