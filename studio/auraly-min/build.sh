#!/bin/bash
# Glass Clean batch: build.sh <list file: slug|Name per line> [--render] [slug filter]
# Each slug needs src/<slug>.mp4 (from prep) and scripts/<slug>.json (see scripts/_TEMPLATE-glass-clean.json). Run twice: the 2nd pass reads keep.json.
export PATH="<TOOLS>/ffmpeg/bin:$PATH" HYPERFRAMES_EXTRACT_CACHE_DIR=<TOOLS>/hf-frames TMPDIR=<TOOLS>/hf-frames TEMP=<TOOLS>/hf-frames TMP=<TOOLS>/hf-frames
SRC="<STUDIO>/auraly-min/src"
L="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; shift
cd "<STUDIO>/auraly-lineart"
while IFS='|' read -r slug name; do
  [ -n "$2" ] && [[ "$slug" != *$2* ]] && continue
  echo "=== $slug | $name"
  node tools/overlay.mjs "$SRC/$slug.mp4" "$name" "$slug" "../auraly-min/scripts/$slug.json" $1 </dev/null 2>&1 | grep -E 'skipped|CLASH|GAP|cut |Error|error|delivered' | cut -c1-220
done < "$L"
