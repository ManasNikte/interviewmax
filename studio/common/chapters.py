"""Build player/chapters.json from each film's timeline.json: one chapter per scene, with its title, start time and transcript."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
FILMS = [("dsa", "DSA", "20 patterns"), ("sysdesign", "System design", "20 concepts"), ("sql", "SQL", "20 commands"),
         ("apis", "APIs", "20 concepts"), ("micro", "Microservices", "20 concepts")]
out = []
for key, name, unit in FILMS:
    d = ROOT / "films" / key
    if not (d / "timeline.json").exists():
        continue
    tl = json.loads((d / "timeline.json").read_text())
    src = (d / "scenes.js").read_text()
    # titles come from the film's own scene titles (NAMES array or TITLES entries)
    m = re.search(r"const NAMES = \[(.*?)\];", src, re.S)
    names = re.findall(r'"([^"]+)"', m.group(1)) if m else []
    if len(names) != 20:
        names = [t for t in re.findall(r't:\s*"([^"]+)"', src)][1:21]
    chs = []
    for s in tl["scenes"]:
        n = s["n"]
        lines = [l["cap"] for l in tl["lines"] if l["scene"] == n]
        title = "Introduction" if n == 0 else ("Recap" if n == len(tl["scenes"]) - 1 else names[n - 1] if n - 1 < len(names) else f"Scene {n}")
        chs.append({"n": n, "title": title, "start": s["start"], "end": s["end"], "text": " ".join(lines)})
    out.append({"key": key, "name": name, "unit": unit, "file": f"films/{key}.mp4", "duration": tl["total"], "chapters": chs})
(ROOT.parent / "player" / "chapters.json").write_text(json.dumps(out, indent=1))
print([(f["name"], len(f["chapters"]), round(f["duration"] / 60, 1)) for f in out])
