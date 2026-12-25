---
name: overlay-popups-format
description: "Edit OPTION \"Glass Clean\" (user-approved 2026-11-24): footage untouched + dark-glass animated pop-ups, tools/overlay.mjs; template = auraly-min/scripts/_TEMPLATE-glass-clean.json"
metadata:
  type: project
---

**Style name: "Glass Clean"** (Vidro Clean). This is one of the saved edit OPTIONS: offer it by name for talking-head or multi-shot UGC when the footage should stay untouched. To reuse it, copy `auraly-min/scripts/_TEMPLATE-glass-clean.json` as the template, rewrite `head`, `accent` and `pops` from the new copy (each pop tied to a spoken phrase), then run overlay.mjs.

On 2026-11-23 the user asked for a multi-shot edit (multi-shot AI UGC, digestion/bloating quiz ad). The brief:
- Don't move the screen.
- Put animated things on top, "minimalista clean" but attention-grabbing.
- Music that fits.
- Captions in the white style from the caption lab.

It was built as `auraly-lineart/tools/overlay.mjs <video> <Name> <slug> <script.json> [--render]`. The config is `auraly-min/scripts/_TEMPLATE-glass-clean.json` and the output was `VIDEOS EDITADOS/Personagem.mp4`.

**Look:**
- Dark smoky glass cards (blur 22) with white line icons and one sage accent (#A8E6BE), plus coral (#FF9C86) for "problem".
- Pop-up types:
  - chip
  - card
  - question
  - day (a Morning/Lunch/Dinner line whose nodes light on the words; reused 3× as a motif)
  - list (items preview at 20% and light up on their word; optional strike-through)
  - stats (count-up and timer ring)
  - pattern (dots connect into a line)
  - circle (a hand-drawn ellipse on a body detail, here the sock marks)
  - cta (button, tapping hand, bouncing down arrow)
- The headline is readable from frame 0 and gone at ~4.4 s.
- Captions use caption-lab style 3 (Editorial serif).
- Music was FKJ – Ylang Ylang.
- The script prints CLASH (same zone busy) and GAP (more than 5 s with nothing new).

**Source pitfall (fixed in overlay.mjs, port it to minimal.mjs and batch.mjs):** this mp4's audio track had timestamp jumps. The decoded wav was 0.8 s longer than the stream, and the video had PTS gaps. Cutting with `[0:a]atrim` produced 0.4–0.7 s of silence (breaths came back), and clamping to the video length clipped the last words.
- Fix:
  - Cut the audio from a decoded 48 k wav input.
  - Use `fps=30:start_time=0` on the video.
  - Snap keep boundaries to the 1/30 s grid.
  - Also cut silences over 0.14 s at −40 dB.
  - Hold the last frame when the audio runs past the video.
- Verify with `silencedetect` on `assets/voice.wav` (it should find nothing over 0.25 s), plus [[ai-avatar-glitch-cleanup]] vwav/vdiff.
- The glitch in this video: the AI read the stage direction "Pause briefly, then continue." aloud, so it was dropped in edits.json.

**Hook+body batches (2026-11-24, Midnight R01–R04 × Ana/Davi/Bia/Dora):**
- `auraly-min/prep_hb.sh` joins the hook and the Fala into `src/r<n>_<key>.mp4`.
- `scripts/mk_hb.mjs` generates `hb_r1..4.json`. Set `"hook"` to the silent b-roll length; the cuts start after it.
- `build_hb.sh [--render] [filter]` builds all of them.
- New pop types:
  - `letters`: an initials grid that lights up as each letter is spoken.
  - `comment`: a typing comment bar. Its text defaults to the word spoken after `at`.
  - `stories`: a profile pic with the IG ring, a NEW badge, taps, and an arrow to the real profile pic. It holds until the end.
  - `list` with `check:true`: the seals list.
- New zone `bot` (y 1060). edits.json also takes `retext:[[t,"word"|""]]` for per-word caption fixes.

**Standalone short talking heads (2026-11-26 "GPT" batch):**
- 14 videos of 12–25 s each, 4 scripts, no b-roll hook.
- Tools: `scripts/mk_g.mjs` → `g_a..g_d.json`; build with `build_g.sh` (slug|Avatar|file list).
- Settings: `hook` 0, `headDur` ~3 s, 4–6 pops per video.
- File naming: "<Name> - GPT.mp4" and "<Name> - GPT - Fala.mp4" are NOT a hook+body pair. The user wants every file edited as its own video.
- When a file name is ambiguous, ask the user.
- Spoken numbers ("five five five") → use `retext` to show "555" on the first word and hide the other two.
- The pfp crop is now 700×700 at (190, 230).

**Non-English videos (2026-11-26, Spanish "Arcángel Miguel", config `scripts/miguel.json`):**
- All on-screen copy goes in the audio's language (headline, pops, list titles).
- `S.ui {ph, post, badge}` localizes the comment bar and the stories badge, e.g. "Añade un comentario…" / "Publicar" / "NUEVO".
- `S.pfpCrop` ("w:h:x:y" on 1080×1920) aims the profile-pic crop when the face isn't centred.
- When the face sits high, use `pos` tl/ml (not top/tr) and put stats on `ml`.
- The avatar wasn't in the roster, so the file was delivered as `？ (data).mp4`.

**Pick-a-card hook + colour tones (2026-11-27 test, verdict pending; config `scripts/mk_p.mjs` → `p1..p4_<avatar>.json`, `build_p.sh`, `prep_p.sh`):**
- The user asked for two changes:
  - **Tarot hooks** ("<Name> - Hook Tarot.mp4", 6 s, 720p/24 fps, silent, avatar holds two card backs then reveals one at ~5 s) get glowing **1** / **2** numbers on the cards plus "Pick a card." (white Inter 800, dark stroke), copied from their reference Reel. Then the body ("<Name> body.mp4") plays normally.
  - Glass Clean **with colours that match what the copy says/promises**.
- **Pick hook** (`S.pick {cards, corner?, head?, gap?, glow?}`, plus `hook: 6.0`):
  - `scripts/cardtrack.py <hook>` tracks the purple card backs (mask r>g+35, b>g+12) every 0.1 s → `cards_<avatar>.json`.
  - The numbers ride the tracked centres and burst away just before each card moves (>22 px). The headline sits ~200 px above the cards and replaces the normal headline. `corner: "222"` adds the reference's glowing corner number (use the CTA comment number).
- **Tones** (`"tones": true` turns on the auto-guess; `pop.tone` = gold | green | red | pink | none overrides it):
  - gold = abundance, blessings, luck, portals, angel numbers
  - green = money, wealth, good news
  - red = warnings, dates, scarcity, "don't skip/scroll"
  - pink = love
  - The glass gets a tinted gradient, border and glow; icons, `em` words, list titles and checks take the tone colour. Accent caption words are coloured by meaning (money → green, blessing → gold). `headTone` colours the headline underline.
- Pitfall: in a `while read` loop, ffmpeg eats stdin. Use `-nostdin` and `</dev/null`.
- Pitfall: tone regexes need word boundaries ("close" contains "lose").

**Hook attention package + 16:9 (2026-11-29 batch, verdict pending; `scripts/mk_n.mjs` → `n1..n3_<avatar>.json`, `prep_n.sh`, `build_n.sh`):**
- The user asked for the first 4–5 s to grab attention "pensado e calculado, não poluído", and for a hook→body transition.
- `"attn": true` adds:
  - kit `hit.wav` (sub boom, started with `data-media-start` so it lands at 0.06 s) + `sting.wav` (chime) under the headline. The headline is fully visible at frame 0 with a back.out punch and a tone glow on the serif line, coloured by `headTone`.
  - a slow push-in on the footage (1 → 1.06) until the transition, with `riser.wav` peaking on it and the music ducked about 9 dB in the 0.45 s before.
  - at the transition: `whoosh.wav` (reads as a punchy impact), a white/tone radial flash, and a punch-out (1.12 → 1, with blur) when there is a b-roll hook. Without a hook, the transition is the headline exit and only the zoom eases back.
- Hooks now **have speech and a visual action** (garlic dropped in the toilet, cinnamon under the doormat). `hook` = the ffmpeg scene-change time from the b-roll to the talking face. It is kept whole (the action pauses stay), and the cuts start after it. The headline sits on the chest (`headTop` 640), because the face is high in those shots.
- `"wide": true` gives a 16:9 source (1280×720) a 1920×1080 render. Overlays are laid out on a 1536×864 board scaled ×1.25 (`#ov`). Captions are 80/118 px at top 880. The headline is 70/88 px at the top. tl and tr are separate zones. The stories arrow points up-left, since the profile pic sits above a feed post.
- Naming: "in seven minutes" is not a date. "December 2nd" and "tomorrow at 11 a.m." are, so those get (data).

**Minimal 3-copy batch (2026-12-01, verdict pending; `scripts/mk_q.mjs` → `q1..q3_<avatar>.json`, `prep_q.sh`, `build_q.sh`):**
- Inputs were "<nn> <Avatar> - FIRST FRAME DE FALA.mp4", "(1)", "(2)" plus one silent "HOOK MUDO.mp4" (720p/24 fps, NO audio track: prep adds anullsrc). Transcribe first to learn which file holds which copy, then match the hook by its b-roll.
- Naming follows file order: no suffix = 1, (1) = 2, (2) = 3. Date suffix: see [[data-suffix-naming]] (new rule after this batch).
- New pop options in overlay.mjs: `early: true` (pop may start under the headline, e.g. the letters grid from frame 0), `tile` (letter tile px; 84 fits 16 letters in 2 rows on `bot` above the captions), `step` (light tiles in sequence when the letters are not spoken; avoids matching the word "a").
- On a non-wide video tl/tr/top share one zone: alternate with `ml` to avoid CLASH. Dark candle-lit talking heads need `pfpCrop` "760:760:160:300" + `pfpAt` 0.1.

**Verdict (2026-11-24): the user LOVED it** ("PERFEITO! DIVINO… cortes, popups, incrível qualidade"). This is now a proven format for multi-shot UGC ads: reuse overlay.mjs as is. Related: [[minimal-headline-format]], [[no-breaths-hard-cuts]], [[instagram-reels-ui-layout]].

## 2026-12-02 batch (demonstrate-reset, user praised the 12-01 style: "qualidade absurda")
- Same minimal Glass Clean (still called Glass Clean). Configs `auraly-min/scripts/mk_u.mjs`, `prep_u.sh` (no-hook transcribe), `build_u.sh`.
- **Mid-video stories CTA** (user request, avatar says nothing): `{type:"stories", at:<phrase ~20–30 s>, dur:5, title:"Check my *stories*"}` — the final stories pop stays as usual. Anchor phrase must differ from an earlier pop's `at` (same phrase -> skipped).
- **Bugged spoken CTA** ("3 prompts" instead of "3 cards"): don't regenerate; retext the caption words + final stories sub ("your *3 cards* are waiting").
- **Text burned into the source** (e.g. "COMMENT 222" from the generator): retext "" those words so captions don't stack on it.
- Re-render of a slug delivers "<Name> 2.mp4" beside the old one (no overwrite): replace the old by hand.

- 2026-12-09: user asked for "fixed but alternating" angel numbers (111, 222, 888, 11:11…). Use S.numer, generated every ~7 raw s by mk_d9.mjs `nums()`; `numTop` sets the height. When a prop sits low or on the left, keep them on the right side. End them where the final Stories pop starts (empty entry), or they sit on the CTA.

- 2026-12-09 (magnetic seals batch): the card hook now has GOLD card backs (cardtrack.py only reads purple). Positions were measured by hand → `scripts/cards_<avatar>.json` as `[{t:0,L,R},{t:move,L:null,R:null}]`. `prep_e1.sh` holds the first frame 1.5 s (tpad + adelay) so "Pick one." and the LED 1/2 can be read before the cards move. Hide the spoken "Pick a card" caption (retext ""), or it sits on card 2.

- **Pop position (user, 2026-12-10):** pops sat too close to the top edge, where Instagram covers them on the phone. Use **lower and centred** from now on: config `popTop: 300, popSide: 110, popCenter: true` in overlay.mjs (defaults unchanged for old configs). Tested on the 2026-12-10 batch 2 (13 videos). The user's verdict is pending.
- **Headline test (2026-12-10):** "It works so fast, / *it's scary…*", a popular line in the niche that we had never used. It went on the four EN zodiac "33 minutes three seals" videos and, in Spanish ("Funciona tan rápido / *que da miedo…*"), on Carla's lemon hook. Result pending.
- **Clean CTA (user, 2026-12-11):** the stories pop felt "arrastado" (dragged). With config `ctaClean: true` (opt-in in overlay.mjs) it becomes a compact pill: it is as wide as its text and centred (fit-content), with a 128 px profile pic, a 46/30 px title/sub and no shine sweep or breathing scale. The hand taps every 3 s instead of 1.5 s, and the arrow bob is slower (0.8 s). Use it with `pos:"top", noArrow:true` when the avatar holds a prop low (a candle bowl). All 2026-12-11 batches used it (`mk_e3.mjs`, `mk_e4.mjs`). The user's verdict is pending.
- **The headline "It works so fast, it's scary…" is now the default test headline** (2026-12-11, user asked for it on all 10 videos of the batch; ES "Funciona tan rápido / *que da miedo…*").
- **Wrong 10 s clips (2026-12-11):** generator clips named `media-generation-<avatar>-<label>-take-0-<uuid>` came with the batch. They are Google Flow downloads, and the label comes from the prompt. "closed" clips were the END (CTA) of another script, not hooks. Transcribe every short clip before joining it as a hook. If its words do not open the body's script, ask the user before joining. In that batch they were joined anyway and had to be rolled back.

- **Render one at a time.** `overlay.mjs --render` takes a lock (`<TOOLS>/hf-render.lock`, stale after 45 min), so parallel queues wait for each other. Build and QA steps may run in parallel.
- **Keyword fixed to the end.** When the avatar says the keyword, a comment bar types it and stays until the end: `{type:"comment", at, text, hold:true, top, left, w}` on the pops side. Numbers stop at the keyword.

## Avatar standard (replaces "lower and centred" pops)
- **Headline ALWAYS AT THE TOP**, alarming, `headTone: "red"` (`headTop` 130-210). It may overlap the forehead.
- **Pop-ups ON THE SIDE, NEVER CENTRED:** `pos tl/tr`, `popSide: 28`, `slideIn: true`, on the side away from the prop, at chest level (`popTop` about 1000).
- **Safe zone = only the top and bottom extremes**, where Instagram hides things. The sides are free, as long as the person is not covered.
- **Zoom in/out:** `S.zooms [{at, scale, dur, slow}]`: a punch-in on strong beats (1.1-1.16) and slow pushes (1.08).
- **Angel numbers** held about 10 s each, on the free side.
- Plus dimmed captions and a few slow illustrated pop-ups: [[glass-clean-2-scenes-ghost-captions]].
