#!/bin/bash
# usage: common/stills.sh films/<name> [frac ...]   stills at those fractions of every scene (default .62 and end-2.2 s), then contact sheets
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; D="$(cd "$1" && pwd)"; shift
export FFMPEG=$("$ROOT/kvenv/bin/python" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
TS=$(python3 - "$D" "$@" <<'PY'
import json, sys
tl = json.load(open(sys.argv[1] + "/timeline.json")); fr = [float(x) for x in sys.argv[2:]] or None
ts = []
for s in tl["scenes"]:
    d = s["end"] - s["start"]
    ts += [round(s["start"] + f * d, 2) for f in fr] if fr else [round(s["start"] + 0.62 * d, 2), round(s["end"] - 2.2, 2)]
print(" ".join(map(str, ts)))
PY
)
rm -rf "$D/stills"; node "$ROOT/common/render.js" "$D" preview $TS 2>&1 | grep -iE "error|init"
"$FFMPEG" -y -loglevel error -pattern_type glob -i "$D/stills/t*.jpg" -vf "scale=960:540,tile=2x3" "$D/stills/sheet%02d.jpg"
ls "$D"/stills/t*.jpg | wc -l
