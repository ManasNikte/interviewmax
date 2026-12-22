#!/bin/bash
# re-render every film (video only; voice and mix are unchanged), then make the 1080p60 web copies
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
for f in ${@:-dsa sql apis sysdesign micro}; do
  echo "== $f $(date +%T)"
  FREE=$(df -k "$ROOT" | awk 'NR==2{print int($4/1024)}')
  if [ "$FREE" -lt 1500 ]; then echo "STOP: only ${FREE} MB free; need 1500 MB to render $f safely"; exit 2; fi
  "$ROOT/common/build.sh" "$ROOT/films/$f" ${PAR:-2} || { echo "FAILED $f"; continue; }
  "$ROOT/common/web.sh" "$f"
done
echo "== all done $(date +%T)"
