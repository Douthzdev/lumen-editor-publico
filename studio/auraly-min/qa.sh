#!/bin/bash
# qa.sh <slug> "<delivered name>": pauses left in the cut voice, gap-padded re-ASR diff vs expected words, LUFS of the delivery
source "<STUDIO>/auraly-min/env.sh"
S=$1; R="<STUDIO>/auraly-min"; P="$R/$S"; V="<STUDIO>/auraly-lineart/tools/verify"
H=$(node -e "console.log(require('$R/scripts/$S.json').hook||0)")
echo "### $S  hook=$H"
ffmpeg -nostdin -hide_banner -i "$P/assets/voice.wav" -af silencedetect=n=-40dB:d=0.25 -f null - 2>&1 | grep -oE "silence_start: [0-9.]+" | awk -v h=$H '$2>h+0.2{print "  PAUSE at "$2}' | head -5
<TOOLS>/kokoro-venv/Scripts/python.exe "$V/vwav.py" "$R/src/$S.wav" "$P/keep.json" "$R/src/qa_$S.wav" 2>/dev/null
cd "$R/src" && ffmpeg -nostdin -v error -y -i "qa_$S.wav" -ac 1 -ar 16000 "qa16_$S.wav" && npx hyperframes@0.9.67 transcribe "qa16_$S.wav" -d "t_qa_$S" --json </dev/null >/dev/null 2>&1
<TOOLS>/kokoro-venv/Scripts/python.exe -B "$V/vdiff.py" "t_$S" "t_qa_$S/transcript.json" 2>&1 | head -14
rm -f "qa_$S.wav" "qa16_$S.wav"; rm -rf "${R:?}/src/t_qa_$S"
ffmpeg -nostdin -hide_banner -i "<WORK_DIR>/VIDEOS EDITADOS/$2.mp4" -af loudnorm=print_format=json -f null - 2>&1 | grep -E '"input_i"' | tr -d ' ,"' | sed 's/^/  LUFS /'
node "$V/musiccheck.mjs" "$P/assets/voice.wav" "$P/assets/music.wav"
