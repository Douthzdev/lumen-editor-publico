# wsp.py <wav> <from> <to> [lang] : Whisper-small cross-check of one stretch (model in ~/.cache/whisper)
import sys, whisper
m = whisper.load_model("small")
a = whisper.load_audio(sys.argv[1]); sr = 16000
seg = a[int(float(sys.argv[2]) * sr):int(float(sys.argv[3]) * sr)]
r = m.transcribe(seg, language=sys.argv[4] if len(sys.argv) > 4 else None, fp16=True)
for s in r["segments"]: print(f"{s['start'] + float(sys.argv[2]):.2f} {s['text'].strip()}")
