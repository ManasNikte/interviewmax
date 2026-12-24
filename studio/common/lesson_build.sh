#!/bin/bash
# usage: common/lesson_build.sh lessons/<id> [parallel]
# Builds one lesson video at 1080p30: mix → render (resumable chunks) → web copy in ../player/lessons/<id>.mp4.
# Then deletes the large intermediates (clips, wavs, master); timeline.json + lines.json stay. To re-render the picture
# later without re-narrating, VIDEO_ONLY=1 reuses the audio track of the existing web copy.
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; D="$(cd "$1" && pwd)"; ID=$(basename "$D"); P=${2:-2}
FF=$("$ROOT/kvenv/bin/python" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
OUT="$ROOT/../player/lessons/$ID.mp4"; mkdir -p "$(dirname "$OUT")"
cp "$ROOT/common/film.html" "$D/film.html"
cd "$D"
if [ -n "$VIDEO_ONLY" ] && [ -f "$OUT" ]; then "$FF" -y -loglevel error -i "$OUT" -vn -ac 2 -ar 48000 mix.wav
else "$ROOT/kvenv/bin/python" "$ROOT/common/mix.py" >/dev/null; fi
FPS=30 "$ROOT/common/build.sh" "$D" "$P" >/dev/null
"$FF" -loglevel error -y -i film.mp4 -c:v libx264 -preset slow -crf 23 -maxrate 1000k -bufsize 2000k -tune animation -profile:v high -level 4.2 \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$OUT.tmp.mp4"
mv "$OUT.tmp.mp4" "$OUT"
rm -rf clips stills voice.wav mix.wav film.mp4 parts
echo "$ID $(du -h "$OUT" | cut -f1)"
