// Overlay edit: the footage plays untouched (no push/zoom); clean dark-glass pop-ups animate on top on spoken words,
// one idea at a time (chips, a Morning/Lunch/Dinner day line, checklists, question card, stats, a drawn circle, CTA).
// Headline readable from frame 0 for ~4 s. Captions = white "Editorial serif" (caption-lab style 3).
// usage: node tools/overlay.mjs <video.mp4> <Name> <slug> <script.json> [--render]
//   cut pipeline (vad.py hard cuts + edits.json drops) is the same as minimal.mjs; wav + transcript in auraly-min/src.
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { SCENES, DEFS, CSS as SCENE_CSS } from "./scenes.mjs"; // illustrated pops: { type: "scene", name, split, k, x }
import { musicBed } from "./music.mjs";

const [RAW, NAME, SLUG, SCRIPT] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const RENDER = process.argv.includes("--render");
const STUDIO = "<STUDIO>", SRC = STUDIO + "/auraly-min/src", P = `${STUDIO}/auraly-min/${SLUG}`;
const OUTDIR = "<WORK_DIR>/VIDEOS EDITADOS", LK = STUDIO + "/auraly-lineart/sfx/kit/";
const S = JSON.parse(fs.readFileSync(SCRIPT, "utf8"));
// S.wide: 16:9 source -> 1920x1080; overlays laid out on a 1536x864 board scaled x1.25 so they read on a phone
const WIDE = !!S.wide, VW = WIDE ? 1920 : 1080, VH = WIDE ? 1080 : 1920, OK = WIDE ? 1.25 : 1, LW = VW / OK, LH = VH / OK;
const MUSIC = S.music || "<MUSIC_DIR>/MORNING LIGHTT.MP3";
const env = { ...process.env, PATH: "<TOOLS>/ffmpeg/bin;" + process.env.PATH, HYPERFRAMES_FFMPEG_PATH: "<TOOLS>/ffmpeg/bin/ffmpeg.exe", HYPERFRAMES_FFPROBE_PATH: "<TOOLS>/ffmpeg/bin/ffprobe.exe" };
for (const k of ["HYPERFRAMES_EXTRACT_CACHE_DIR", "TMPDIR", "TEMP", "TMP"]) env[k] = "<TOOLS>/hf-frames";
const ff = (args) => { const r = spawnSync("ffmpeg", args, { encoding: "utf8", env }); return (r.stderr || "") + (r.stdout || ""); };
const ffp = (f) => +spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], { encoding: "utf8", env }).stdout.trim();
const T = (x) => (+x).toFixed(3);
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
let POPCSS = ""; // per-pop overrides: pop.top / pop.left (px)
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const fmt = (s) => esc(s).replace(/\*([^*]+)\*/g, "<em>$1</em>");
fs.mkdirSync(P + "/assets", { recursive: true }); fs.mkdirSync(P + "/compositions", { recursive: true });

// ---------- hard cuts (no breaths) + glitch drops ----------
const WAV = `${SRC}/${SLUG}.wav`, TR = `${SRC}/t_${SLUG}/transcript.json`, EDP = `${SRC}/t_${SLUG}/edits.json`;
const ED = fs.existsSync(EDP) ? JSON.parse(fs.readFileSync(EDP, "utf8")) : {};
const vr = spawnSync("<TOOLS>/kokoro-venv/Scripts/python.exe", ["-I", STUDIO + "/auraly-lineart/tools/vad.py", WAV, TR, ...(fs.existsSync(EDP) ? [EDP] : [])], { encoding: "utf8" });
if (vr.status !== 0) throw new Error("vad.py failed: " + vr.stderr);
const rawLen = ffp(RAW);
const audLen = ffp(WAV); // audio can run past the last video frame (then the last frame is held)
let keep = JSON.parse(vr.stdout).map(([a, b]) => [a, Math.min(b, audLen)]);
// vad.py keeps some quiet pauses inside segments (0.3-0.7 s on this voice): also cut every silence > 0.25 s
{ const sd = ff(["-hide_banner", "-i", WAV, "-af", `silencedetect=n=${S.silDb ?? -40}dB:d=0.14`, "-f", "null", "-"]);
  const sil = [...sd.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)].map((m) => [+m[1] + 0.05, +m[2] - 0.05]);
  for (const [s, e] of sil) keep = keep.flatMap(([a, b]) => (s >= b || e <= a) ? [[a, b]] : [[a, Math.min(b, s)], [Math.max(a, e), b]]); }
// silent b-roll hook at the start (hook+body joins): keep it whole, the cuts start after it
if (S.hook) keep = [[0, S.hook], ...keep.map(([a, b]) => [Math.max(a, S.hook), b]).filter(([a, b]) => b - a > 0.04)];
keep = keep.map(([a, b]) => [Math.round(a * 30) / 30, Math.round(b * 30) / 30]).filter(([a, b]) => b - a > 0.04); // frame grid: video and audio segments get equal lengths (else concat pads silence and drifts)
fs.writeFileSync(P + "/keep.json", JSON.stringify(keep));
const offs = []; let acc = 0; for (const [a, b] of keep) { offs.push(acc); acc += b - a; }
const mapT = (t) => { for (let i = 0; i < keep.length; i++) { if (t < keep[i][0]) return offs[i]; if (t <= keep[i][1]) return offs[i] + t - keep[i][0]; } return acc; };
const BODY = P + "/assets/body.mp4";
if (!fs.existsSync(BODY) || RENDER) {
  const WAV48 = P + "/assets/full48.wav"; ff(["-hide_banner", "-y", "-i", RAW, "-vn", "-ac", "2", "-ar", "48000", WAV48]); // audio cut from the decoded wav (same timeline as the transcript); the mp4 audio track has timestamp gaps
  const fc = keep.map(([a, b], i) => `[0:v]fps=30:start_time=0,trim=${a.toFixed(3)}:${Math.min(b, rawLen - 0.04).toFixed(3)},setpts=PTS-STARTPTS${b > rawLen - 0.04 ? `,tpad=stop_mode=clone:stop_duration=${(b - rawLen + 0.04).toFixed(3)}` : ""}${S.crop ? `,crop=${S.crop}` : ""},scale=${VW}:${VH}:flags=lanczos,setsar=1[v${i}];[1:a]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st=${(b - a - 0.012).toFixed(3)}:d=0.012[a${i}];`).join("") + keep.map((_, i) => `[v${i}][a${i}]`).join("") + `concat=n=${keep.length}:v=1:a=1[v][a]`;
  ff(["-hide_banner", "-y", "-i", RAW, "-i", WAV48, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "18", "-b:v", "0", "-c:a", "aac", "-b:a", "192k", BODY]);
}
// profile picture for the stories CTA: square crop of the face, a few seconds into the body
ff(["-hide_banner", "-y", "-ss", String((S.hook ?? 0) + (S.pfpAt ?? 6)), "-i", RAW, "-frames:v", "1", "-vf", `scale=${VW}:${VH},crop=${S.pfpCrop ?? (WIDE ? "560:560:680:110" : "700:700:190:230")},scale=300:300`, P + "/assets/pfp.jpg"]);
const rawWords = JSON.parse(fs.readFileSync(TR, "utf8"));
const dropped = (w) => (ED.drop || []).some(([a, b]) => (w.start + w.end) / 2 > a && (w.start + w.end) / 2 < b);
const retext = (w) => { const r = (ED.retext || []).find(([t]) => Math.abs(t - w.start) < 0.03); return r ? { ...w, text: r[1] } : w; }; // per-word caption fix by time, "" hides the word
const words = [...rawWords, ...(ED.add || [])].map(retext).filter((w) => w.text && !dropped(w)).sort((x, y) => x.start - y.start)
  .map((w) => ({ ...w, text: (S.fix || {})[w.text] ?? w.text, start: +mapT(w.start).toFixed(3), end: +mapT(w.end).toFixed(3) }));
const TOTAL = +acc.toFixed(3);
const W = words.map((w) => norm(w.text));
const at = (phrase, after = 0) => { const p = phrase.split(" ").map(norm); for (let i = 0; i < W.length; i++) if (words[i].start >= after && p.every((x, j) => W[i + j] === x)) return i; return -1; };
const tOf = (phrase, after = 0, end = false) => { if (typeof phrase === "number") return +mapT(phrase).toFixed(3); // numeric at = raw source time (for spans with hidden captions)
  const i = at(phrase, after); if (i < 0) return null; return end ? words[i + phrase.split(" ").length - 1].end : words[i].start; };

// ---------- white line icons (24 grid) ----------
const ICO = {
  eye: `<path d="M2 12Q12 3 22 12Q12 21 2 12Z"/><circle cx="12" cy="12" r="3.2"/>`,
  drop: `<path d="M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12Z"/>`,
  leaf: `<path d="M5 19C5 9 11 5 20 4c0 9-4 15-14 15Z"/><path d="M5 19L13 11"/>`,
  bolt: `<path d="M13 2L5 14h6l-1 8 8-12h-6l1-8Z"/>`,
  bowl: `<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M8 8c0-2 2-3 3-3M13 8c1-3 4-3 5-2"/>`,
  cup: `<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6Z"/><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M8 2.5c-1 1.5 1 2.5 0 4M12 2.5c-1 1.5 1 2.5 0 4"/>`,
  basket: `<path d="M3 9h18l-2 11H5Z"/><path d="M8 9l3-6M16 9l-3-6M9 13v4M15 13v4"/>`,
  book: `<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4Z"/><path d="M20 4h-7v16M20 4v14h-7"/>`,
  chat: `<path d="M4 4h16v11H9l-5 4Z"/>`,
  spark: `<path d="M12 3Q13 11 21 12Q13 13 12 21Q11 13 3 12Q11 11 12 3Z"/>`,
  sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2L19 19M5 19l1.8-1.8M17.2 6.8L19 5"/>`,
  clock: `<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`,
  moon: `<path d="M20 15A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 11Z"/>`,
  arrow: `<path d="M5 12h14M13 6l6 6-6 6"/>`,
  save: `<path d="M6 3h12v18l-6-4.5L6 21Z"/>`,
  heart: `<path d="M12 20C5 15 3 11.5 4 8.5 5 5.5 9 4.5 12 8c3-3.5 7-2.5 8 .5 1 3-1 6.5-8 11.5Z"/>`,
  send: `<path d="M21 3L3 10.5l7 2.5 2.5 7Z"/><path d="M10 13l11-10"/>`,
  lock: `<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>`,
  unlock: `<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>`,
  door: `<path d="M5 21V4a1 1 0 0 1 1-1h8v18"/><path d="M14 3l5 2v16h-5M11 12.5v.5"/>`,
  chain: `<rect x="2" y="9" width="10" height="6" rx="3"/><rect x="12" y="9" width="10" height="6" rx="3"/>`,
  wings: `<path d="M12 20C9 16 4 16 2 10c3 1.5 6 1 8 2.5C9 9 10 6 12 4c2 2 3 5 2 8.5 2-1.5 5-1 8-2.5-2 6-7 6-10 10Z"/>`,
  money: `<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5v5M18 9.5v5"/>`,
  home: `<path d="M3 11l9-7 9 7"/><path d="M5 9.5V20h14V9.5M10 20v-5h4v5"/>`,
  calendar: `<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/>`,
  phone: `<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10.5 18.5h3"/>`,
  bell: `<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>`,
  fist: `<path d="M7 11V7.5a1.5 1.5 0 0 1 3 0V10M10 9.5V6.5a1.5 1.5 0 0 1 3 0V10M13 9.5V7a1.5 1.5 0 0 1 3 0v3.5M16 10a1.5 1.5 0 0 1 3 0v3c0 4-2.5 7-6.5 7h-1C8 20 6 18 6 15v-2.5a1.5 1.5 0 0 1 3 0"/>`,
  shield: `<path d="M12 3l7 3v5.5c0 4.5-3 8-7 9.5-4-1.5-7-5-7-9.5V6Z"/><path d="M9 12l2 2 4-4"/>`,
  star: `<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z"/>`,
  portal: `<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>`,
  question: `<circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 16.5v.5"/>`,
  sprout: `<path d="M12 21v-9"/><path d="M12 12C12 7 8 5 4 5c0 4 3 7 8 7ZM12 14c0-4 3-6 8-6 0 4-3 6-8 6Z"/>`,
  check: `<path d="M5 12.5l4.5 4.5L19 7"/>`,
};
const ico = (k, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICO[k]}</svg>`;
const HAND = `<svg viewBox="0 0 64 64"><path d="M26 6c3 0 5 2 5 5v18l3-1c3-1 5 1 6 2l2-1c3-1 5 1 6 2l2-1c3-1 6 1 6 4v12c0 9-7 16-16 16h-4c-6 0-10-3-13-8L13 41c-2-3-1-6 2-7 2-1 4 0 6 2l1 2V11c0-3 2-5 4-5z" fill="#fff" stroke="#1C1C1E" stroke-width="2.5" stroke-linejoin="round"/></svg>`;

// ---------- colour tones: each pop (and accent caption word) takes the colour of what it promises ----------
const TONES = { sage: ["#A8E6BE", "168,230,190"], gold: ["#FFD25E", "255,210,94"], green: ["#4FE08A", "79,224,138"], red: ["#FF5A5F", "255,90,95"], pink: ["#FF7EB9", "255,126,185"] };
const toneOf = (s) => { s = (s || "").toLowerCase(); if (!S.tones) return null;
  if (/warn|danger|block|curse|skip|ignor|los[et]|never|don.?t|stop|negativ|evil|envy|enem|urgent|expir|hurry|ultimat|reject|drought|debt|fear|jealous|scarc|attack|swip|scroll|advert|escasez/.test(s)) return "red";
  if (/money|cash|\$|dollar|financ|pay|bank|income|rich|wealth|win|grow|success|yes|health|heal|approv|job|raise|dinero/.test(s)) return "green";
  if (/abundan|prosper|bless|gold|luck|miracl|divin|angel|universe|portal|gift|light|sun|star|seal|111|222|333|444|555|777|888|999|1111|2222|3333|5555|7777|surpris|news|bendic/.test(s)) return "gold";
  if (/love|heart|soulmate|partner|relationship|romanc|amor/.test(s)) return "pink";
  return null; };

// ---------- "pick a card" hook (S.pick): glowing 1 / 2 tracked on the two held cards + "Pick a card." line (replaces the headline) ----------
const PK = S.pick ? JSON.parse(fs.readFileSync(STUDIO + "/auraly-min/" + S.pick.cards, "utf8")) : null;
const pickEnd = {};
if (PK) for (const s of ["L", "R"]) { const a = PK[0][s], mv = PK.find((r) => !r[s] || Math.hypot(r[s][0] - a[0], r[s][1] - a[1]) > 22); pickEnd[s] = (mv ? mv.t : PK.at(-1).t) - 0.15; }

// ---------- pop-ups ----------
const HEADT = PK ? Math.max(pickEnd.L, pickEnd.R) + 0.2 : S.headDur ?? 4.4;
let html = "", tw = ""; const cues = [], evs = [0, HEADT];
const SIDE = {}; // pop id -> -1 left edge / 1 right edge (S.slideIn)
const inn = (sel, t) => { const sd = S.slideIn && SIDE[sel.slice(1)]; if (sd) { tw += `tl.fromTo("${sel}",{opacity:0,x:${sd * 160},filter:"blur(6px)"},{opacity:1,x:0,filter:"blur(0px)",duration:0.5,ease:"expo.out",immediateRender:false},${T(t)});\n`; return; } tw += `tl.fromTo("${sel}",{opacity:0,scale:0.86,y:26,filter:"blur(12px)"},{opacity:1,scale:1,y:0,filter:"blur(0px)",duration:0.55,ease:"expo.out",immediateRender:false},${T(t)});\n`; };
const out = (sel, t) => { const sd = S.slideIn && SIDE[sel.slice(1)]; if (sd) { tw += `tl.to("${sel}",{opacity:0,x:${sd * 140},duration:0.35,ease:"power2.in"},${T(t)});\n`; return; } tw += `tl.to("${sel}",{opacity:0,y:-18,scale:0.96,filter:"blur(10px)",duration:0.35,ease:"power2.in"},${T(t)});\n`; };
const slots = {}; // pos -> busy until
const SPLITS = []; // stage scenes: [start, end], captions move inside the panel
let after = 0;
S.pops.forEach((p, k) => {
  const id = `p${k}`, t0 = tOf(p.at, after);
  if (t0 == null) { console.log("skipped: " + p.at); return; }
  const t = Math.max(t0 - 0.12, HEADT * (p.type === "circle" || p.early ? 0 : 1) + 0.05); after = t0 + 0.1;
  let e = p.end ? (tOf(p.end, t0, true) ?? t + (p.dur ?? 3)) + 0.35 : t + (p.dur ?? 3);
  if (p.type === "cta" || p.hold) e = TOTAL; // hold: stays on screen to the end (e.g. the keyword to comment)
  e = Math.min(e, TOTAL);
  const pos = p.pos || { day: "top", question: "top", stats: "top", cta: "cta", circle: "circle", pattern: "tr", letters: "top", comment: "bot", stories: "bot" }[p.type] || "tl";
  SIDE[id] = pos === "tl" ? -1 : pos === "tr" ? 1 : 0;
  const zone = !WIDE && ["tl", "tr", "top"].includes(pos) ? "top" : pos; // 16:9: left and right corners do not overlap
  if ((slots[zone] ?? 0) > t) console.log(`CLASH ${p.type} "${p.at}" @${t.toFixed(1)} (zone ${zone} busy until ${slots[zone].toFixed(1)})`);
  if (!p.hold) slots[zone] = e; // a held pop has its own fixed spot (set top), it does not block the zone
  evs.push(t, e); cues.push({ kind: "pop", t: t + 0.02 });
  const tn0 = p.tone || toneOf([p.text, p.title, p.sub, ...(p.items || []).map((x) => x.text || x.small)].join(" ")), tn = tn0 === "none" ? null : tn0, [ACH, ACR] = TONES[tn || "sage"];
  const cls = `pop ${pos}${tn ? " kt k-" + tn : ""}`;
  if (p.top != null) POPCSS += `#${id}{top:${p.top}px !important;}`;
  if (p.w != null) POPCSS += `#${id}{width:${p.w}px !important;}`;
  if (p.left != null) POPCSS += `#${id}{left:${p.left}px !important;right:auto !important;margin:0 !important;}`; // e.g. move the centred stories pill off a held prop
  if (p.type === "scene") { // S.splitY: how far the avatar slides down under a stage panel
    const k = {}; for (const [n, ph] of Object.entries(p.k || {})) { k[n] = tOf(ph, t0 - 0.01, n === "strike"); if (k[n] == null) throw new Error(`${SLUG} ${p.name}: "${ph}" not said`); }
    const r = SCENES[p.name]({ id, t, e, k, x: p.x || {}, hand: HAND.replace(/<\/?svg[^>]*>/g, "") });
    r.cues.forEach((c) => { cues.push(c); evs.push(c.t); });
    if (p.split) { SPLITS.push([t, e]);
      html += `<div id="${id}" class="pop stage st-${r.bg} k-${r.tone}"><svg viewBox="0 0 1080 780">${r.svg}</svg></div>\n`;
      tw += `tl.fromTo("#${id}",{y:-840,opacity:1},{y:0,opacity:1,duration:0.5,ease:"expo.out",immediateRender:false},${T(t)});tl.to("#body",{y:${S.splitY ?? 480},duration:0.5,ease:"expo.out"},${T(t)});tl.to("#shade",{opacity:0,duration:0.3},${T(t)});${p.chain ? `tl.set("#${id}",{opacity:0},${T(e + 0.7)});` : `tl.to("#${id}",{y:-780,duration:0.35,ease:"power2.inOut"},${T(e - 0.35)});tl.to("#body",{y:0,duration:0.35,ease:"power2.inOut"},${T(e - 0.35)});tl.to("#shade",{opacity:1,duration:0.35},${T(e - 0.35)});tl.set("#${id}",{opacity:0},${T(e)});`}\n`; // chain: the next stage panel drops over this one, the avatar stays down
      cues.push({ kind: "whoosh", t: t + 0.1 });
    } else if (r.bare) { // draws its own shape and its own entrance / exit
      html += `<div id="${id}" class="pop ${pos} sto2">${r.under ?? ""}<svg viewBox="0 0 ${r.vw} ${r.h}">${r.svg}</svg></div>\n`;
    } else { const sd = pos === "tr" ? 1 : -1;
      html += `<div id="${id}" class="${cls} gl big"><svg viewBox="0 0 500 ${r.h ?? 375}">${r.svg}</svg></div>\n`;
      tw += `tl.fromTo("#${id}",{opacity:0,x:${sd * 420},rotation:${sd * 9},scale:0.8},{opacity:1,x:0,rotation:0,scale:1,duration:0.65,ease:"back.out(1.5)",immediateRender:false},${T(t)});\n`;
      if (!p.hold) tw += `tl.to("#${id}",{opacity:0,x:${sd * 380},rotation:${sd * 6},duration:0.3,ease:"power2.in"},${T(e - 0.3)});\n`; }
    tw += r.tw + "\n"; e = null;
  } else if (p.type === "chip") {
    html += `<div id="${id}" class="${cls} gl chip">${ico(p.icon)}<span>${fmt(p.text)}</span></div>\n`;
    inn(`#${id}`, t); tw += `tl.fromTo("#${id} .ic",{rotation:-25,scale:0.4},{rotation:0,scale:1,duration:0.6,ease:"back.out(3)",immediateRender:false},${T(t + 0.12)});\n`;
  } else if (p.type === "card") {
    html += `<div id="${id}" class="${cls} gl card"><div class="cic">${ico(p.icon)}</div><div><div class="ct">${fmt(p.title)}</div><div class="cs">${fmt(p.sub || "")}</div></div></div>\n`;
    inn(`#${id}`, t); tw += `tl.fromTo("#${id} .cs",{opacity:0,x:-14},{opacity:1,x:0,duration:0.45,ease:"expo.out",immediateRender:false},${T(t + 0.35)});tl.fromTo("#${id} .cic",{scale:0.5},{scale:1,duration:0.6,ease:"back.out(3)",immediateRender:false},${T(t + 0.1)});\n`;
  } else if (p.type === "question") {
    html += `<div id="${id}" class="${cls} gl qcard"><div class="qm">?</div><div class="qt">${fmt(p.text)}</div></div>\n`;
    inn(`#${id}`, t); tw += `tl.fromTo("#${id} .qm",{scale:0,rotation:-40},{scale:1,rotation:0,duration:0.6,ease:"back.out(3)",immediateRender:false},${T(t + 0.15)});tl.fromTo("#${id} .qm",{y:0},{y:-8,duration:0.8,yoyo:true,repeat:${Math.max(1, Math.floor((e - t) / 0.8) - 1)},ease:"sine.inOut",immediateRender:false},${T(t + 0.8)});\n`;
  } else if (p.type === "day") {
    const N = [["sun", "Morning"], ["clock", "Lunch"], ["moon", "Dinner"]];
    html += `<div id="${id}" class="${cls} gl day"><div class="trk"><b></b></div>${N.map(([ic, l], n) => `<div class="nd n${n}"><div class="dot">${ico(ic)}</div><div class="nl">${l}</div><div class="tag"></div></div>`).join("")}</div>\n`;
    inn(`#${id}`, t);
    let from = t0;
    for (const s of p.steps) {
      const ts = tOf(s.at, from); if (ts == null) { console.log("  day step skipped: " + s.at); continue; } from = ts;
      const col = s.warn ? "#FF9C86" : "#A8E6BE";
      tw += `tl.to("#${id} .trk b",{scaleX:${s.n / 2},duration:0.6,ease:"expo.inOut"},${T(ts - 0.1)});\n`;
      tw += `tl.to("#${id} .n${s.n} .dot",{backgroundColor:"${col}",borderColor:"${col}",scale:1.12,duration:0.35,ease:"back.out(3)"},${T(ts)});tl.to("#${id} .n${s.n} .dot svg",{stroke:"#16161A",duration:0.2},${T(ts)});tl.to("#${id} .n${s.n} .nl",{opacity:1,duration:0.3},${T(ts)});\n`;
      if (s.tag) tw += `tl.set("#${id} .n${s.n} .tag",{textContent:${JSON.stringify(s.tag)},color:"${col}"},${T(ts)});tl.fromTo("#${id} .n${s.n} .tag",{opacity:0,y:-10},{opacity:1,y:0,duration:0.4,ease:"expo.out",immediateRender:false},${T(ts + 0.1)});\n`;
      cues.push({ kind: "tick", t: ts }); evs.push(ts);
    }
  } else if (p.type === "list") {
    html += `<div id="${id}" class="${cls} gl list"><div class="lt">${esc(p.title)}</div>${p.items.map((it, j) => `<div class="li l${j}">${ico(it.icon)}<span>${esc(it.text)}</span><i class="st"></i>${p.check ? `<i class="ck">${ico("check")}</i>` : ""}</div>`).join("")}</div>\n`;
    inn(`#${id}`, t); tw += `tl.set("#${id} .li",{opacity:0.2},${T(t)});\n`;
    let from = t0;
    p.items.forEach((it, j) => {
      const ts = Math.max(t + 0.25 + j * 0.2, (tOf(it.at, from) ?? t + 0.4 + j * 0.5) - 0.08); from = ts;
      tw += `tl.fromTo("#${id} .l${j}",{opacity:0.2,x:-20},{opacity:1,x:0,duration:0.45,ease:"expo.out",immediateRender:false},${T(ts)});\n`;
      cues.push({ kind: "tick", t: ts }); evs.push(ts);
    });
    if (p.strike) {
      const ts = tOf(p.strike, t0) ?? e - 1;
      p.items.forEach((_, j) => { tw += `tl.fromTo("#${id} .l${j} .st",{scaleX:0},{scaleX:1,duration:0.35,ease:"power2.inOut",immediateRender:false},${T(ts + j * 0.15)});tl.to("#${id} .l${j}",{opacity:0.45,duration:0.3},${T(ts + j * 0.15 + 0.2)});\n`; });
      evs.push(ts);
    }
  } else if (p.type === "stats") {
    html += `<div id="${id}" class="${cls} stats">${p.items.map((it, j) => `<div class="gl sb s${j}">${it.ring ? `<svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,.18)" stroke-width="5" fill="none"/><circle class="rg" cx="50" cy="50" r="44" stroke="#A8E6BE" stroke-width="5" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-90 50 50)"/></svg>` : ""}<div class="sbig">${esc(it.big)}</div><div class="ssm">${esc(it.small)}</div></div>`).join("")}</div>\n`;
    tw += `tl.set("#${id}",{opacity:1},${T(t)});\n`;
    let from = t0;
    p.items.forEach((it, j) => {
      const ts = Math.max(t + j * 0.3, (tOf(it.at, from) ?? t + j) - 0.1); from = ts;
      inn(`#${id} .s${j}`, ts); tw += `tl.fromTo("#${id} .s${j} .sbig",{textContent:0},{textContent:${+it.big || 0},snap:{textContent:1},duration:0.6,ease:"power2.out",immediateRender:false},${T(ts + 0.05)});\n`;
      if (it.ring) tw += `tl.fromTo("#${id} .s${j} .rg",{attr:{"stroke-dashoffset":1}},{attr:{"stroke-dashoffset":0},duration:1.2,ease:"power2.inOut",immediateRender:false},${T(ts + 0.1)});\n`;
      cues.push({ kind: "pop", t: ts }); evs.push(ts);
    });
    e = Math.max(e, t + 3.2); slots[zone] = e;
    out(`#${id} .sb`, e - 0.35); e = null;
  } else if (p.type === "pattern") {
    const pts = [[30, 110], [95, 60], [160, 95], [225, 40], [290, 75], [350, 25]];
    html += `<div id="${id}" class="${cls} gl pat"><svg viewBox="0 0 380 140"><polyline points="${pts.map((q) => q.join(",")).join(" ")}" fill="none" stroke="#A8E6BE" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/>${pts.map(([x, y]) => `<circle class="pd" cx="${x}" cy="${y}" r="9" fill="#fff"/>`).join("")}</svg><div class="pl">the <em>pattern</em></div></div>\n`;
    inn(`#${id}`, t);
    tw += `tl.fromTo("#${id} .pd",{scale:0,transformOrigin:"50% 50%"},{scale:1,duration:0.35,stagger:0.12,ease:"back.out(3)",immediateRender:false},${T(t + 0.2)});tl.fromTo("#${id} polyline",{attr:{"stroke-dashoffset":1}},{attr:{"stroke-dashoffset":0},duration:1.1,ease:"power2.inOut",immediateRender:false},${T(t + 0.7)});\n`;
  } else if (p.type === "circle") {
    html += `<svg id="${id}" class="pop circ" style="left:${p.x - p.r - 20}px;top:${p.y - p.r * 0.7 - 20}px;width:${p.r * 2 + 40}px;height:${p.r * 1.4 + 40}px" viewBox="0 0 ${p.r * 2 + 40} ${p.r * 1.4 + 40}"><ellipse cx="${p.r + 20}" cy="${p.r * 0.7 + 20}" rx="${p.r}" ry="${p.r * 0.7}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1" transform="rotate(-8 ${p.r + 20} ${p.r * 0.7 + 20})"/></svg>
<div id="${id}l" class="pop gl chip sm" style="left:${Math.max(40, p.x + p.r * 0.6)}px;top:${p.y - p.r * 0.7 - 175}px">${esc(p.label)}</div>\n`;
    tw += `tl.set("#${id}",{opacity:1},${T(t)});tl.fromTo("#${id} ellipse",{attr:{"stroke-dashoffset":1}},{attr:{"stroke-dashoffset":0},duration:0.7,ease:"power2.inOut",immediateRender:false},${T(t)});\n`;
    inn(`#${id}l`, t + 0.3); out(`#${id},#${id}l`, e - 0.35); e = null;
  } else if (p.type === "cta") {
    html += `<div id="${id}" class="${cls}"><div class="gl btn"><span>${esc(p.text)}</span>${ico("arrow", "ic ar")}<div class="hand">${HAND}</div></div><div class="csub">${esc(p.sub || "")}</div><svg class="down" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v15M6 13l6 6 6-6"/></svg></div>\n`;
    tw += `tl.set("#${id}",{opacity:1},${T(t)});\n`; inn(`#${id} .btn`, t); tw += `tl.fromTo("#${id} .csub",{opacity:0},{opacity:1,duration:0.4,immediateRender:false},${T(t + 0.4)});tl.fromTo("#${id} .down",{opacity:0,y:-10},{opacity:1,y:0,duration:0.4,immediateRender:false},${T(t + 0.6)});tl.to("#${id} .down",{y:16,duration:0.5,yoyo:true,repeat:${Math.max(1, Math.floor((TOTAL - t - 1) / 0.5))},ease:"sine.inOut"},${T(t + 1)});\n`;
    const tp = t + 1.0;
    tw += `tl.fromTo("#${id} .hand",{x:140,y:150,opacity:0},{x:0,y:0,opacity:1,duration:0.6,ease:"expo.out",immediateRender:false},${T(tp - 0.6)});\n`;
    for (let r = tp; r < TOTAL - 0.5; r += 1.5) { tw += `tl.to("#${id} .hand",{scale:0.84,duration:0.12,yoyo:true,repeat:1},${T(r)});tl.to("#${id} .btn",{scale:0.95,duration:0.12,yoyo:true,repeat:1},${T(r)});tl.fromTo("#${id} .btn",{boxShadow:"0 0 0 0 rgba(${ACR},.7)"},{boxShadow:"0 0 0 26px rgba(${ACR},0)",duration:0.8,immediateRender:false},${T(r + 0.1)});\n`; cues.push({ kind: "tick", t: r }); }
    tw += `tl.fromTo("#${id} .ar",{x:0},{x:10,duration:0.45,yoyo:true,repeat:${Math.max(1, Math.floor((TOTAL - t) / 0.45))},ease:"sine.inOut",immediateRender:false},${T(t + 0.6)});\n`;
    e = null;
  } else if (p.type === "letters") { // tiles light up as each letter is spoken
    html += `<div id="${id}" class="${cls} gl lets"><div class="lt">${esc(p.title || "")}</div><div class="lg">${p.letters.map((c, j) => `<b class="lx x${j}"${p.tile ? ` style="width:${p.tile}px;height:${p.tile}px;font-size:${Math.round(p.tile * 0.58)}px;line-height:${p.tile}px"` : ""}>${c}</b>`).join("")}</div></div>\n`;
    inn(`#${id}`, t); let from = t0 - 0.2;
    p.letters.forEach((c, j) => { const ts = p.step ? t + 0.25 + j * p.step : tOf(c, from) ?? t + 0.3 + j * 0.35; // p.step: light in sequence (letters not spoken) from = ts;
      tw += `tl.to("#${id} .x${j}",{backgroundColor:"${ACH}",color:"#16161A",scale:1.12,duration:0.25,ease:"back.out(3)"},${T(ts)});tl.to("#${id} .x${j}",{scale:1,duration:0.3},${T(ts + 0.25)});\n`; evs.push(ts); });
  } else if (p.type === "comment") { // comment bar typing the keyword (default: the word spoken after p.at), finger taps Post
    if (!p.text) { const i0 = words.findIndex((w) => w.start === t0); p.text = (words[i0 + p.at.split(" ").length]?.text || "222").replace(/[.,!?;:]+$/, ""); }
    html += `<div id="${id}" class="${cls} gl cbar"><img src="assets/pfp.jpg"><div class="cin"><span class="ph">${esc(S.ui?.ph ?? "Add a comment…")}</span><span class="typed"></span><span class="caret"></span></div><div class="post">${esc(S.ui?.post ?? "Post")}</div><div class="hand">${HAND}</div></div>\n`;
    inn(`#${id}`, t); const t1 = t + 0.5, step = Math.min(0.14, 0.9 / p.text.length);
    tw += `tl.to("#${id} .ph",{opacity:0,duration:0.15},${T(t1 - 0.1)});\n`;
    [...p.text].forEach((_, j) => { tw += `tl.set("#${id} .typed",{textContent:${JSON.stringify(p.text.slice(0, j + 1))}},${T(t1 + j * step)});\n`; });
    const tp = t1 + p.text.length * step + 0.35;
    tw += `tl.fromTo("#${id} .caret",{opacity:1},{opacity:0,duration:0.3,repeat:${Math.ceil((e - t) / 0.6)},yoyo:true,ease:"steps(1)",immediateRender:false},${T(t)});\n`;
    tw += `tl.fromTo("#${id} .hand",{x:120,y:140,opacity:0},{x:0,y:0,opacity:1,duration:0.5,ease:"expo.out",immediateRender:false},${T(tp - 0.5)});tl.to("#${id} .hand",{scale:0.84,duration:0.12,yoyo:true,repeat:1},${T(tp)});tl.to("#${id} .post",{color:"${ACH}",scale:1.15,duration:0.2,yoyo:true,repeat:1},${T(tp + 0.05)});\n`;
    if (S.capGhost) tw += `tl.to("#${id} .hand",{opacity:0,duration:0.3},${T(tp + 1.1)});\n`; // the finger leaves, so it never sits on the captions
    cues.push({ kind: "tick", t: tp });
  } else if (p.type === "stories") { // profile pic with a spinning story ring, tap, arrow down-left to Instagram's own profile pic
    const fin = !p.end && !p.dur; if (fin) e = TOTAL;
    html += `<div id="${id}" class="${cls} gl sto${S.ctaClean ? " stc" : ""}"><div class="pf"><div class="sring"></div><img src="assets/pfp.jpg"><div class="ripple"></div><div class="badge">${esc(S.ui?.badge ?? "NEW")}</div></div><div><div class="ct">${fmt(p.title || "Tap my *profile picture*")}</div><div class="cs">${fmt(p.sub || "the reading is in my stories")}</div></div><div class="shn"><i></i></div><div class="hand">${HAND}</div></div>
${WIDE ? `<svg id="${id}a" class="pop parr" viewBox="0 0 400 420" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M360 400C300 260 170 190 60 60" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/><path class="hd" d="M40 120L58 56L122 70"/></svg>`
  : `<svg id="${id}a" class="pop parr pv"${p.noArrow ? " style=\"display:none\"" : ""} viewBox="0 0 200 220" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><g stroke="#141418" stroke-width="15" opacity=".55"><path d="M90 20C40 80 50 150 130 195" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/><path class="hd" d="M113 159L130 195L90 199"/></g><path d="M90 20C40 80 50 150 130 195" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"/><path class="hd" d="M113 159L130 195L90 199"/></svg>`}\n`; // 9:16: short arrow down the left margin (x<200) so it never crosses the captions
    inn(`#${id}`, t); const tp = t + 0.9;
    tw += `tl.fromTo("#${id} .sring",{rotation:0},{rotation:${Math.round((e - t) * 90)},duration:${T(e - t)},ease:"none",immediateRender:false},${T(t)});tl.fromTo("#${id} .badge",{scale:0},{scale:1,duration:0.4,ease:"back.out(3)",immediateRender:false},${T(t + 0.5)});\n`;
    tw += `tl.fromTo("#${id} .hand",{x:120,y:120,opacity:0},{x:0,y:0,opacity:1,duration:0.5,ease:"expo.out",immediateRender:false},${T(tp - 0.5)});\n`;
    // ctaClean: compact card, one tap on entry then one every 3 s, no breathing/shine
    for (let r = tp; r < e - 0.6; r += S.ctaClean ? 3 : 1.5) tw += `tl.to("#${id} .hand",{scale:0.84,duration:0.12,yoyo:true,repeat:1},${T(r)});tl.fromTo("#${id} .ripple",{scale:0.7,opacity:0.9},{scale:1.7,opacity:0,duration:0.8,ease:"power2.out",immediateRender:false},${T(r + 0.1)});\n`;
    tw += `tl.set("#${id}a",{opacity:1},${T(t + 0.6)});tl.fromTo("#${id}a path",{attr:{"stroke-dashoffset":1}},{attr:{"stroke-dashoffset":0},duration:0.8,ease:"power2.inOut",immediateRender:false},${T(t + 0.6)});tl.fromTo("#${id}a .hd",{opacity:0},{opacity:1,duration:0.2,immediateRender:false},${T(t + 1.3)});tl.to("#${id}a",{x:${WIDE ? -14 : 6},y:${WIDE ? -14 : 12},duration:${S.ctaClean ? 0.8 : 0.5},yoyo:true,repeat:${Math.max(1, Math.floor((e - t - 1.6) / (S.ctaClean ? 0.8 : 0.5)))},ease:"sine.inOut"},${T(t + 1.5)});\n`;
    // inviting: the card breathes and a light sweeps across the glass every 2.4 s
    if (!S.ctaClean) tw += `tl.to("#${id}",{scale:1.035,duration:0.6,yoyo:true,repeat:${Math.max(1, 2 * Math.floor((e - t - 1.2) / 1.2) - 1)},ease:"sine.inOut"},${T(t + 0.6)});\n`;
    if (!S.ctaClean) for (let r = t + 0.7; r < e - 0.8; r += 2.4) tw += `tl.fromTo("#${id} .shn i",{x:-260},{x:1100,duration:0.9,ease:"power2.inOut",immediateRender:false},${T(r)});\n`;
    cues.push({ kind: "tick", t: tp });
    if (!fin) out(`#${id}a`, e - 0.35);
    if (fin) e = null;
  }
  if (p.type === "list" && p.check) p.items.forEach((_, j) => { tw += `tl.fromTo("#${id} .l${j} .ck",{scale:0,opacity:0},{scale:1,opacity:1,duration:0.4,ease:"back.out(3)",immediateRender:false},${T(Math.max(t + 0.5 + j * 0.2, (tOf(p.items[j].at, t0) ?? t) + 0.35))});\n`; });
  if (e != null && !p.hold) out(`#${id}`, e - 0.35);
});
// full-screen cover (S.cover [{from,to,big,sub}], raw seconds): hides a gross AI glitch (foreign shot, extra hand); captions stay on top
(S.cover || []).forEach((c, k) => {
  const a = tOf(c.from), b = tOf(c.to); evs.push(a, b); cues.push({ kind: "whoosh", t: a });
  html += `<div id="cv${k}" class="pop cover"><div class="cvr"></div><div class="cvn">${esc(c.big)}</div><div class="cvs">${fmt(c.sub || "")}</div></div>\n`;
  tw += `tl.fromTo("#cv${k}",{opacity:0},{opacity:1,duration:0.18,ease:"power2.out",immediateRender:false},${T(a - 0.12)});tl.fromTo("#cv${k} .cvn",{scale:0.8,filter:"blur(14px)"},{scale:1,filter:"blur(0px)",duration:0.7,ease:"expo.out",immediateRender:false},${T(a)});tl.fromTo("#cv${k} .cvr",{rotation:0},{rotation:${Math.round((b - a) * 20)},duration:${T(b - a)},ease:"none",immediateRender:false},${T(a)});tl.fromTo("#cv${k} .cvs",{opacity:0,y:16},{opacity:1,y:0,duration:0.5,ease:"expo.out",immediateRender:false},${T(a + 0.35)});tl.to("#cv${k}",{opacity:0,duration:0.2,ease:"power2.in"},${T(b - 0.08)});\n`;
});
// numerology (S.numer [{from,text,side}]): one glowing number held until the next one, switching sides; from = phrase or raw s
// blur and back.out never in the same tween: the overshoot makes a negative blur, the browser drops it and each render worker shows its own old blur (flicker)
(S.numer || []).forEach((n, k, arr) => {
  const a = n.from == null ? HEADT : tOf(n.from), b = arr[k + 1] ? tOf(arr[k + 1].from) : TOTAL;
  if (a == null || b == null) { console.log("numer skipped: " + n.from); return; }
  html += `<div id="nm${k}" class="pop num ${n.side === "r" ? "nr" : "nl"}">${esc(n.text)}</div>\n`;
  tw += `tl.set("#nm${k}",{visibility:"hidden"},0);tl.set("#nm${k}",{visibility:"visible"},${T(a + 0.05)});tl.fromTo("#nm${k}",{opacity:0,filter:"blur(12px)"},{opacity:1,filter:"blur(0px)",duration:0.35,ease:"power2.out",immediateRender:false},${T(a + 0.05)});tl.fromTo("#nm${k}",{scale:0.6},{scale:1,duration:0.6,ease:"back.out(2)",immediateRender:false},${T(a + 0.05)});tl.fromTo("#nm${k}",{y:0},{y:-12,duration:1.4,yoyo:true,repeat:${Math.max(1, Math.floor((b - a - 1) / 1.4))},ease:"sine.inOut",immediateRender:false},${T(a + 0.6)});${b < TOTAL - 0.01 ? `tl.fromTo("#nm${k}",{opacity:1,scale:1,filter:"blur(0px)"},{opacity:0,scale:1.25,filter:"blur(10px)",duration:0.3,ease:"power2.in",immediateRender:false},${T(b - 0.3)});tl.set("#nm${k}",{visibility:"hidden"},${T(b)});` : ""}\n`;
});
{ const ev = [...new Set(evs.concat(TOTAL))].sort((a, b) => a - b);
  ev.slice(1).forEach((x, i) => { if (x - ev[i] > 5) console.log(`GAP ${ev[i].toFixed(1)}-${x.toFixed(1)}: "${words.filter((w) => w.start > ev[i] && w.start < x).map((w) => w.text).join(" ")}"`); }); }

// headline: readable at frame 0 (only a tiny settle), gone at HEADT
const TRN = S.hook || HEADT; // hook -> body moment (or headline exit when there is no b-roll hook)
// S.headStyle: hand (handwriting + red underline) | outline (white / yellow, black outline) | box (white app box) are the standard; bold = heavy letters on a red label. *lines* = key phrase. 2 lines, 3 at most
const HSZ = { hand: [88, 0.37], outline: [68, 0.51], box: [62, 0.51], bold: [72, 0.55] }, HB = HSZ[S.headStyle]; // largest size, average letter width: the longest line always fits
if (S.headStyle && !HB) throw new Error("unknown headStyle: " + S.headStyle);
const HFS = HB && Math.min(HB[0], 940 / (HB[1] * Math.max(...S.head.map((l) => l.length)))).toFixed(0);
const HLINE = S.headStyle === "hand" ? `<svg id="hbu" viewBox="0 0 400 30" preserveAspectRatio="none"><path d="M4 17 C90 5 210 6 396 12 C300 13 190 17 120 25" fill="none" stroke="#FF2B3F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>` : "";
let head = S.head.map((ln, i) => HB ? `<div class="hb${ln.startsWith("*") ? " key" : ""}"><span id="hb${i}">${esc(ln.replace(/\*/g, ""))}${i === S.head.length - 1 ? HLINE : ""}</span></div>` : `<div class="hl${ln.startsWith("*") ? " ser" : ""}">${esc(ln.replace(/\*/g, ""))}</div>`).join("") + (HB ? "" : `<div id="hul"></div>`); if (HB) head = `<div class="hw h-${S.headStyle}">${head}</div>`;
let headTop = S.headTop ?? (WIDE ? 26 : 175);
if (PK) { // numbers ride the tracked card centres (0.1 s samples) and burst away just before each card moves
  const a = PK[0], fz = Math.round(Math.min(a.L[2], a.R[2]) * 0.66), G = S.pick.glow ?? "255,79,176";
  headTop = Math.min(a.L[1] - a.L[3] / 2, a.R[1] - a.R[3] / 2) - (S.pick.gap ?? 200);
  head = `<div class="pk">${esc(S.pick.head ?? "Pick a card.")}</div>`;
  html = ["L", "R"].map((s, n) => `<div id="pk${s}" class="pkn" style="font-size:${fz}px">${n + 1}</div>`).join("") + (S.pick.corner ? `<div id="pkc">${esc(S.pick.corner)}</div>` : "") + "\n" + html;
  for (const s of ["L", "R"]) {
    const rows = PK.filter((r) => r[s] && r.t <= pickEnd[s] + 0.25);
    tw += `tl.set("#pk${s}",{x:${rows[0][s][0]},y:${rows[0][s][1]}},0);` + rows.slice(1).map((r) => `tl.to("#pk${s}",{x:${r[s][0]},y:${r[s][1]},duration:0.1,ease:"none"},${T(r.t - 0.1)});`).join("") + "\n";
    tw += `tl.fromTo("#pk${s}",{scale:0.92},{scale:1,duration:0.5,ease:"back.out(2)"},0);tl.to("#pk${s}",{opacity:0,scale:1.35,filter:"blur(14px)",duration:0.35,ease:"power2.in"},${T(pickEnd[s] - 0.05)});\n`;
  }
  const sh = (k) => `0 0 ${6 * k}px #fff,0 0 ${18 * k}px rgba(${G},1),0 0 ${42 * k}px rgba(${G},.85),0 0 ${80 * k}px rgba(${G},.6)`;
  tw += `tl.fromTo(".pkn,#pkc",{textShadow:"${sh(1)}"},{textShadow:"${sh(0.55)}",duration:0.7,yoyo:true,repeat:${Math.ceil(HEADT / 0.7)},ease:"sine.inOut",immediateRender:false},0);\n`;
  tw += `tl.fromTo("#head",{scale:1.04},{scale:1,duration:0.6,ease:"expo.out"},0);tl.to("#head,#pkc",{opacity:0,y:-24,filter:"blur(10px)",duration:0.4,ease:"power2.in"},${T(HEADT - 0.4)});\n`;
  cues.push({ kind: "tick", t: pickEnd.R - 0.15 });
} else {
  tw += `tl.fromTo("#head",{scale:${S.attn ? 1.1 : 1.04}},{scale:1,duration:${S.attn ? 0.7 : 0.6},ease:"${S.attn ? "back.out(1.6)" : "expo.out"}"},0);${S.attn ? "" : `tl.fromTo("#head .ser",{opacity:0.0,y:10},{opacity:1,y:0,duration:0.3,ease:"expo.out"},0);`}\n`;
  tw += `${HLINE ? `tl.fromTo("#hbu",{scaleX:0,transformOrigin:"0% 50%"},{scaleX:1,duration:0.45,ease:"power2.inOut"},0.3);` : HB ? S.head.map((ln, i) => ln.startsWith("*") ? `tl.fromTo("#hb${i}",{scale:1},{scale:1.07,duration:0.16,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${T(0.75 + i * 0.08)});` : "").join("") : `tl.fromTo("#hul",{scaleX:0},{scaleX:1,duration:0.7,ease:"expo.inOut"},0.25);`}tl.to("#head,#hshade",{opacity:0,y:-30,filter:"blur(10px)",duration:0.45,ease:"power2.in"},${T(HEADT - 0.45)});\n`;
}

// ---------- attention package for the first seconds (S.attn): sub hit + headline glow at 0, slow push-in, riser into the hook->body cut, flash + punch-out + impact on it ----------
if (S.attn) {
  cues.push({ kind: "hit", t: 0.06 }, { kind: "sting", t: 0.3 }, { kind: "riser", t: TRN }, { kind: "whoosh", t: TRN });
  if (!HB) tw += `tl.fromTo("#head .ser",{textShadow:"0 0 60px rgba(var(--acr),1),0 0 24px rgba(var(--acr),.9)"},{textShadow:"0 0 26px rgba(var(--acr),.55),0 4px 30px rgba(0,0,0,.45)",duration:1.2,ease:"power2.out",immediateRender:false},0.06);\n`;
  tw += `tl.fromTo("#body",{scale:1},{scale:1.06,duration:${T(TRN)},ease:"none",immediateRender:false},0);\n`;
  if (S.hook) { html += `<div id="flash"></div>\n`; tw += `tl.set("#shade",{opacity:0},0);tl.to("#shade",{opacity:1,duration:0.4},${T(TRN)});\n`;
    tw += `tl.fromTo("#flash",{opacity:0},{opacity:0.85,duration:0.12,ease:"power2.out",immediateRender:false},${T(TRN - 0.1)});tl.to("#flash",{opacity:0,duration:0.45,ease:"power2.out"},${T(TRN + 0.02)});\n`;
    tw += `tl.fromTo("#body",{scale:1.12,filter:"blur(8px)"},{scale:1,filter:"blur(0px)",duration:0.5,ease:"expo.out",immediateRender:false},${T(TRN)});\n`;
  } else tw += `tl.to("#body",{scale:1,duration:0.6,ease:"expo.out"},${T(TRN)});\n`;
}

// ---------- zooms (S.zooms [{at, dur=2.5, scale=1.12, slow, origin}]): punch-in on a spoken phrase, hold, ease back out = rhythm on a static talking head ----------
// slow: true = gentle push over the whole stretch instead of a punch. Keep them after the headline (attn push owns 0..TRN).
(S.zooms || []).forEach((z) => {
  const a = tOf(z.at); if (a == null) { console.log("zoom skipped: " + z.at); return; }
  const b = Math.min(TOTAL - 0.05, a + (z.dur ?? 2.5)), sc = z.scale ?? 1.12;
  tw += `tl.set("#body",{transformOrigin:"${z.origin ?? "50% 30%"}"},${T(a)});tl.to("#body",{scale:${sc},duration:${z.slow ? T(Math.max(0.6, b - a - 0.5)) : 0.35},ease:"${z.slow ? "sine.inOut" : "expo.out"}"},${T(a)});tl.to("#body",{scale:1,duration:0.5,ease:"expo.inOut"},${T(b - 0.5)});\n`;
  if (!z.slow) cues.push({ kind: "whoosh", t: a });
  evs.push(a); // a zoom is a visual beat: counts for the GAP check
});

// ---------- captions: Editorial serif (white Inter + key word in white serif italic), word blur-up ----------
const ACC = new Set((S.accent || []).map(norm));
const groups = []; let g = [];
// S.capGhost: the whole line is already on screen, dimmed; each word lights up when it is spoken
const inSplit = (x) => SPLITS.find(([a, b]) => x > a - 0.02 && x < b - 0.15);
if (S.capGhost) words.forEach((w) => { w.text = w.text.replace(/["“”]/g, ""); });
if (S.capGhost) words.forEach((w, i) => { g.push(w); const nx = words[i + 1], len = g.map((x) => x.text).join(" ").length;
  const rest = []; for (let j = i + 1; j < words.length; j++) { rest.push(words[j].text); if (/[.?!]$/.test(words[j].text)) break; } // a leftover word or two stays with its line
  if (nx && !/[.?!]$/.test(w.text) && rest.join(" ").length <= 13 && len + rest.join(" ").length < (inSplit(w.start) ? 38 : 52) && inSplit(nx.start) === inSplit(w.start)) return;
  if (/[.?!]$/.test(w.text) || !nx || len + nx.text.length > (inSplit(w.start) ? 30 : S.capChars ?? 34) || (/[,:]$/.test(w.text) && len > 12) || inSplit(nx.start) !== inSplit(w.start)) {
    const back = []; // a line never ends on a loose connector ("...viernes y"): it opens the next one
    if (nx && !/[.?!,:]$/.test(w.text) && inSplit(nx.start) === inSplit(w.start)) while (g.length > 2 && /^(y|e|o|que|de|del|la|el|los|las|un|una|en|a|al|con|por|para|porque|pero|no|si|se|te|le|lo|me|mi|mis|tu|tus|su|sus|más|muy|tan|ya|cada|este|esta|es|está|ha|\d+|and|or|but|because|that|the|an|to|of|in|at|for|with|if|it|is|are|was|were|who|has|will|so|all|my|your|this|very|there['’]s|you|you['’]ll|you['’]re|i|i['’]m|a)$/i.test(g.at(-1).text)) back.unshift(g.pop());
    groups.push(g); g = back; } });
else words.forEach((w, i) => { g.push(w); const nx = words[i + 1]; const len = g.map((x) => x.text).join(" ").length; if (/[.,?!]$/.test(w.text) || g.length >= 4 || len > 19 || !nx || nx.start - w.end > 0.3) { groups.push(g); g = []; } });
const caps = (S.noCaps ? [] : groups).map((gr, i, arr) => {
  const st = gr[0].start - 0.05, nx = arr[i + 1] ? arr[i + 1][0].start - 0.05 : TOTAL, en = Math.min(nx, gr.at(-1).end + 0.6);
  if (S.capGhost) { const pv = arr[i - 1], sp = inSplit(gr[0].start), edge = (h, x) => { const q = inSplit(x[0].start), o = inSplit(h[0].start); return q && q !== o ? q[0] + 0.12 : Math.min(x[0].start - 0.05, h.at(-1).end + 0.08); }; // next line comes up as soon as the last one is said
    const a = pv ? edge(pv, gr) : S.hook ?? 0, b0 = arr[i + 1] ? edge(gr, arr[i + 1]) : TOTAL, b = sp && arr[i + 1] && !inSplit(arr[i + 1][0].start) ? Math.min(b0, sp[1] - 0.25) : b0; // leaves with the panel
    return { id: `c${i}`, up: !!sp, st: a, dur: b - a, ws: gr.map((w, j) => ({ id: `c${i}w${j}`, t: w.start, txt: esc(w.text.replace(j < gr.length - 1 ? /[.!;]+$/ : /[.,!;:]+$/, "")), acc: ACC.has(norm(w.text)), tn: ACC.has(norm(w.text)) ? toneOf(w.text) : null })) }; }
  return { id: `c${i}`, st, dur: en - st, ws: gr.map((w, j) => ({ id: `c${i}w${j}`, t: w.start, txt: esc(w.text.replace(/[.,!;:]+$/, "")), acc: ACC.has(norm(w.text)), tn: ACC.has(norm(w.text)) ? toneOf(w.text) : null })) };
}).filter((c) => c.dur > 0.1);
fs.writeFileSync(P + "/compositions/caps.html", `<template>
<style>#root{position:absolute;inset:0;} .cg{position:absolute;left:0;top:${S.capTop ?? (WIDE ? 880 : 1385)}px;width:${VW}px;padding:0 ${S.capPadR ?? S.capPad ?? (WIDE ? 220 : 60)}px 0 ${S.capPadL ?? S.capPad ?? (WIDE ? 220 : 60)}px;text-align:center;}
.cw{display:inline-block;margin:0 .13em;font:600 ${S.capSize ?? (WIDE ? 80 : 64)}px Inter;letter-spacing:-.01em;color:#fff;text-shadow:0 3px 18px rgba(0,0,0,.6),0 0 3px rgba(0,0,0,.45);}
.cg.up{top:612px;padding:0 40px;} ${S.capGhost ? ".cg{line-height:1.12;text-wrap:balance;} .cw{text-shadow:0 2px 6px rgba(0,0,0,.75),0 4px 22px rgba(0,0,0,.65);}" : ""}
.cw.a{font:italic 400 ${S.capSize ? Math.round(S.capSize * 1.47) : WIDE ? 118 : 94}px 'Instrument Serif';letter-spacing:0;}
${Object.entries(TONES).map(([k, [h, r]]) => `.cw.k-${k}{color:${h};text-shadow:0 0 26px rgba(${r},.55),0 3px 18px rgba(0,0,0,.6);}`).join("")}${S.capCss ?? ""}</style>
<div id="root" data-composition-id="caps" data-width="${VW}" data-height="${VH}">
${caps.map((c) => `<div id="${c.id}" class="clip cg${c.up ? " up" : ""}" data-start="${T(c.st)}" data-duration="${T(c.dur)}">${c.ws.map((w) => `<span class="cw${w.acc ? " a" : ""}${w.tn ? " k-" + w.tn : ""}" id="${w.id}">${w.txt}</span>`).join("")}</div>`).join("\n")}
</div><script>const tl = gsap.timeline({ paused: true });
${S.capGhost ? caps.map((c) => `tl.fromTo("#${c.ws.map((w) => w.id).join(",#")}",{opacity:0},{opacity:${S.capDim ?? 0.42},duration:0.16,ease:"none",immediateRender:false},${T(c.st)});` + c.ws.map((w) => `tl.to("#${w.id}",{opacity:1,duration:0.14,ease:"power1.out"},${T(Math.max(c.st + 0.17, w.t - 0.03))});tl.fromTo("#${w.id}",{scale:1},{scale:${(1 + Math.min(0.07, 0.2 / w.txt.length)).toFixed(3)},duration:0.12,yoyo:true,repeat:1,ease:"sine.inOut",immediateRender:false},${T(Math.max(c.st + 0.17, w.t - 0.03))});`).join("")).join("\n") : caps.map((c) => c.ws.map((w) => `tl.fromTo("#${w.id}",{opacity:0,y:24,filter:"blur(10px)"},{opacity:1,y:0,filter:"blur(0px)",duration:0.4,ease:"expo.out"},${T(Math.max(c.st, w.t - 0.04))});`).join("")).join("\n")}
tl.set({}, {}, ${TOTAL}); window.__timelines["caps"] = tl;</script></template>`);

// ---------- audio: voice + music bed + soft pops/ticks ----------
ff(["-hide_banner", "-y", "-i", BODY, "-vn", "-ac", "1", "-ar", "48000", P + "/assets/voice.wav"]);
const getI = (txt) => { const m = txt.match(/"input_i"\s*:\s*"(-?[\d.]+)"/); return m ? +m[1] : null; };
const voI = getI(ff(["-hide_banner", "-i", P + "/assets/voice.wav", "-af", "loudnorm=print_format=json", "-f", "null", "-"]));
const MA = S.musicAt ?? 0; // musicAt: the hook has its own soundtrack, our music enters at the cut to the avatar
const bed = musicBed({ file: MUSIC, out: P + "/assets/music.wav", dur: TOTAL + 0.5 - MA, voice: voI, start: S.musicStart, under: S.musicDb, post: `${S.attn && !MA ? `volume='if(between(t,${T(TRN - 0.45)},${T(TRN)}),1-0.65*(t-${T(TRN - 0.45)})/0.45,1)':eval=frame,` : ""}afade=t=in:d=0.6,afade=t=out:st=${(TOTAL - MA - 1.8).toFixed(2)}:d=1.8${MA ? `,adelay=${Math.round(MA * 1000)}:all=1` : ""}` });
console.log(`music from ${bed.from}s, loops ${bed.loops}`);
const KIT = { pop: [0.0, -19.1, -19, 1.2], tick: [0.002, -17.4, -21, 1.2], hit: [0.515, -14.2, -9, 0.9], whoosh: [0.263, -17.1, -12, 1.2], riser: [2.391, -11.9, -17, 2.45], sting: [0.302, -12.2, -22, 1.9] }; // [peak s, loudness, dB vs voice, length]
const audio = cues.sort((a, b) => a.t - b.t).map((c, i) => { const [pk, mm, rel, len] = KIT[c.kind], ms = Math.max(0, pk - c.t); fs.copyFileSync(LK + c.kind + ".wav", P + `/assets/k_${c.kind}.wav`); return `<audio id="fx${i}" class="clip" src="assets/k_${c.kind}.wav" data-start="${T(Math.max(0, c.t - pk))}"${ms ? ` data-media-start="${T(ms)}"` : ""} data-duration="${T(len - ms)}" data-track-index="${7 + (i % 3)}" data-volume="${Math.min(1, Math.pow(10, (voI + rel - mm) / 20)).toFixed(3)}"></audio>`; });

const css = SCENE_CSS + `*{margin:0;padding:0;box-sizing:border-box;}
:root{--ac:#A8E6BE;--acr:168,230,190;} ${Object.entries(TONES).map(([k, [h, r]]) => `.k-${k}{--ac:${h};--acr:${r};}`).join("")}
.kt.gl,.kt .gl{background:linear-gradient(140deg,rgba(var(--acr),.24),rgba(18,18,22,.5) 58%);border-color:rgba(var(--acr),.62);box-shadow:0 18px 50px rgba(0,0,0,.28),0 0 44px rgba(var(--acr),.26),inset 0 1px 0 rgba(255,255,255,.18);}
.kt em{color:var(--ac);text-shadow:0 0 20px rgba(var(--acr),.5);} .kt.chip .ic{background:rgba(var(--acr),.2);stroke:var(--ac);} .kt .li > .ic{stroke:var(--ac);} .kt .sbig{text-shadow:0 0 30px rgba(var(--acr),.55);}
.rg{stroke:var(--ac);} .pat polyline{stroke:var(--ac);}
html,body{width:${VW}px;height:${VH}px;overflow:hidden;background:#000;}
#body{position:absolute;left:0;top:0;width:${VW}px;height:${VH}px;object-fit:cover;}
${S.grid ? `#grid{position:absolute;left:${S.grid.left ?? 168}px;top:${S.grid.top ?? 1000}px;width:${S.grid.width ?? 744}px;display:grid;grid-template-columns:repeat(${S.grid.lines[0].length},1fr);row-gap:1px;padding:26px 30px;background:#fff;border-radius:6px;box-shadow:0 14px 40px rgba(0,0,0,.35);} #grid span{text-align:center;font:500 ${S.grid.font ?? 29}px Poppins;color:#1d1d1f;line-height:${S.grid.lh ?? 34}px;}` : ""}
#ov{position:absolute;left:0;top:0;width:${LW}px;height:${LH}px;transform:scale(${OK});transform-origin:0 0;}
#flash{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 45%,rgba(255,255,255,.95),rgba(var(--acr),.55) 45%,rgba(0,0,0,0) 80%);z-index:40;}
#shade{position:absolute;left:0;right:0;bottom:0;height:${WIDE ? 430 : 720}px;background:linear-gradient(180deg,transparent,rgba(0,0,0,.42));}
#hshade{position:absolute;left:0;top:0;width:${LW}px;height:620px;background:radial-gradient(ellipse 90% 75% at 50% 15%,rgba(0,0,0,.55),rgba(0,0,0,.2) 60%,rgba(0,0,0,0));}
#head{position:absolute;left:0;top:${headTop}px;width:${LW}px;text-align:center;}
.pk{font:800 ${S.pick?.size ?? 86}px Inter;letter-spacing:-.02em;color:#fff;-webkit-text-stroke:6px #121214;paint-order:stroke fill;text-shadow:0 4px 22px rgba(0,0,0,.5);}
.pkn{position:absolute;left:0;top:0;width:400px;height:400px;margin:-200px 0 0 -200px;display:flex;align-items:center;justify-content:center;font-family:Inter;font-weight:800;line-height:1;color:#fff;}
#pkc{position:absolute;left:64px;top:${S.pick?.cornerTop ?? 420}px;font:800 92px Inter;letter-spacing:-.02em;color:#fff;}
${PK || (HB && !S.headShade) ? "#hshade{display:none;}" : ""}
.hl{font:800 92px Inter;letter-spacing:-.035em;line-height:1.02;color:#fff;text-shadow:0 4px 30px rgba(0,0,0,.45);}
.hl.ser{font:italic 400 112px 'Instrument Serif';letter-spacing:-.005em;color:#fff;margin-top:2px;}
.hb{white-space:nowrap;} .h-bold .hb{font:900 ${HFS}px Montserrat;letter-spacing:-.035em;line-height:1.08;color:#fff;text-shadow:0 5px 0 rgba(0,0,0,.35),0 6px 30px rgba(0,0,0,.6);}
.hb span{display:inline-block;} .h-bold .key span{background:#E3122B;border-radius:.21em;padding:.02em .29em .08em;margin-top:.08em;text-shadow:none;box-shadow:0 10px 34px rgba(0,0,0,.4);}
.h-box .hb{font:700 ${HFS}px 'TikTok Sans';letter-spacing:-.01em;line-height:1;} .h-box span{background:#fff;color:#111;padding:.2em .42em .24em;border-radius:.3em;} .h-box .key{margin-top:-.06em;} .h-box .key span{color:#E3122B;}
.h-outline .hb{font:800 ${HFS}px 'TikTok Sans';letter-spacing:-.01em;line-height:1.16;color:#fff;} .h-outline span{-webkit-text-stroke:.22em #000;paint-order:stroke fill;stroke-linejoin:round;} .h-outline .key span{color:#FFE14A;}
.h-hand{transform:rotate(-2deg);} .h-hand .hb{font:400 ${HFS}px 'Caveat Brush';line-height:1.02;color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.75),0 0 34px rgba(0,0,0,.55);} .h-hand span{position:relative;} #hbu{position:absolute;left:-2%;bottom:-24px;width:104%;height:30px;overflow:visible;}
#hul{width:170px;height:4px;margin:20px auto 0;border-radius:2px;background:var(--ac);box-shadow:0 0 18px rgba(var(--acr),.8);}
.pop{position:absolute;opacity:0;}
.gl{background:rgba(18,18,22,.46);backdrop-filter:blur(22px) saturate(150%);-webkit-backdrop-filter:blur(22px) saturate(150%);border:1.5px solid rgba(255,255,255,.28);box-shadow:0 18px 50px rgba(0,0,0,.28),inset 0 1px 0 rgba(255,255,255,.18);color:#fff;font-family:Inter;}
.tl{left:${S.popSide ?? 56}px;top:${S.popTop ?? 150}px;transform-origin:0 0;} .tr{right:${S.popSide ?? 56}px;top:${S.popTop ?? 150}px;transform-origin:100% 0;} .ml{left:56px;top:900px;transform-origin:0 50%;}
.top{left:90px;top:${(S.popTop ?? 150) - 10}px;width:900px;transform-origin:50% 0;} .cta{left:0;width:1080px;top:1080px;display:flex;flex-direction:column;align-items:center;}
${S.popCenter ? ".tl,.tr{left:0;right:0;margin:0 auto;width:fit-content;transform-origin:50% 0;}" : ""}
.chip{display:flex;align-items:center;gap:16px;padding:20px 30px 20px 22px;border-radius:999px;font-weight:700;font-size:40px;letter-spacing:-.01em;white-space:nowrap;}
.chip .ic{width:54px;height:54px;padding:10px;border-radius:50%;background:rgba(255,255,255,.14);} .chip.sm{font-size:32px;padding:12px 24px;font-weight:600;}
.chip em,.qt em,.pl em,.ct em{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-size:1.25em;letter-spacing:0;}
.card{display:flex;align-items:center;gap:24px;padding:26px 36px 26px 26px;border-radius:34px;}
.cic{width:96px;height:96px;border-radius:26px;background:var(--ac);display:flex;align-items:center;justify-content:center;} .cic svg{width:60px;height:60px;stroke:#16161A;}
.ct{font:italic 400 64px 'Instrument Serif';line-height:1;} .cs{font-weight:500;font-size:32px;color:rgba(255,255,255,.75);margin-top:6px;}
.qcard{width:900px;padding:40px 50px 44px;border-radius:40px;text-align:center;} .qm{width:82px;height:82px;margin:0 auto 14px;border-radius:50%;background:var(--ac);color:#16161A;font:800 56px/82px Inter;}
.qt{font-weight:700;font-size:62px;line-height:1.08;letter-spacing:-.025em;}
.day{display:flex;justify-content:space-between;padding:30px 60px 26px;border-radius:40px;}
.trk{position:absolute;left:150px;right:150px;top:72px;height:4px;border-radius:2px;background:rgba(255,255,255,.22);} .trk b{position:absolute;inset:0;background:linear-gradient(90deg,var(--ac),#FF9C86);border-radius:2px;transform-origin:0 50%;transform:scaleX(0);}
.nd{position:relative;width:180px;display:flex;flex-direction:column;align-items:center;} .dot{width:84px;height:84px;border-radius:50%;border:2px solid rgba(255,255,255,.55);background:rgba(18,18,22,.6);display:flex;align-items:center;justify-content:center;} .dot svg{width:44px;height:44px;}
.nl{font-weight:700;font-size:32px;margin-top:12px;opacity:.6;} .tag{font:italic 400 40px 'Instrument Serif';height:44px;margin-top:2px;opacity:0;white-space:nowrap;}
.list{padding:30px 40px 34px 34px;border-radius:36px;min-width:560px;} .lt{font-weight:700;font-size:26px;letter-spacing:.24em;color:var(--ac);margin-bottom:14px;}
.li{position:relative;display:flex;align-items:center;gap:18px;font-weight:600;font-size:42px;padding:10px 0;} .li .ic{width:46px;height:46px;flex:none;}
.li .st{position:absolute;left:58px;right:-6px;top:50%;height:4px;border-radius:2px;background:#FF9C86;transform-origin:0 50%;transform:scaleX(0);}
.stats{display:flex;justify-content:center;gap:28px;opacity:0;} .sb{position:relative;width:300px;height:300px;border-radius:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;opacity:0;}
.sbig{font:800 150px/1 Inter;letter-spacing:-.05em;} .ssm{font:italic 400 52px 'Instrument Serif';margin-top:4px;} .ring{position:absolute;left:20px;top:20px;width:260px;height:260px;}
.pat{padding:26px 30px 22px;border-radius:36px;} .pat svg{width:380px;height:140px;display:block;overflow:visible;} .pl{font-weight:700;font-size:38px;text-align:center;margin-top:8px;}
.circ{overflow:visible;filter:drop-shadow(0 0 10px rgba(0,0,0,.4));}
.btn{position:relative;display:flex;align-items:center;gap:20px;padding:30px 50px;border-radius:999px;font-weight:800;font-size:54px;letter-spacing:-.02em;background:rgba(18,18,22,.55);border:2px solid var(--ac);}
.btn .ar{width:52px;height:52px;stroke:var(--ac);} .csub{font:italic 400 44px 'Instrument Serif';color:#fff;margin-top:16px;text-shadow:0 3px 14px rgba(0,0,0,.6);}
.down{width:80px;height:80px;margin-top:6px;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5));}
.hand{position:absolute;right:-40px;top:60px;width:130px;height:130px;filter:drop-shadow(0 10px 20px rgba(0,0,0,.45));opacity:0;transform-origin:30% 10%;} .hand svg{width:100%;height:100%;}
.li .ck{display:flex;margin-left:auto;padding-left:22px;opacity:0;} .li .ck svg{width:44px;height:44px;padding:7px;border-radius:50%;background:var(--ac);stroke:#16161A;stroke-width:3;}
.lets{padding:28px 34px 34px;border-radius:38px;text-align:center;} .lets .lt{margin-bottom:18px;} .lg{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;} .lx{width:104px;height:104px;border-radius:26px;background:rgba(255,255,255,.12);border:1.5px solid rgba(255,255,255,.3);font:800 60px/104px Inter;color:#fff;}
.cbar{display:flex;align-items:center;gap:22px;width:900px;padding:20px 30px 20px 20px;border-radius:999px;} .cbar img{width:86px;height:86px;border-radius:50%;object-fit:cover;flex:none;}
.cin{flex:1;position:relative;display:flex;align-items:center;height:70px;font-weight:800;font-size:54px;} .ph{position:absolute;left:0;font-weight:500;font-size:44px;color:rgba(255,255,255,.55);} .caret{display:inline-block;width:4px;height:56px;background:var(--ac);margin-left:6px;}
.post{font-weight:800;font-size:42px;color:#7FB2FF;flex:none;} .cbar .hand{right:-20px;top:56px;}
.sto{display:flex;align-items:center;gap:30px;padding:28px 44px 28px 28px;border-radius:44px;} .sto .ct{font-size:58px;} .sto .ct em{font-size:1em;}
.pf{position:relative;width:190px;height:190px;flex:none;} .sring{position:absolute;inset:0;border-radius:50%;background:conic-gradient(#F9CE34,#EE2A7B,#6228D7,#F9CE34);}
.pf img{position:absolute;inset:9px;width:172px;height:172px;border-radius:50%;object-fit:cover;border:7px solid #141418;} .ripple{position:absolute;inset:0;border-radius:50%;border:5px solid #fff;opacity:0;}
.badge{position:absolute;left:50%;bottom:-14px;margin-left:-52px;width:104px;padding:5px 0;border-radius:12px;background:linear-gradient(90deg,#EE2A7B,#6228D7);font:900 24px Inter;letter-spacing:.12em;color:#fff;text-align:center;border:4px solid #141418;}
.sto .hand{left:120px;right:auto;top:110px;}
.stc{gap:22px;padding:18px 34px 18px 18px;border-radius:999px;width:fit-content!important;max-width:900px;left:0!important;right:0!important;margin:0 auto;} .stc .pf{width:128px;height:128px;} .stc .pf img{inset:7px;width:114px;height:114px;border-width:5px;}
.stc .ct{font-size:46px;} .stc .cs{font-size:30px;margin-top:4px;} .stc .badge{width:78px;margin-left:-39px;font-size:18px;bottom:-10px;border-width:3px;} .stc .hand{left:78px;top:74px;transform-origin:30% 10%;} .stc .shn{display:none;} .shn{position:absolute;inset:0;border-radius:inherit;overflow:hidden;pointer-events:none;} .shn i{position:absolute;top:-20%;left:0;width:150px;height:140%;background:linear-gradient(100deg,rgba(255,255,255,0),rgba(255,255,255,.22),rgba(255,255,255,0));transform:translateX(-260px) skewX(-18deg);}
.parr.pv{left:40px;top:1300px;width:200px;height:220px;}.parr{left:70px;top:1270px;width:330px;height:350px;overflow:visible;filter:drop-shadow(0 4px 12px rgba(0,0,0,.55));}
.bot{left:90px;width:900px;top:1060px;transform-origin:50% 100%;}
.cover{left:0;top:0;width:${LW}px;height:${LH}px;z-index:30;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 42%,#3B1C6E,#14082B 55%,#06030D);}
.cvr{position:absolute;left:50%;top:42%;width:1500px;height:1500px;margin:-750px 0 0 -750px;background:repeating-conic-gradient(rgba(255,210,94,.07) 0 6deg,transparent 6deg 18deg);border-radius:50%;}
.cvn{position:relative;font:800 260px/1 Inter;letter-spacing:-.04em;color:#FFE9A8;text-shadow:0 0 30px rgba(255,210,94,.9),0 0 90px rgba(255,210,94,.6),0 0 160px rgba(160,90,255,.6);margin-top:-200px;}
.cvs{position:relative;font:italic 400 76px 'Instrument Serif';color:#fff;margin-top:30px;text-align:center;} .cvs em{color:#FFD25E;}
.num{top:${S.numTop ?? 1150}px;font:800 104px/1 Inter;letter-spacing:-.03em;color:#FFE9A8;text-shadow:0 0 18px rgba(255,210,94,.95),0 0 50px rgba(255,210,94,.6),0 0 90px rgba(160,90,255,.55);} .num.nl{left:54px;transform-origin:0 50%;} .num.nr{right:54px;transform-origin:100% 50%;}
${S.attn && S.headTone ? "#head .ser{color:var(--ac);}" : ""}${S.headShade ? `#hshade{top:0;left:0;width:100%;height:760px;background:linear-gradient(rgba(0,0,0,${S.headShade}),rgba(0,0,0,${S.headShade}) 58%,transparent) !important;}` : ""}${POPCSS}
${WIDE ? `.tl{left:48px;top:56px;} .tr{right:48px;top:56px;} .ml{left:48px;top:330px;} .top{left:318px;top:44px;} .hl{font-size:70px;} .hl.ser{font-size:88px;} #hul{margin-top:12px;} .bot{left:318px;top:420px;} .cta{width:${LW}px;top:400px;} .parr{left:30px;top:20px;}` : ""}${S.css ?? ""}`;
fs.writeFileSync(P + "/index.html", `<!doctype html>
<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=${VW}, height=${VH}" />
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Poppins:wght@500;600&family=Instrument+Serif:ital@0;1&family=Montserrat:ital,wght@1,600&family=TikTok+Sans:wght@700;800&family=Caveat+Brush&display=block" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>${css}</style></head><body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="${VW}" data-height="${VH}">
<video id="body" class="clip" src="assets/body.mp4" data-start="0" data-duration="${TOTAL}" data-media-start="0" data-track-index="1" muted playsinline></video>
${DEFS}<div id="shade"></div><div id="ov">${S.grid ? `<div id="grid">${S.grid.lines.map((l) => [...l].map((c) => `<span>${c}</span>`).join("")).join("")}</div>` : ""}<div id="hshade"></div><div id="head" class="${S.headTone ? "k-" + S.headTone : ""}">${head}</div>
${html}</div>
<div id="caps" data-composition-id="caps" data-composition-src="compositions/caps.html" data-start="0" data-duration="${TOTAL}" data-track-index="3" data-track-kind="captions" data-width="${VW}" data-height="${VH}" style="z-index:50"></div>
<audio id="vo" class="clip" src="assets/voice.wav" data-start="0" data-track-index="4" data-volume="1"></audio>
<audio id="bgm" class="clip" src="assets/music.wav" data-start="0" data-duration="${TOTAL}" data-track-index="5" data-volume="1"></audio>
${audio.join("\n")}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${tw}tl.set({}, {}, ${TOTAL});
window.__timelines["main"] = tl;
</script></body></html>`);
console.log(`${SLUG}: cut ${(rawLen - acc).toFixed(1)}s of ${rawLen.toFixed(1)}s, total ${TOTAL}s, pops ${S.pops.length}, caps ${caps.length}`);
if (RENDER) {
  const o = `${P}-render.mp4`;
  // one render at a time: parallel queues oversubscribe the 8 cores (e11: 10-45 min each vs ~5 solo)
  const LOCK = "<TOOLS>/hf-render.lock", nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  for (let said = 0; ; nap(5000)) { try { fs.mkdirSync(LOCK); break; } catch { if (!said++) console.log("waiting for another render to finish..."); try { if (Date.now() - fs.statSync(LOCK).mtimeMs > 45 * 60e3) fs.rmSync(LOCK, { recursive: true, force: true }); } catch {} } }
  let r; try { r = spawnSync("npx", ["hyperframes@0.9.67", "render", "--workers", process.env.HF_WORKERS ?? "5", "--fps", "30", "--crf", "20", ...(process.env.HF_FLAGS?.split(" ") ?? []), "-o", `"${o}"`], { cwd: P, env, encoding: "utf8", shell: true, maxBuffer: 1 << 26 }); } finally { fs.rmSync(LOCK, { recursive: true, force: true }); }
  if (r.status !== 0) throw new Error("render failed: " + (r.stderr || r.stdout).slice(-800));
  fs.mkdirSync(OUTDIR, { recursive: true });
  let name = NAME, k = 2; while (fs.existsSync(`${OUTDIR}/${name}.mp4`)) name = `${NAME} ${k++}`;
  ff(["-hide_banner", "-y", "-i", o, "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", `${OUTDIR}/${name}.mp4`]);
  fs.rmSync(o, { force: true }); fs.rmSync(BODY, { force: true }); fs.rmSync(P + "/.hyperframes", { recursive: true, force: true });
  console.log("delivered " + `${OUTDIR}/${name}.mp4`);
}
