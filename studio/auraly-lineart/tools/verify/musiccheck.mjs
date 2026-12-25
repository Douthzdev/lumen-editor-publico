// musiccheck.mjs <voice.wav> <music.wav>: the loudest 3 s of the bed must sit about UNDER dB below the voice
import { spawnSync } from "node:child_process";
import { shortTerm, UNDER } from "../music.mjs";
const [v, m] = process.argv.slice(2), r = spawnSync("<TOOLS>/ffmpeg/bin/ffmpeg.exe", ["-hide_banner", "-i", v, "-af", "ebur128", "-f", "null", "-"], { encoding: "utf8" });
const d = Math.max(...shortTerm(m)) - +[...r.stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)[1], bad = d > 1 - UNDER;
console.log(`  MUSIC loudest ${d.toFixed(1)} dB vs voice${bad ? "  TOO LOUD" : ""}`); process.exit(bad ? 1 : 0);
