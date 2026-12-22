#!/bin/bash
# usage: common/build.sh films/<name> [parallel]   render in small resumable chunks (retried on failure), join, add the mixed audio
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; D="$(cd "$1" && pwd)"; P=${2:-3}; export FPS=${FPS:-60}
export FFMPEG=$("$ROOT/kvenv/bin/python" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
TOTAL=$(python3 -c "import json,math;print(math.ceil(json.load(open('$D/timeline.json'))['total']*$FPS))")
STEP=1800; N=$(( (TOTAL + STEP - 1) / STEP ))
mkdir -p "$D/parts"
one() {   # one chunk, up to 3 tries; a finished chunk (.done) is never redone, so a crash loses at most one chunk
  i=$1; A=$((i*STEP)); B=$(( (i+1)*STEP < TOTAL ? (i+1)*STEP : TOTAL ))
  for try in 1 2 3; do
    [ -f "$D/parts/p$i.mp4.done" ] && return 0
    node "$ROOT/common/render.js" "$D" chunk $A $B "$D/parts/p$i.mp4" > "$D/parts/p$i.log" 2>&1 && return 0
    echo "chunk $i try $try failed: $(tail -1 "$D/parts/p$i.log")"; sleep 20
  done
  return 1
}
export -f one; export D ROOT STEP TOTAL
seq 0 $((N-1)) | xargs -P "$P" -I{} bash -c 'one {}' || true
for i in $(seq 0 $((N-1))); do test -f "$D/parts/p$i.mp4.done" || { echo "chunk $i failed"; tail -5 "$D/parts/p$i.log"; exit 1; }; done
: > "$D/parts/list.txt"; for i in $(seq 0 $((N-1))); do echo "file 'p$i.mp4'" >> "$D/parts/list.txt"; done
"$FFMPEG" -y -loglevel error -f concat -safe 0 -i "$D/parts/list.txt" -c copy "$D/video_only.mp4"
"$FFMPEG" -y -loglevel error -i "$D/video_only.mp4" -i "$D/mix.wav" -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$D/film.mp4"
rm -rf "$D/parts" "$D/video_only.mp4"
echo "done $(du -h "$D/film.mp4" | cut -f1)"
