"""python3 tools/build_catalog.py [path/to/studio]
Build content/catalog.json from each film's timeline (lesson N = scene N), grab a poster frame per lesson from the
film, and copy the 1080p60 web films into videos/. Courses without a rendered film still get lessons (no video yet)."""
import json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STUDIO = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / "studio"
WEB = STUDIO.parent / "player" / "films"          # web copies made by studio/common/web.sh
COURSES = [("dsa", "DSA"), ("sql", "SQL"), ("apis", "APIs"), ("sysdesign", "System design"), ("micro", "Microservices"), ("prod", "Production"), ("ai", "AI engineering")]


def ffmpeg():
    try:
        return subprocess.check_output([str(STUDIO / "kvenv/bin/python"), "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"], text=True).strip()
    except Exception:
        return shutil.which("ffmpeg")


FF = ffmpeg()
out = {"courses": []}
for cid, short in COURSES:
    fdir = STUDIO / "films" / cid
    content = json.loads((ROOT / f"content/lessons/{cid}.json").read_text()) if (ROOT / f"content/lessons/{cid}.json").exists() else []
    tl_path = fdir / "timeline.json"
    film_src = ROOT / "videos" / f"{cid}.mp4"
    if (WEB / f"{cid}.mp4").exists() and (not film_src.exists() or (WEB / f"{cid}.mp4").stat().st_mtime > film_src.stat().st_mtime):
        shutil.copy2(WEB / f"{cid}.mp4", film_src)
    course = {"id": cid, "film": None, "lessons": []}
    if tl_path.exists() and film_src.exists():
        tl = json.loads(tl_path.read_text())
        scenes = tl["scenes"]
        course["film"] = {"src": f"videos/{cid}.mp4", "duration": tl["total"],
                          "intro": {"start": scenes[0]["start"], "end": scenes[0]["end"]}, "recap": {"start": scenes[-1]["start"], "end": scenes[-1]["end"]}}
        src = (fdir / "scenes.js").read_text()
        for s in scenes[1:-1]:
            n = s["n"]
            lid = f"{cid}-{n:02d}"
            caps = " ".join(l["cap"] for l in tl["lines"] if l["scene"] == n)
            title = content[n - 1]["title"] if n - 1 < len(content) else f"Lesson {n}"
            poster = ROOT / "content/posters" / f"{lid}.jpg"
            full = fdir / "film.mp4"
            if FF and full.exists() and (not poster.exists() or poster.stat().st_mtime < full.stat().st_mtime):
                t = s["start"] + 0.6 * (s["end"] - s["start"])
                subprocess.run([FF, "-loglevel", "error", "-y", "-ss", f"{t:.2f}", "-i", str(full), "-frames:v", "1", "-vf", "scale=960:540:flags=lanczos", "-q:v", "3", str(poster)], check=False)
            course["lessons"].append({"id": lid, "n": n, "title": title, "start": round(s["start"], 3), "end": round(s["end"], 3), "transcript": caps,
                                      "poster": f"content/posters/{lid}.jpg" if poster.exists() else "assets/poster-missing.svg"})
    else:
        for i, l in enumerate(content):
            course["lessons"].append({"id": l["id"], "n": i + 1, "title": l["title"], "start": 0, "end": 0, "transcript": "", "poster": "assets/poster-missing.svg"})
    out["courses"].append(course)
    print(f"{cid}: film={'yes' if course['film'] else 'no'} lessons={len(course['lessons'])}")
(ROOT / "content/catalog.json").write_text(json.dumps(out, indent=1))
