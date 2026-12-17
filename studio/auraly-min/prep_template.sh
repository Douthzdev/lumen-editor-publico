#!/bin/bash
# MODELO do prep (copie para prep_<lote>.sh e troque LOTE + LIST).
# join/normalise -> isolate voice (Demucs, drops Muse music/beats) -> remux -> 16k wav + transcript.
export PATH="<TOOLS>/ffmpeg/bin:$PATH" HYPERFRAMES_EXTRACT_CACHE_DIR=<TOOLS>/hf-frames TMPDIR=<TOOLS>/hf-frames TEMP=<TOOLS>/hf-frames TMP=<TOOLS>/hf-frames
IN="<WORK_DIR>/VIDEOS PARA EDITAR"; cd "<STUDIO>/auraly-min/src"
LOTE="AAAA-MM-DD-slug"        # id do lote
LIST=$(cat <<'LIST'
e2_ainara_car|Ainara hook carta - Trim.mp4|AINARA_BENDICIONES_DICIEMBRE_CARTA.mp4
e2_ainara_lim|Ainara hook limao - Trim.mp4|AINARA_SAN_MIGUEL_ARCANGEL_LIMAO.mp4
e2_ainara_mic||AINARA_33_MINUTOS_MICROPHONE.mp4
e2_ainara_zod||AINARA_PROSPERIDAD_BENDICIONES_ZODIACO.mp4
e2_marva_zod||MARVA_33_MINUTES_THREE_SEALS_ZODIACO.mp4
e2_marva_mic||MARVA_444_MICROPHONE.mp4
e2_mateo_zod||MATEO_33_MINUTES_THREE_SEALS_ZODIACO.mp4
e2_mateo_mic||MATEO_444_MICROPHONE.mp4
e2_selena_zod||SELENA_33_MINUTES_THREE_SEALS_ZODIACO.mp4
e2_selena_mic||SELENA_444_MICROPHONE.mp4
e2_sienna_zod||SIENNA_33_MINUTES_THREE_SEALS_ZODIACO.mp4
e2_sienna_mic||SIENNA_444_MICROPHONE.mp4
e2_sienna_xmas||SIENNA_DECEMBER_TWELFTH_CHRISTMAS_CARD.mp4
LIST
)
while IFS='|' read -r slug hook body; do
  [ -n "$1" ] && [[ "$slug" != *$1* ]] && continue
  [ -f "t_$slug/transcript.json" ] && continue
  V="fps=30,scale=1080:1920:flags=lanczos,setsar=1,setpts=PTS-STARTPTS"; A="aresample=48000:async=1:first_pts=0,aformat=channel_layouts=stereo"
  HV=""; HA=""; [[ "$slug" == *_car ]] && { HV=",tpad=start_duration=1.5:start_mode=clone"; HA=",adelay=1500:all=1"; } # hold the two-card frame 1.5 s so "pick 1 or 2" reads
  if [ -n "$hook" ]; then
    ffmpeg -nostdin -v error -y -i "$IN/$hook" -i "$IN/$body" -filter_complex "[0:v]$V$HV[v0];[1:v]$V[v1];[0:a]$A$HA[a0];[1:a]$A[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]" \
      -map "[v]" -map "[a]" -c:v h264_nvenc -preset p5 -cq 18 -c:a aac -b:a 192k "${slug}_mix.mp4"
  else
    ffmpeg -nostdin -v error -y -i "$IN/$body" -vf "$V" -af "$A" -c:v h264_nvenc -preset p5 -cq 18 -c:a aac -b:a 192k "${slug}_mix.mp4"
  fi
  bash <TOOLS>/isolate_voice.sh "${slug}_mix.mp4" "${slug}_voice.wav" </dev/null >/dev/null 2>&1 || { echo "$slug ISOLATE FAILED"; continue; }
  ffmpeg -nostdin -v error -y -i "${slug}_mix.mp4" -i "${slug}_voice.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$slug.mp4" && rm -f "${slug}_mix.mp4" "${slug}_voice.wav"
  ffmpeg -nostdin -v error -y -i "$slug.mp4" -ac 1 -ar 16000 "$slug.wav"
  PATH="<TOOLS>\ffmpeg\bin;$PATH" npx hyperframes@0.9.67 transcribe "$slug.wav" -d "t_$slug" --json </dev/null >/dev/null 2>&1
  echo "$slug $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$slug.mp4") words=$(node -e "console.log(require('./t_$slug/transcript.json').length)" 2>/dev/null)"
done <<< "$LIST"
