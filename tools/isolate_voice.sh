#!/bin/bash
# usage: isolate_voice.sh <input video/audio> <out.wav>   -> vocals-only 48k mono-safe stereo wav (Demucs htdemucs), all on M:
set -e
IN="$1"; OUT="$2"; T=<CLAUDE_HOME>/temp/demucs_$$
export TORCH_HOME=<TOOLS>/hf-cache/torch TMPDIR=<CLAUDE_HOME>/temp TEMP=<CLAUDE_HOME>/temp TMP=<CLAUDE_HOME>/temp PATH="<TOOLS>/ffmpeg/bin:$PATH"
mkdir -p "$T"
ffmpeg -nostdin -y -v error -i "$IN" -vn -ac 2 -ar 44100 "$T/in.wav"
<TOOLS>/demucs-venv/Scripts/python.exe -m demucs -n htdemucs --two-stems=vocals -o "$T/out" "$T/in.wav"
ffmpeg -nostdin -y -v error -i "$T/out/htdemucs/in/vocals.wav" -ar 48000 "$OUT"
rm -rf "${T:?}"
