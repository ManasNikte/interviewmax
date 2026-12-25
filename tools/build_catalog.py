"""python3 tools/build_catalog.py [path/to/studio]
Build content/catalog.json: one entry per lesson, with its own standalone video when that video is finished.

Per lesson the studio has lessons/<id>/timeline.json ({total, scenes:[{n,start,end}], lines:[{scene,start,end,cap}]})
and lessons/<id>/scenes.js (its lessonRun({... beats: [{ t: "Beat title", scene }, ...] }) call names the beats).
Scene 0 = intro, scenes 1..k = beats, scene k+1 = recap. The render queue encodes the finished video to
<studio>/../player/lessons/<id>.mp4.

For every lesson with a finished video this script:
  - copies the video to videos/lessons/<id>.mp4 (local use; videos/ is not in git: the live site streams them from
    the GitHub release, see VIDEO_BASE in assets/js/config.js),
  - writes its duration, chapters (Intro, each beat title with its start time, Recap) and transcript (the captions),
  - grabs a poster frame from the middle of beat 1 (960x540) into content/posters/<id>.jpg.
Lessons without a finished video get video: null and keep their existing poster ("Video coming soon" in the app).
The default studio is ../studio (next to this repo), else ./studio."""
import json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
if len(sys.argv) > 1:
    STUDIO = Path(sys.argv[1]).resolve()
else:
    STUDIO = (ROOT.parent / "studio") if (ROOT.parent / "studio" / "lessons").exists() else ROOT / "studio"
ENCODED = STUDIO.parent / "player" / "lessons"      # written by studio/common/lesson_build.sh
LOCAL = ROOT / "videos" / "lessons"
POSTERS = ROOT / "content" / "posters"
COURSES = ["dsa", "sql", "apis", "sysdesign", "micro", "prod", "ai"]
RELEASE = "lessons-v4"
warnings = []


def ffmpeg():
    try:
        return subprocess.check_output([str(STUDIO / "kvenv/bin/python"), "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                                       text=True, stderr=subprocess.DEVNULL).strip()
    except Exception:
        return shutil.which("ffmpeg")


FF = ffmpeg()


def probe_duration(path):
    """Duration in seconds read from the file's header (ffmpeg -i), or None."""
    if not FF:
        return None
    r = subprocess.run([FF, "-hide_banner", "-i", str(path)], capture_output=True, text=True)
    m = re.search(r"Duration: (\d+):(\d+):(\d+(?:\.\d+)?)", r.stderr)
    return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3)) if m else None


def beat_titles(scenes_js):
    """The `t:` titles of the beats array inside the lessonRun({...}) call, in order."""
    src = scenes_js.read_text()
    i = src.find("lessonRun(")
    j = src.find("beats", i) if i >= 0 else -1
    if j < 0:
        return []
    k = src.find("[", j)
    depth, end = 0, k
    for end in range(k, len(src)):            # the matching ] of the beats array
        depth += {"[": 1, "]": -1}.get(src[end], 0)
        if depth == 0:
            break
    return [m.group(2) for m in re.finditer(r"""\bt\s*:\s*(["'`])((?:\\.|(?!\1).)*)\1""", src[k:end + 1])]


def lesson_entry(lid, n, title):
    e = {"id": lid, "n": n, "title": title, "video": None, "duration": 0, "chapters": [], "transcript": [],
         "poster": f"content/posters/{lid}.jpg" if (POSTERS / f"{lid}.jpg").exists() else "assets/poster-missing.svg"}
    d = STUDIO / "lessons" / lid
    enc = ENCODED / f"{lid}.mp4"
    tl_path, sc_path = d / "timeline.json", d / "scenes.js"
    if not (enc.exists() and tl_path.exists() and sc_path.exists()):
        return e
    tl = json.loads(tl_path.read_text())
    scenes = sorted(tl["scenes"], key=lambda s: s["n"])
    beats = beat_titles(sc_path)
    if len(scenes) < 3 or len(beats) != len(scenes) - 2:
        warnings.append(f"{lid}: {len(beats)} beat titles in scenes.js but {len(scenes)} scenes in timeline.json; skipped")
        return e
    # local copy for development (only when the encoded file changed)
    LOCAL.mkdir(parents=True, exist_ok=True)
    local = LOCAL / f"{lid}.mp4"
    if not local.exists() or local.stat().st_mtime < enc.stat().st_mtime or local.stat().st_size != enc.stat().st_size:
        shutil.copy2(enc, local)
    total = float(tl["total"])
    real = probe_duration(local)
    if real and abs(real - total) > 1.0:
        warnings.append(f"{lid}: video is {real:.1f} s but timeline.json says {total:.1f} s (re-render pending?); using the video's length")
    duration = round(real or total, 3)
    names = ["Intro", *beats, "Recap"]
    chapters = [{"t": round(s["start"], 3), "title": names[i]} for i, s in enumerate(scenes)]
    transcript = [{"t": round(l["start"], 3), "text": l["cap"]} for l in sorted(tl["lines"], key=lambda l: l["start"])]
    # poster: the middle of beat 1
    poster = POSTERS / f"{lid}.jpg"
    if FF and (not poster.exists() or poster.stat().st_mtime < local.stat().st_mtime):
        t = (scenes[1]["start"] + scenes[1]["end"]) / 2
        subprocess.run([FF, "-loglevel", "error", "-y", "-ss", f"{t:.2f}", "-i", str(local), "-frames:v", "1",
                        "-vf", "scale=960:540:flags=lanczos", "-q:v", "3", str(poster)], check=False)
    e.update(video=f"{lid}.mp4", duration=duration, chapters=chapters, transcript=transcript,
             poster=f"content/posters/{lid}.jpg" if poster.exists() else e["poster"])
    return e


out = {"version": 3, "release": RELEASE, "courses": []}
with_video = []
for cid in COURSES:
    lf = ROOT / f"content/lessons/{cid}.json"
    content = json.loads(lf.read_text()) if lf.exists() else []
    course = {"id": cid, "lessons": [lesson_entry(l["id"], i + 1, l["title"]) for i, l in enumerate(content)]}
    vids = [l for l in course["lessons"] if l["video"]]
    with_video += [l["id"] for l in vids]
    out["courses"].append(course)
    print(f"{cid}: {len(course['lessons'])} lessons, {len(vids)} with video")
(ROOT / "content/catalog.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
for w in warnings:
    print("! " + w)
print(f"{len(with_video)} lesson videos: {', '.join(with_video) or 'none yet'}")
if with_video:
    print(f"Before publishing, encrypt them and upload to {RELEASE}: python3 tools/encrypt_lessons.py ../player/lessons <dir outside the repo> <ids>")
