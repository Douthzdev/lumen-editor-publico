#!/bin/bash
# render.sh <list file>  (configs already built by build.sh); logs in <CLAUDE_HOME>/temp/render
export PATH="<TOOLS>/ffmpeg/bin:$PATH" HYPERFRAMES_EXTRACT_CACHE_DIR=<TOOLS>/hf-frames TMPDIR=<TOOLS>/hf-frames TEMP=<TOOLS>/hf-frames TMP=<TOOLS>/hf-frames
SRC="<STUDIO>/auraly-min/src"; L="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
cd "<STUDIO>/auraly-lineart"; mkdir -p "<CLAUDE_HOME>/temp/render"
while IFS='|' read -r slug name; do
  for try in 1 2; do
    echo "=== $slug | $name (try $try) $(date +%T)"
    node tools/overlay.mjs "$SRC/$slug.mp4" "$name" "$slug" "../auraly-min/scripts/$slug.json" --render </dev/null > "<CLAUDE_HOME>/temp/render/r_$slug.log" 2>&1
    grep -qE "ERR_NO_BUFFER_SPACE" "<CLAUDE_HOME>/temp/render/r_$slug.log" || break
  done
  grep -E 'delivered|Error|error' "<CLAUDE_HOME>/temp/render/r_$slug.log" | tail -2 | cut -c1-200
done < "$L"
echo ALLDONE
