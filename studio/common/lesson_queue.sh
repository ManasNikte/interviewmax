#!/bin/bash
# Render queue: builds every lesson id appended to lessons/READY.txt, in order, one at a time (2 chunks in parallel).
# An id appended again later is built again. Stops when the disk is nearly full. Ends after STOP_AFTER idle minutes.
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; Q="$ROOT/lessons/READY.txt"; DONE=0; IDLE=0
touch "$Q"
while :; do
  N=$(wc -l < "$Q" | tr -d ' ')
  if [ "$DONE" -lt "$N" ]; then
    IDLE=0; DONE=$((DONE+1)); ID=$(sed -n "${DONE}p" "$Q" | tr -d ' \r')
    [ -z "$ID" ] && continue
    FREE=$(df -k "$ROOT" | awk 'NR==2{print int($4/1024)}')
    if [ "$FREE" -lt 1200 ]; then echo "STOP: only ${FREE} MB free ($(date +%T))"; exit 2; fi
    D="$ROOT/lessons/$ID"
    if [ ! -f "$D/voice.wav" ] && [ -f "$ROOT/../player/lessons/$ID.mp4" ]; then export VIDEO_ONLY=1; else unset VIDEO_ONLY; fi
    echo "== $ID $(date +%T)"
    "$ROOT/common/lesson_build.sh" "$D" ${PAR:-2} 2>&1 | tail -2 || echo "FAILED $ID"
  else
    sleep 30; IDLE=$((IDLE+1)); [ "$IDLE" -gt $(( ${STOP_AFTER:-600} * 2 )) ] && { echo "idle, exiting $(date +%T)"; exit 0; }
  fi
done
