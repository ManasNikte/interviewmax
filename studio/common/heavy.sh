#!/bin/bash
# usage: common/heavy.sh <command...>   run a memory-heavy step (Kokoro, Whisper, Chrome) one at a time across all agents
L="$(cd "$(dirname "$0")/.." && pwd)/.heavy.lock"
mkdir -p "$(dirname $L)"
until mkdir "$L" 2>/dev/null; do sleep 5; done
trap 'rmdir "$L" 2>/dev/null' EXIT
"$@"
