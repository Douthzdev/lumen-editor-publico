// v21-v23 (2026-12-01): relationship / zodiac copies ("is he coming back", "the mistake your sign makes", "was he The One").
// Same look as v14-v17 (fx + rich + calm + luminous bg); every drawing is rebuilt from the copy.
import { C, smooth, figure, cardBack, headline, ctaScene, cta } from "./lib.mjs";
import { seg7, threeCards } from "./videos.mjs";
import { eye, waves, phone } from "./videos2.mjs";

const M = "<MUSIC_DIR>/";
const G = (s) => `<span class="gold">${s}</span>`;
const T = (x) => (+x).toFixed(2);
const label = (S, s, t, col = C.gold, y = 430) => S.text(540, y, s, { font: "Montserrat", weight: 800, size: 46, color: col, t, ls: 0.06 });
const circle = (cx, cy, r) => `M${cx},${cy - r} a${r},${r} 0 1,1 -0.1,0`;
const group = (S, inner) => { const id = S.uid("g"); S.push(`<g id="${id}">`); inner(); S.push(`</g>`); return id; };
const out = (S, id, t) => S.t(`tl.to("#${id}",{opacity:0,duration:0.3,ease:"power2.in"},${T(t)});`);

// zodiac glyphs in a -50..50 box, absolute commands only (so xf can move/scale them)
const ZOD = {
  aries: "M0,45 V-5 C-5,-50 -55,-55 -55,-18 C-55,0 -38,6 -28,0 M0,-5 C5,-50 55,-55 55,-18 C55,0 38,6 28,0",
  taurus: "M-28,18 A28,28 0 1,1 28,18 A28,28 0 1,1 -28,18 M-48,-42 Q-42,-12 0,-12 Q42,-12 48,-42",
  gemini: "M-38,-44 Q0,-32 38,-44 M-38,44 Q0,32 38,44 M-16,-38 V38 M16,-38 V38",
  cancer: "M44,-14 C30,-40 -30,-44 -46,-16 M-10,-16 A14,14 0 1,1 -38,-16 A14,14 0 1,1 -10,-16 M-44,14 C-30,40 30,44 46,16 M10,16 A14,14 0 1,1 38,16 A14,14 0 1,1 10,16",
  leo: "M-50,22 A16,16 0 1,1 -18,22 A16,16 0 1,1 -50,22 M-18,22 C-30,-30 0,-50 22,-40 C50,-26 20,10 26,32 C30,48 48,48 54,36",
  virgo: "M-48,-36 V40 M-48,-24 Q-38,-42 -26,-24 V40 M-26,-24 Q-14,-42 -2,-24 V40 M-2,-24 Q10,-42 22,-24 V24 Q22,46 46,38 M22,8 Q50,-8 44,18 Q38,44 10,50",
  libra: "M-48,42 H48 M-48,18 H-22 C-30,-10 -20,-40 0,-40 C20,-40 30,-10 22,18 H48",
  scorpio: "M-48,-36 V36 M-48,-24 Q-38,-42 -26,-24 V36 M-26,-24 Q-14,-42 -2,-24 V36 M-2,-24 Q10,-42 22,-24 V30 Q24,42 44,38 M34,28 L46,38 L34,48",
  sagittarius: "M-44,44 L44,-44 M10,-44 H44 V-10 M-26,-6 L6,26",
  capricorn: "M-48,-38 L-28,30 L-8,-38 Q2,-6 8,22 Q14,46 32,40 C50,34 50,10 34,8 C20,6 14,24 24,36",
  aquarius: "M-48,-6 L-32,-20 L-16,-6 L0,-20 L16,-6 L32,-20 L48,-6 M-48,24 L-32,10 L-16,24 L0,10 L16,24 L32,10 L48,24",
  pisces: "M-38,-46 Q-6,0 -38,46 M38,-46 Q6,0 38,46 M-26,0 H26",
};
const NPAR = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, S: 4, T: 2, A: 7, Z: 0 };
function xf(d, cx, cy, k) { // move + scale an absolute path
  const tok = d.match(/[A-Za-z]|-?\d*\.?\d+/g), o = []; let i = 0;
  while (i < tok.length) {
    const c = tok[i++]; o.push(c); const n = NPAR[c];
    while (n && i < tok.length && !/[A-Za-z]/.test(tok[i])) {
      const p = tok.slice(i, i + n).map(Number); i += n;
      const P = (x, y) => `${(cx + x * k).toFixed(1)},${(cy + y * k).toFixed(1)}`;
      if (c === "H") o.push((cx + p[0] * k).toFixed(1));
      else if (c === "V") o.push((cy + p[0] * k).toFixed(1));
      else if (c === "A") o.push(`${(p[0] * k).toFixed(1)},${(p[1] * k).toFixed(1)} ${p[2]} ${p[3]},${p[4]} ${P(p[5], p[6])}`);
      else { const q = []; for (let j = 0; j < n; j += 2) q.push(P(p[j], p[j + 1])); o.push(q.join(" ")); }
    }
  }
  return o.join(" ");
}
const zod = (S, name, cx, cy, size, t, col = C.blue, o = {}) => S.path(xf(ZOD[name], cx, cy, size / 50), { t, dur: o.dur ?? 0.7, color: col, w: o.w ?? 3, noEcho: o.noEcho, op: o.op });

// woman sitting on the edge of a bed, phone glowing in both hands (front view); sy = seat line
function sitter(S, cx, sy, k, t) {
  const X = (v) => (cx + v * k).toFixed(1), Y = (v) => (sy + v * k).toFixed(1), r = (38 * k).toFixed(1);
  const glow = S.uid("glow");
  S.push(`<ellipse id="${glow}" cx="${X(0)}" cy="${Y(-200)}" rx="${(120 * k).toFixed(0)}" ry="${(150 * k).toFixed(0)}" fill="${C.blue}" opacity="0"/>`);
  S.t(`tl.to("#${glow}",{opacity:0.16,duration:0.8},${T(t + 0.8)});`);
  S.path(`M${X(0)},${Y(-288)} a${r},${r} 0 1,1 0,${(76 * k).toFixed(1)} a${r},${r} 0 1,1 0,${(-76 * k).toFixed(1)}`, { t, dur: 0.8 });
  S.path(`M${X(-34)},${Y(-262)} Q${X(-60)},${Y(-200)} ${X(-48)},${Y(-136)} M${X(34)},${Y(-262)} Q${X(60)},${Y(-200)} ${X(48)},${Y(-136)} M${X(-36)},${Y(-272)} Q${X(0)},${Y(-304)} ${X(36)},${Y(-272)}`, { t: t + 0.2, dur: 0.8, color: C.lilac, w: 2.5 });
  S.path(smooth([[-24, -206], [-72, -186], [-76, -100], [-62, 0], [62, 0], [76, -100], [72, -186], [24, -206]].map(([x, y]) => [+X(x), +Y(y)]), false), { t: t + 0.2, dur: 1.1 });
  S.path(`M${X(-28)},${Y(-206)} Q${X(0)},${Y(-180)} ${X(28)},${Y(-206)} M${X(-18)},${Y(-190)} V${Y(-150)} M${X(18)},${Y(-190)} V${Y(-150)}`, { t: t + 0.6, dur: 0.5, w: 1.6, noEcho: true });
  S.path(`M${X(-56)},${Y(4)} Q${X(-64)},${Y(80)} ${X(-48)},${Y(150)} H${X(-12)} M${X(56)},${Y(4)} Q${X(64)},${Y(80)} ${X(48)},${Y(150)} H${X(12)}`, { t: t + 0.5, dur: 0.8 });
  S.path(`M${X(-66)},${Y(-170)} Q${X(-86)},${Y(-96)} ${X(-22)},${Y(-104)} M${X(66)},${Y(-170)} Q${X(86)},${Y(-96)} ${X(22)},${Y(-104)}`, { t: t + 0.6, dur: 0.7 });
  S.path(`M${X(-22)},${Y(-152)} H${X(22)} V${Y(-82)} H${X(-22)} Z`, { t: t + 0.8, dur: 0.5, color: C.blue, w: 2.5, fill: "rgba(121,182,232,0.35)" });
}
// notification card (HTML glass pop) that slides down at t
function notif(S, t, html, top = 380) {
  const id = S.uid("nt");
  S.html.push(`<div id="${id}" style="position:absolute;left:190px;top:${top}px;width:700px;padding:26px 34px;border-radius:30px;background:rgba(18,18,22,.62);border:1.5px solid rgba(242,239,232,.22);backdrop-filter:blur(22px);display:flex;align-items:center;gap:24px;font-family:Montserrat;font-size:36px;font-weight:600;color:#F2EFE8;opacity:0"><div style="width:70px;height:70px;border-radius:50%;border:4px solid ${C.gold};flex:none;box-shadow:0 0 18px ${C.coral}"></div><div>${html}</div></div>`);
  S.t(`tl.fromTo("#${id}",{opacity:0,y:-40},{opacity:1,y:0,duration:0.45,ease:"back.out(1.5)"},${T(t)});`);
  S.sfx("pop", t);
  return id;
}

export const VIDEOS = {
  // ------------------------------------------------------------ V21: he's not done with you (water signs)
  v21: {
    dir: "v21-water-signs", music: M + "I Was Only Temporary.mp3", musicStart: 0, trigger: "WATER", fx: true, rich: true, calm: true,
    bg: "radial-gradient(ellipse 85% 55% at 50% 30%, #1E3F6E 0%, #12284A 45%, #0A1426 100%)", glow: "rgba(121,182,232,0.42)",
    fix: { "cancer,": "Cancer,", "signs,": "signs", "2A.": "2 a.m.", "M.": "", "water": "WATER", "cards": "cards will" },
    scenes: [
      { id: "signs", lines: [0, 1], draw(S) {
        headline(S, "HE HASN'T MOVED ON", { t: 0.1 });
        S.stars(40, 211, [60, 420, 1020, 1000], 0);
        S.path(`M330,905 H1010 V955 H330 Z M330,905 Q340,870 380,868 H560`, { t: 0.1, dur: 0.9, color: C.dim, w: 2.5 }); // bed
        S.path(`M930,640 H1010 L990,580 H950 Z M970,640 V900`, { t: 0.2, dur: 0.7, color: C.gold, w: 2.5 }); // lamp
        const lg = S.uid("lg"); S.push(`<circle id="${lg}" cx="970" cy="610" r="90" fill="${C.gold}" opacity="0"/>`); S.t(`tl.to("#${lg}",{opacity:0.14,duration:0.6},0.6);`);
        sitter(S, 640, 905, 1, 0.2);
        [["cancer", "CANCER"], ["scorpio", "SCORPIO"], ["pisces", "PISCES"]].forEach(([z, n], i) => {
          const t = S.w(z);
          zod(S, z, 190, 540 + i * 150, 44, t);
          S.text(260, 556 + i * 150, n, { size: 30, color: C.blue, t: t + 0.1, anchor: "start" });
          S.sfx("bell" + (i + 1), t);
        });
        S.text(540, 440, "JUST PRETENDING", { font: "Montserrat", weight: 800, size: 40, color: C.gold, t: S.w("pretending") });
      } },
      { id: "mark", lines: [2], draw(S) {
        label(S, "WATER SIGNS", 0.15, C.blue);
        figure(S, { cx: 540, cy: 1000, scale: 0.62, t: 0.1, dur: 1 });
        const tM = S.w("mark"), m = S.uid("mk"), my = Math.min(1000, 1060 - 302 * 0.62) - 0.62 * 120;
        S.push(`<path id="${m}" d="M540,${my} m0,26 C500,${my - 10} 512,${my - 44} 540,${my - 18} C568,${my - 44} 580,${my - 10} 540,${my + 26} Z" fill="${C.blue}" stroke="${C.ink}" stroke-width="2" opacity="0"/>`);
        S.t(`tl.to("#${m}",{opacity:1,duration:0.3},${T(tM)});tl.to("#${m}",{opacity:0.55,duration:0.5,yoyo:true,repeat:5,ease:"sine.inOut"},${T(tM + 0.4)});`);
        S.sfx("hit", tM);
        const wv = group(S, () => waves(S, 960, S.w("wash") - 0.2, 2));
        S.t(`tl.fromTo("#${wv}",{y:60},{y:-260,duration:1.2,ease:"sine.inOut"},${T(S.w("wash") - 0.2)});tl.to("#${wv}",{opacity:0,duration:0.4},${T(S.w("wash") + 1)});`);
        S.text(540, 530, "CAN'T WASH OFF", { font: "Montserrat", weight: 800, size: 40, color: C.ink, t: S.w("wash") + 0.4 });
      } },
      { id: "stories", lines: [3], draw(S) {
        phone(S, 540, 760, 0.1, 620);
        [-1, 0, 1].forEach((d, i) => S.path(circle(540 + d * 100, 560, 38), { t: 0.4 + i * 0.1, dur: 0.5, color: i === 1 ? C.gold : C.dim, w: i === 1 ? 4 : 2, noEcho: true }));
        for (let i = 0; i < 4; i++) S.path(`M410,${680 + i * 50} H${670 - (i % 2) * 60}`, { t: 0.7 + i * 0.06, dur: 0.3, color: C.dim, w: 3, noEcho: true });
        notif(S, S.w("watches"), `<b>him</b> viewed your story`, 330);
        eye(S, 540, 960, 70, S.w("stories") , C.blue);
      } },
      { id: "photo", lines: [4], draw(S) {
        phone(S, 540, 780, 0.1, 560);
        S.path(`M430,600 H650 V820 H430 Z`, { t: 0.3, dur: 0.6, color: C.ink, w: 2.5 });
        S.path(`M440,810 L510,720 L560,780 L600,740 L640,810`, { t: 0.5, dur: 0.6, color: C.lilac, w: 2, noEcho: true });
        S.path(circle(600, 650, 18), { t: 0.6, dur: 0.4, color: C.gold, w: 2, noEcho: true });
        S.text(540, 880, "OLD PHOTO · 2019", { size: 22, color: C.dim, t: S.w("old") });
        const tL = S.w("likes"), hp = (cx, cy, s) => `M${cx},${cy + s * 0.9} C${cx - s * 1.4},${cy} ${cx - s * 0.9},${cy - s * 1.1} ${cx},${cy - s * 0.4} C${cx + s * 0.9},${cy - s * 1.1} ${cx + s * 1.4},${cy} ${cx},${cy + s * 0.9} Z`;
        S.path(hp(470, 960, 30), { t: tL, dur: 0.4, color: C.coral, w: 3, fill: C.coral });
        S.sfx("pop", tL);
        const t2 = S.w("2a");
        [["2", 320], ["0", 520], ["0", 640]].forEach(([ch, x], i) => seg7(S, ch, x, 360, 80, 140, t2 + i * 0.08, C.blue));
        [[460, 405], [460, 455]].forEach(([x, y]) => { const d = S.uid("dot"); S.push(`<circle id="${d}" cx="${x}" cy="${y}" r="7" fill="${C.blue}"/>`); S.fade(d, t2 + 0.1, 0.2); });
        S.text(800, 490, "AM", { font: "Montserrat", weight: 800, size: 54, color: C.blue, t: t2 + 0.3 });
        S.sfx("hit", t2);
      } },
      { id: "next", lines: [5, 6, 7], draw(S) {
        label(S, "WHAT NOBODY TELLS YOU", S.w("nobody"), C.lilac);
        S.path(`M540,1010 V580 M450,1010 H630`, { t: 0.2, dur: 0.8, color: C.ink, w: 4 });
        S.path(circle(540, 572, 12), { t: 0.5, dur: 0.3, color: C.gold, w: 3, noEcho: true });
        const beam = S.uid("beam"); S.push(`<g id="${beam}">`); S.path(`M300,580 H780`, { t: 0.4, dur: 0.6, color: C.gold, w: 4 }); S.push(`</g>`);
        const pan = (x, txt, col, t) => group(S, () => {
          S.path(`M${x},580 L${x - 70},760 M${x},580 L${x + 70},760 M${x - 90},760 Q${x},820 ${x + 90},760 Z`, { t, dur: 0.7, color: C.ink, w: 2.5 });
          S.text(x, 870, txt, { font: "Montserrat", weight: 800, size: 46, color: col, t: t + 0.3 });
        });
        const pl = pan(300, "HIM", C.dim, S.w("him")), pr = pan(780, "YOU", C.gold, S.w("more"));
        const tN = S.w("next");
        S.t(`tl.to("#${beam}",{rotation:10,svgOrigin:"540 580",duration:0.8,ease:"back.out(1.4)"},${T(tN)});tl.to("#${pl}",{y:-42,duration:0.8,ease:"back.out(1.4)"},${T(tN)});tl.to("#${pr}",{y:42,duration:0.8,ease:"back.out(1.4)"},${T(tN)});`);
        S.sfx("hit", tN);
      } },
      { id: "cta", lines: [8, 9], draw(S) { ctaScene(S, { cta: 0.25, lift: S.w("three"), big: `COMMENT ${G("WATER")}`, sub: "Your 3 cards are in my Stories" }); } },
    ],
  },

  // ------------------------------------------------------------ V22: the mistake your sign makes
  v22: {
    dir: "v22-sign-mistake", music: M + "Interistelar Theme Piano.mp3", musicStart: 0, trigger: "MISTAKE", fx: true, rich: true, calm: true,
    bg: "radial-gradient(ellipse 85% 55% at 50% 30%, #4A2F5E 0%, #2B1B3A 45%, #140C1E 100%)", glow: "rgba(244,184,96,0.38)",
    fix: { "Ares,": "Aries,", "Sag": "Sag,", "mistake,": "MISTAKE," },
    scenes: [
      { id: "hook", lines: [0], draw(S) {
        headline(S, "THE MISTAKE YOUR SIGN MAKES", { t: 0.1 });
        figure(S, { cx: 360, cy: 1000, scale: 0.56, t: 0.1, dur: 1, core: true });
        const man = group(S, () => figure(S, { cx: 720, cy: 1000, scale: 0.6, t: 0.3, dur: 1, color: C.ink }));
        const th = S.dotted(`M420,840 C500,780 600,780 660,840`, { t: 0.8, color: C.gold, gap: 12 });
        const tA = S.w("away");
        S.t(`tl.to("#${th}",{opacity:0,duration:0.25},${T(tA - 0.3)});tl.to("#${man}",{x:230,opacity:0.3,duration:1,ease:"power2.in"},${T(tA - 0.3)});`);
        S.path(`M520,760 L560,820 M560,760 L520,820`, { t: tA - 0.3, dur: 0.3, color: C.coral, w: 5, noEcho: true });
        S.sfx("hit", tA - 0.3);
      } },
      { id: "wheel", lines: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], draw(S) {
        const cx = 540, cy = 700, R = 300, names = Object.keys(ZOD);
        const MIS = ["TESTS HIM", "WAITS TOO LONG", "LEAVES FIRST", "GIVES IT ALL", "NEEDS PROOF", "FINDS THE FLAW", "SETTLES", "NEVER FORGIVES", "RUNS", "PICKS WORK", "GOES COLD", "LOVES A MAYBE"];
        S.path(circle(cx, cy, 190), { t: 0.1, dur: 1, color: C.lilac, w: 2, op: 0.7, noEcho: true });
        S.dotted(circle(cx, cy, R + 70), { t: 0.3, color: C.gold, gap: 14 });
        const wheel = S.uid("wheel"); S.push(`<g id="${wheel}">`);
        const lit = names.map((z, i) => {
          const a = (i * 30 - 90) * Math.PI / 180, x = +(cx + Math.cos(a) * R).toFixed(1), y = +(cy + Math.sin(a) * R).toFixed(1);
          zod(S, z, x, y, 36, 0.1 + i * 0.05, C.dim, { w: 2.5, noEcho: true, dur: 0.5 });
          return zod(S, z, x, y, 36, 0, C.gold, { w: 4, noEcho: true, dur: 0, op: 0 });
        });
        S.push(`</g>`);
        S.t(`tl.fromTo("#${wheel}",{rotation:0,svgOrigin:"${cx} ${cy}"},{rotation:40,svgOrigin:"${cx} ${cy}",duration:${T(S.dur)},ease:"none"},0);`);
        names.forEach((z, i) => {
          const t = S.line(i + 1) - 0.05, nx = i < 11 ? S.line(i + 2) - 0.15 : S.dur - 0.25;
          S.t(`tl.to("#${lit[i]}",{opacity:1,duration:0.15},${T(t)});tl.to("#${lit[i]}",{opacity:0.25,duration:0.2},${T(nx)});`);
          const n = S.text(cx, cy + 6, (z === "sagittarius" ? "SAG" : z.toUpperCase()), { font: "Montserrat", weight: 800, size: 64, color: C.gold, t });
          const m = S.text(cx, cy + 62, MIS[i], { size: 26, color: C.lilac, t: t + 0.15 });
          if (i < 11) { out(S, n, nx); out(S, m, nx); }
        });
      } },
      { id: "called", lines: [13], draw(S) {
        eye(S, 540, 720, 230, 0.1, C.ink);
        const tC = S.w("called"), brow = group(S, () => S.path(`M330,520 Q540,440 750,520`, { t: 0.3, dur: 0.6, color: C.gold, w: 5 }));
        S.t(`tl.to("#${brow}",{y:-50,duration:0.35,ease:"back.out(2)"},${T(tC)});`);
        S.sfx("hit", tC);
        S.text(540, 1000, "YOU ALREADY KNOW YOURS", { font: "Montserrat", weight: 800, size: 46, color: C.gold, t: S.w("already") });
      } },
      { id: "path", lines: [14], draw(S) {
        label(S, "STILL IN YOUR PATH?", 0.2, C.ink);
        S.dotted(`M380,1040 C300,900 700,880 620,760 C560,660 820,640 760,520`, { t: 0.2, color: C.gold, gap: 12, op: 0.9 });
        figure(S, { cx: 380, cy: 1000, scale: 0.3, t: 0.3, dur: 0.8, core: true });
        figure(S, { cx: 760, cy: 520, scale: 0.18, t: 0.6, dur: 0.8, color: C.dim, w: 2 });
        S.bigText(860, 760, "?", { size: 240, t: S.w("path") - 0.2, dur: 0.9, c1: C.gold, c2: C.lilac });
      } },
      { id: "cta", lines: [15], draw(S) { ctaScene(S, { cta: 0.25, lift: S.w("three"), big: `<span style="font-size:80px">COMMENT ${G("MISTAKE")}</span>`, sub: "Pull your 3 cards in my Stories" }); } },
    ],
  },

  // ------------------------------------------------------------ V23: was he The One?
  v23: {
    dir: "v23-was-he-the-one", music: M + "Aglow.mp3", musicStart: 0, trigger: "ONE", fx: true, rich: true, calm: true,
    bg: "radial-gradient(ellipse 85% 55% at 50% 30%, #5A3A2A 0%, #33211C 45%, #160E0D 100%)", glow: "rgba(244,184,96,0.36)",
    fix: { "1111,": "11:11,", "one,#1": "One,", "one?#2": "One?", "one,#3": "ONE," },
    scenes: [
      { id: "phone", lines: [0, 1], draw(S) {
        headline(S, "DON'T TEXT HIM TONIGHT", { t: 0.1 });
        S.path(`M120,980 H960`, { t: 0.1, dur: 0.8, color: C.gold, w: 3 });
        const tF = S.w("tonight");
        const up = group(S, () => {
          phone(S, 540, 700, 0, 500);
          S.path(`M450,560 H600 V610 H450 Z`, { t: 0.1, dur: 0.4, color: C.dim, w: 2, noEcho: true });
          S.path(`M500,640 H630 V690 H500 Z`, { t: 0.2, dur: 0.4, color: C.blue, w: 2, noEcho: true });
          [470, 500, 530].forEach((x, i) => { const d = S.uid("ty"); S.push(`<circle id="${d}" cx="${x}" cy="760" r="9" fill="${C.ink}"/>`); S.t(`tl.fromTo("#${d}",{opacity:0.2},{opacity:1,duration:0.25,yoyo:true,repeat:5,ease:"sine.inOut"},${T(i * 0.12)});`); });
        });
        S.t(`tl.to("#${up}",{scaleY:0,svgOrigin:"540 960",duration:0.3,ease:"power2.in"},${T(tF)});`);
        S.path(`M380,958 H700 Q712,958 712,968 V972 Q712,980 700,980 H380 Q368,980 368,972 V968 Q368,958 380,958 Z`, { t: tF + 0.3, dur: 0.3, color: C.ink, w: 3, fill: "#1a1210" });
        S.sfx("hit", tF + 0.3);
        S.text(540, 880, "NOT UNTIL YOU SEE THIS", { font: "Montserrat", weight: 800, size: 44, color: C.gold, t: S.w("see") });
      } },
      { id: "pieces", lines: [2, 3], draw(S) {
        ["taurus", "cancer", "scorpio"].forEach((z, i) => { const t = S.w(z); zod(S, z, 340 + i * 200, 470, 44, t, C.gold); S.sfx("bell" + (i + 1), t); });
        figure(S, { cx: 340, cy: 1000, scale: 0.5, t: 0.2, dur: 1, core: true });
        figure(S, { cx: 780, cy: 1000, scale: 0.52, t: 0.4, dur: 1, color: C.dim, w: 2 });
        const tP = S.w("pieces"), cy0 = Math.min(1000, 1060 - 302 * 0.5) - 0.5 * 120;
        for (let i = 0; i < 7; i++) {
          const sh = group(S, () => S.path(`M${340 - 10 + i * 3},${cy0 - 10} L${340 + 12},${cy0 - 4 + i * 2} L${340 - 4},${cy0 + 14} Z`, { t: tP - 0.1, dur: 0.2, color: C.gold, w: 2, fill: C.gold, noEcho: true }));
          S.t(`tl.to("#${sh}",{x:${400 + (i % 3) * 20},y:${-60 + i * 22},rotation:${90 + i * 40},transformOrigin:"50% 50%",duration:${T(1.2 + i * 0.1)},ease:"power2.inOut"},${T(tP + i * 0.08)});`);
        }
        S.text(540, 600, "PIECES OF YOU", { font: "Montserrat", weight: 800, size: 44, color: C.ink, t: tP + 0.3 });
      } },
      { id: "compare", lines: [4], draw(S) {
        figure(S, { cx: 540, cy: 1000, scale: 0.62, t: 0.1, dur: 1, color: C.gold, w: 2 });
        S.text(540, 480, "HIM", { font: "Montserrat", weight: 800, size: 52, color: C.gold, t: S.w("him") });
        const nm = group(S, () => figure(S, { cx: 300, cy: 1000, scale: 0.62, t: 0.3, dur: 1, color: C.ink }));
        S.t(`tl.to("#${nm}",{x:240,duration:1.2,ease:"sine.inOut"},${T(S.w("compare"))});`);
        S.text(300, 430, "EVERY MAN", { size: 30, color: C.dim, t: S.w("every") });
      } },
      { id: "clock", lines: [5, 6], draw(S) {
        const t1 = S.w("1111");
        [["1", 170], ["1", 330]].forEach(([ch, x], i) => seg7(S, ch, x, 520, 110, 220, t1 + i * 0.06, C.gold));
        [["1", 640], ["1", 800]].forEach(([ch, x], i) => seg7(S, ch, x, 520, 110, 220, t1 + 0.12 + i * 0.06, C.gold));
        [[555, 590], [555, 670]].forEach(([x, y]) => { const d = S.uid("dot"); S.push(`<circle id="${d}" cx="${x}" cy="${y}" r="11" fill="${C.gold}"/>`); S.fade(d, t1 + 0.1, 0.2); });
        S.sfx("hit", t1);
        S.dotted(`M120,800 H960`, { t: t1 + 0.3, color: C.lilac, gap: 12 });
        label(S, "NOT RANDOM", S.w("random"), C.ink, 920);
      } },
      { id: "question", lines: [7, 8], draw(S) {
        S.bigText(540, 860, "?", { size: 320, t: S.w("question") - 0.1, dur: 1, c1: C.gold, c2: C.lilac });
        S.text(540, 470, "THE ONE", { font: "Montserrat", weight: 800, size: 64, color: C.gold, t: S.w("one") });
        S.text(540, 1000, "OR THE LESSON BEFORE", { font: "Montserrat", weight: 800, size: 44, color: C.lilac, t: S.w("lesson") });
        S.sfx("hit", S.w("lesson"));
      } },
      { id: "answer", lines: [9], draw(S) {
        label(S, "THE ANSWER IS IN MY STORIES", 0.2, C.ink);
        S.path(circle(540, 690, 150), { t: 0.2, dur: 0.8, color: C.gold, w: 6 });
        S.path(circle(540, 690, 130), { t: 0.35, dur: 0.8, color: C.coral, w: 2, noEcho: true });
        S.path(`M540,600 a40,40 0 1,1 -0.1,0 M470,780 Q540,700 610,780`, { t: 0.5, dur: 0.8, color: C.ink, w: 3 });
        S.dotted(`M440,850 Q330,930 260,1030`, { t: S.w("stories"), color: C.gold, gap: 12, op: 0.9 });
        S.path(`M240,990 L258,1036 L304,1022`, { t: S.w("stories") + 0.3, dur: 0.3, color: C.gold, w: 4, noEcho: true });
      } },
      { id: "cta", lines: [10, 11], draw(S) {
        S.stars(36, 2323, [60, 520, 1020, 1060], 0);
        const { ids, xs } = threeCards(S, 0.2, { y: 740, w: 190, h: 300 });
        [["was", "WHAT HE WAS"], ["are", "WHERE YOU ARE"], ["coming", "WHO'S COMING"]].forEach(([w, txt], i) => {
          const t = S.w(w);
          S.t(`tl.to("#${ids[i]}",{y:-40,duration:0.45,ease:"back.out(1.5)"},${T(t)});tl.to("#${ids[i]} path",{attr:{stroke:"${C.gold}"},duration:0.3},${T(t)});`);
          S.text(xs[i], 960, txt, { size: 24, color: C.gold, t: t + 0.1 });
          S.sfx("bell" + (i + 1), t);
        });
        cta(S, 0.25, `COMMENT ${G("ONE")}`, "Pull your 3 cards in my Stories");
      } },
    ],
  },
};
