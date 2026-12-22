#!/bin/bash
# usage: common/render_queue.sh <film> ...   render each film (under the heavy lock) and make its 720p web copy
cd "$(dirname "$0")/.."
for f in "$@"; do
  [ -f films/$f/mix.wav ] || "$PWD/kvenv/bin/python" -c "import os;os.chdir('films/$f');exec(open('../../common/mix.py').read())"
  common/heavy.sh common/build.sh films/$f 2 > films/$f/build.log 2>&1 && common/web.sh $f >> films/$f/build.log 2>&1
  echo "$f: $(tail -2 films/$f/build.log | tr '\n' ' ')"
done
