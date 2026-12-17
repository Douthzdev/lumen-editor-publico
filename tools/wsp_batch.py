# wsp_batch.py <src dir> < lines "slug from to lang" : Whisper-small words for each stretch (one model load) -> "slug a b | text" + JSON
import sys, json, whisper
m = whisper.load_model("small"); sr = 16000; cache = {}
for ln in sys.stdin:
    if not ln.strip(): continue
    s, a, b, lang = ln.split(); a, b = float(a), float(b)
    if s not in cache: cache[s] = whisper.load_audio(f"{sys.argv[1]}/{s}.wav")
    r = m.transcribe(cache[s][int(a * sr):int(b * sr)], language=lang, fp16=True, word_timestamps=True)
    ws = [{"text": w["word"].strip(), "start": round(w["start"] + a, 2), "end": round(w["end"] + a, 2)} for g in r["segments"] for w in g["words"]]
    print(f"## {s} {a} {b} | " + " ".join(w["text"] for w in ws)); print(json.dumps(ws, ensure_ascii=False), flush=True)
