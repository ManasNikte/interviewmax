#!/bin/bash
# usage: common/web.sh <name>   1080p60 web copy of films/<name>/film.mp4 into ../player/films/<name>.mp4
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FF=$("$ROOT/kvenv/bin/python" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
"$FF" -loglevel error -y -i "$ROOT/films/$1/film.mp4" -c:v libx264 -preset slow -crf 24 -maxrate 1150k -bufsize 2300k -tune animation -profile:v high -level 4.2 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart "$ROOT/../player/films/$1.mp4"
du -h "$ROOT/../player/films/$1.mp4"
