#!/bin/bash
# usage: common/heavy.sh <command...>   run a memory-heavy step (Kokoro, Whisper, Chrome) one at a time across all agents
# A step that holds the lock longer than HEAVY_MAX seconds (default 2700) is killed so it cannot block everyone else.
L="$(cd "$(dirname "$0")/.." && pwd)/.heavy.lock"
mkdir -p "$(dirname $L)"
until mkdir "$L" 2>/dev/null; do sleep 5; done
trap 'rmdir "$L" 2>/dev/null' EXIT
"$@" &
P=$!
( sleep "${HEAVY_MAX:-2700}"; if kill -0 $P 2>/dev/null; then echo "heavy.sh: step over ${HEAVY_MAX:-2700}s, killed: $*" >&2; pkill -TERM -P $P; kill -TERM $P; fi ) &
W=$!; disown $W
wait $P; RC=$?
kill $W 2>/dev/null; pkill -P $W 2>/dev/null
exit $RC
