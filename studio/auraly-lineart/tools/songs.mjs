// Song queue 1..N: every video takes the next song, then it starts over. The queue decides WHICH songs a batch gets;
// the mood of the copy only decides which video of the batch gets which of them (optional songs.json: [{n, arquivo, clima:{esperanca:0.8,...}}]; without it songs go in alphabetical order).
// usage: node songs.mjs <batch> <slug>:<avatar>:<mood> ...   mood = esperanca|alegre|triste|misterio|tensao|calma
//        prints { slug: path }; the same batch always returns the same songs. Without arguments: self-check.
import fs from "node:fs";
import { SONGS, LIB } from "./music.mjs";
const HERE = "<STUDIO>/auraly-lineart/tools/", STATE = "<STUDIO>/auraly-min/songs-queue.json";
export const MOODS = ["esperanca", "alegre", "triste", "misterio", "tensao", "calma"];
// numbers never change; a new file in the folder goes to the end, a removed one is skipped
export function catalog() {
  const cat = fs.existsSync(HERE + "songs.json") ? JSON.parse(fs.readFileSync(HERE + "songs.json", "utf8")) : [], have = SONGS(); let n = Math.max(0, ...cat.map((c) => c.n));
  return [...cat.filter((c) => have.includes(c.arquivo)), ...have.filter((f) => !cat.some((c) => c.arquivo === f)).map((f) => ({ n: ++n, arquivo: f, clima: {} }))];
}
export function assign(cat, st, batch, vids) {
  if (st.batches[batch]) { const b = st.batches[batch]; if (b.length !== vids.length || vids.some((v) => !b.some((x) => x.slug === v.slug))) throw new Error(`batch ${batch} already has other videos`); return b; }
  if (!cat.length) throw new Error("no songs in " + LIB);
  for (const v of vids) if (!MOODS.includes(v.mood)) throw new Error("unknown mood: " + v.mood);
  const pick = vids.map((_, i) => { const after = cat.filter((c) => c.n > st.last), q = [...after, ...cat.filter((c) => c.n <= st.last)]; return q[i % q.length]; });
  const heard = (av, n) => Object.values(st.batches).flat().filter((x) => x.avatar === av && x.n === n).length;
  // an avatar gets a song it has not had yet before any mood match
  const score = (v, c) => (c.clima[v.mood] ?? 0) - 100 * heard(v.avatar, c.n);
  for (let moved = true; moved;) { moved = false;
    for (let i = 0; i < pick.length; i++) for (let j = i + 1; j < pick.length; j++)
      if (score(vids[i], pick[j]) + score(vids[j], pick[i]) > score(vids[i], pick[i]) + score(vids[j], pick[j]) + 1e-9) { const last = pick[i]; pick[i] = pick[j]; pick[j] = last; moved = true; } }
  const order = vids.map((_, i) => { const q = [...cat.filter((c) => c.n > st.last), ...cat.filter((c) => c.n <= st.last)]; return q[i % q.length].n; });
  st.last = order.at(-1);
  return st.batches[batch] = vids.map((v, i) => ({ ...v, n: pick[i].n, song: pick[i].arquivo }));
}
const [batch, ...args] = process.argv.slice(2);
if (process.argv[1]?.replace(/\\/g, "/").endsWith("songs.mjs")) {
  if (batch) {
    const st = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : { last: 0, batches: {} };
    const vids = args.map((a) => { const [slug, avatar, mood] = a.split(":"); return { slug, avatar, mood }; }); if (!vids.length) throw new Error("no videos given");
    const r = assign(catalog(), st, batch, vids); fs.writeFileSync(STATE + ".tmp", JSON.stringify(st, null, 1)); fs.renameSync(STATE + ".tmp", STATE);
    console.error(r.map((x) => `${x.slug} (${x.mood}) -> ${x.n} ${x.song}`).join("\n") + `\nnext batch starts after song ${st.last}`);
    console.log(JSON.stringify(Object.fromEntries(r.map((x) => [x.slug, LIB + x.song]))));
  } else {
    const cat = catalog(), st = { last: 0, batches: {} }, av = ["a", "b", "c", "d", "e"], ok = (c, m) => { if (!c) throw new Error("FAIL " + m); };
    let k = 0; const all = [];
    for (let b = 0; b < cat.length; b++) all.push(...assign(cat, st, "b" + b, av.map((a) => ({ slug: `s${k}`, avatar: a, mood: MOODS[k++ % 6] }))));
    for (let r = 0; r < 5; r++) ok(new Set(all.slice(r * cat.length, (r + 1) * cat.length).map((x) => x.n)).size >= cat.length - 4, "round " + r); // a batch across the restart may swap songs
    for (const n of cat) ok(all.filter((x) => x.n === n.n).length === 5, "song uses " + n.n);
    const cov = av.map((a) => new Set(all.filter((x) => x.avatar === a).map((x) => x.n)).size);
    ok(assign(cat, st, "b0", av.map((a, i) => ({ slug: "s" + i, avatar: a, mood: "calma" }))) === st.batches.b0, "same batch, same songs");
    console.log(`${cat.length} songs, all used equally; different songs per avatar after ${cat.length} batches of 5: ${cov.join(" ")}`);
  }
}
