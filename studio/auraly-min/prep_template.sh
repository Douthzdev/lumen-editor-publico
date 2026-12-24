#!/bin/bash
# MODELO do prep (copie para prep_<lote>.sh e troque LOTE + LIST).
# join/normalise -> isolate voice (Demucs, drops Muse music/beats) -> remux -> 16k wav + transcript.
source "<STUDIO>/auraly-min/env.sh"
IN="<WORK_DIR>/VIDEOS PARA EDITAR"; cd "<STUDIO>/auraly-min/src"
LOTE="AAAA-MM-DD-slug"        # id do lote
LIST=$(cat <<'LIST'
demo_ana_1|Ana - Hook 01.mp4|Ana - Vídeo 1.mp4
demo_ana_2||Ana - Vídeo 2.mp4
LIST
)
# NVIDIA encoder when it works here, x264 otherwise
VC="-c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p"; ffmpeg -nostdin -v error -f lavfi -i color=s=256x256:d=0.1 -c:v h264_nvenc -f null - 2>/dev/null && VC="-c:v h264_nvenc -preset p5 -cq 18"
while IFS='|' read -r slug hook body; do
  [ -n "$1" ] && [[ "$slug" != *$1* ]] && continue
  [ -f "t_$slug/transcript.json" ] && continue
  V="fps=30,scale=1080:1920:flags=lanczos,setsar=1,setpts=PTS-STARTPTS"; A="aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo"
  HV=""; HA=""; [[ "$slug" == *_car ]] && { HV=",tpad=start_duration=1.5:start_mode=clone"; HA=",adelay=1500:all=1"; } # hold the two-card frame 1.5 s so "pick 1 or 2" reads
  if [ -n "$hook" ]; then
    ffmpeg -nostdin -v error -y -i "$IN/$hook" -i "$IN/$body" -filter_complex "[0:v]$V$HV[v0];[1:v]$V[v1];[0:a]$A$HA[a0];[1:a]$A[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]" \
      -map "[v]" -map "[a]" $VC -c:a aac -b:a 192k "${slug}_mix.mp4"
  else
    ffmpeg -nostdin -v error -y -i "$IN/$body" -vf "$V" -af "$A" $VC -c:a aac -b:a 192k "${slug}_mix.mp4"
  fi
  if [ -x <TOOLS>/demucs-venv/Scripts/python.exe ]; then
    bash <TOOLS>/isolate_voice.sh "${slug}_mix.mp4" "${slug}_voice.wav" </dev/null >/dev/null 2>&1 || { echo "$slug ISOLATE FAILED"; continue; }
    ffmpeg -nostdin -v error -y -i "${slug}_mix.mp4" -i "${slug}_voice.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$slug.mp4" && rm -f "${slug}_mix.mp4" "${slug}_voice.wav"
  else mv -f "${slug}_mix.mp4" "$slug.mp4"; echo "$slug: voice isolation not installed, original audio kept"; fi
  ffmpeg -nostdin -v error -y -i "$slug.mp4" -ac 1 -ar 16000 "$slug.wav"
  npx hyperframes@0.9.67 transcribe "$slug.wav" -d "t_$slug" --json </dev/null >"t_$slug.log" 2>&1 || { echo "$slug TRANSCRIPTION FAILED:"; tail -1 "t_$slug.log" | cut -c1-300; continue; }
  rm -f "t_$slug.log"
  echo "$slug $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$slug.mp4") words=$(node -e "console.log(require('./t_$slug/transcript.json').length)" 2>/dev/null)"
done <<< "$LIST"
