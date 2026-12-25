// Which headline style each video of a batch gets. The mood of the copy proposes, the batch keeps the three styles balanced
// and an avatar only repeats a style after using the other ones. usage: headStyles("e23", [["mateo", "esperanca"], ...]) -> ["hand", ...]
// hand = handwriting + red underline (intimate, faith, longing); outline = white/yellow with black outline (loud, money, urgency); box = white app box (secret, direct message)
// A third item in an entry forces the style. Run this file alone for the self-check.
import { pathToFileURL } from "node:url";
export const STYLES = ["hand", "outline", "box"]; // default order
const FIT = { esperanca: ["hand", "outline", "box"], triste: ["hand", "box", "outline"], alegre: ["outline", "hand", "box"], tensao: ["outline", "box", "hand"], misterio: ["box", "hand", "outline"], calma: ["box", "hand", "outline"] };
export function headStyles(batch, vids) {
  const cap = Math.ceil(vids.length / 3), used = {}, by = {}, out = [], n = vids.length, shift = (+String(batch).replace(/\D/g, "") || 0) % n; // another avatar chooses first in each batch
  const take = (i, x) => { out[i] = x; used[x] = (used[x] ?? 0) + 1; (by[vids[i][0]] ??= []).push(x); };
  vids.forEach(([, mood, force], i) => { if (!FIT[mood]) throw new Error("unknown mood: " + mood); if (force) { if (!STYLES.includes(force)) throw new Error("unknown headline style: " + force); take(i, force); } });
  for (let k = 0; k < n; k++) {
    const i = (k + shift) % n; if (out[i]) continue;
    const [av, mood] = vids[i], mine = by[av] ?? [], times = (x) => mine.filter((y) => y === x).length, low = Math.min(...STYLES.map(times));
    const fresh = FIT[mood].filter((x) => times(x) === low); take(i, fresh.find((x) => (used[x] ?? 0) < cap) ?? fresh.sort((x, y) => used[x] - used[y])[0]);
  }
  return out;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const ok = (c, m) => { if (!c) throw new Error("FAIL " + m); }, AV = ["a", "b", "c", "d", "e"];
  for (let b = 1; b < 40; b++) for (const per of [1, 2, 3, 5]) for (const mix of [["esperanca"], Object.keys(FIT)]) {
    const v = AV.flatMap((a) => Array.from({ length: per }, (_, k) => [a, mix[(k + b) % mix.length]])), r = headStyles("e" + b, v);
    ok(r.length === v.length && r.every((x) => STYLES.includes(x)), "all filled");
    for (const x of STYLES) ok(r.filter((y) => y === x).length <= Math.ceil(v.length / 3) + 1, "balanced");
    if (per === 2) for (const a of AV) ok(new Set(r.filter((_, i) => v[i][0] === a)).size === 2, "avatar varies");
  }
  ok(headStyles("e1", [["a", "calma", "hand"]])[0] === "hand", "forced"); console.log("headline styles ok");
}
