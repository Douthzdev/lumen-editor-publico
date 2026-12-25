// Music bed shared by the editors: level, start point and loop, all measured per song.
// The LOUDEST 3 s of the song sits UNDER dB below the voice; the average hides songs that start quiet and swell.
// Self-check over the whole library: node music.mjs [seconds] [voice LUFS]
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
export const UNDER = 24, LIB = "<MUSIC_DIR>/", XF = 3;
export const SONGS = () => fs.readdirSync(LIB).filter((f) => /\.(mp3|m4a|wav|flac|ogg)$/i.test(f)).sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);
// evens slow swells (quiet intro, loud chorus) by at most ~8 dB up, before the level is measured
const LEVEL = "dynaudnorm=f=500:g=31:p=0.5:r=0.12:m=2.5";
const run = (args) => { const r = spawnSync("<TOOLS>/ffmpeg/bin/ffmpeg.exe", ["-nostdin", "-hide_banner", "-y", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }); if (r.status) throw new Error(r.stderr.slice(-600)); return r.stderr; };
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
// 3 s loudness every 0.1 s; s[i] covers i/10 .. i/10+3 s
export const shortTerm = (file) => { const s = [...run(["-i", file, "-vn", "-af", "ebur128", "-f", "null", "-"]).matchAll(/ S:\s*(-?[\d.]+)/g)].map((m) => +m[1]).slice(30); if (!s.length) throw new Error("music not measured: " + file); return s; };

// Writes the finished bed. start: null = skip a nearly silent intro by itself. under < UNDER (louder music) is ignored on purpose.
export function musicBed({ file, out, dur, voice, start = null, under = UNDER, post = "" }) {
  const raw = shortTerm(file), body = pct(raw, 0.6);
  const from = start ?? Math.max(0, raw.findIndex((x) => x > body - 9) / 10);
  // usable end: the fade-out of the song is left out of a loop
  let e = raw.length - 1; while (e > 0 && raw[e] < body - 6) e--;
  const end = e / 10 + 3, len = end - from, tmp = out + ".tmp.wav";
  if (len < 2 * XF + 1) throw new Error("song too short after start: " + file);
  const full = raw.length / 10 + 3 - from, n = full >= dur ? 1 : Math.ceil((dur - XF) / (len - XF));
  // song shorter than the video: repeats are crossfaded, never a hard restart
  const cut = n === 1 ? `[0:a]atrim=${from}:${from + dur + 1},asetpts=PTS-STARTPTS[m]`
    : `[0:a]atrim=${from}:${end},asetpts=PTS-STARTPTS,asplit=${n}${Array.from({ length: n }, (_, i) => `[s${i}]`).join("")};` + Array.from({ length: n - 1 }, (_, i) => `[${i ? "x" + i : "s0"}][s${i + 1}]acrossfade=d=${XF}:c1=qsin:c2=qsin[${i === n - 2 ? "m" : "x" + (i + 1)}]`).join(";");
  run(["-i", file, "-vn", "-filter_complex", `${cut};[m]aresample=48000,aformat=channel_layouts=stereo,${LEVEL}[o]`, "-map", "[o]", "-t", String(dur), "-c:a", "pcm_f32le", tmp]);
  const gain = voice - Math.max(UNDER, under) - Math.max(...shortTerm(tmp));
  run(["-i", tmp, "-af", `volume=${gain.toFixed(2)}dB,${post || "anull"}`, "-ar", "48000", "-ac", "2", out]);
  fs.unlinkSync(tmp);
  return { from, loops: n - 1, gain };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const T = +(process.argv[2] ?? 30), V = +(process.argv[3] ?? -18), O = `<TOOLS>/temp/chk_${T}.wav`; let bad = 0;
  SONGS().forEach((f, i) => {
    const b = musicBed({ file: LIB + f, out: O, dur: T, voice: V }), s = shortTerm(O), top = Math.max(...s) - V, jump = Math.max(...s.slice(30).map((x, k) => Math.abs(x - s[k])));
    const ok = Math.abs(top + UNDER) < 0.4 && Math.abs(s.length / 10 + 3 - T) < 0.35; if (!ok) bad++;
    console.log(`${ok ? "ok " : "BAD"} ${String(i + 1).padStart(2)} loudest ${top.toFixed(1)} median ${(pct(s, 0.5) - V).toFixed(1)} quiet ${(pct(s, 0.1) - V).toFixed(1)} jump3s ${jump.toFixed(0)} start ${b.from} loops ${b.loops} | ${f.slice(0, 48)}`);
  });
  fs.unlinkSync(O); console.log(bad ? bad + " BAD" : "all ok"); process.exit(bad ? 1 : 0);
}
