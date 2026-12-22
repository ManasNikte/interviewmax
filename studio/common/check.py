"""Transcribe every narration clip back with faster-whisper and flag lines the voice may have garbled."""
import json, re, difflib, hashlib, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
m = WhisperModel("small.en", compute_type="int8")
NUM = {"zero": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10",
       "twenty": "20", "hundred": "100"}
def norm(s):
    s = s.lower().replace("/", " ").replace("-", " ")
    s = re.sub(r"[^a-z0-9 ]", " ", s)
    return [NUM.get(w, w) for w in s.split()]
tl = json.load(open("timeline.json")); bad = 0
for l in tl["lines"]:
    key = hashlib.sha1(f"am_michael|0.95|{l['say']}".encode()).hexdigest()[:16]
    a, sr = sf.read(f"clips/{key}.wav", dtype="float32")
    txt = " ".join(s.text for s in m.transcribe(resample_poly(a, 2, 3).astype("float32"), language="en", beam_size=5)[0])
    r = difflib.SequenceMatcher(None, norm(l["say"]), norm(txt)).ratio()
    if r < 0.86:
        bad += 1; print(f"{r:.2f} | scene {l['scene']} | said: {l['say']}\n     | heard: {txt.strip()}")
print(f"checked {len(tl['lines'])} lines, {bad} flagged")
