---
name: midnight-studio
description: The Midnight / Auraly creative process for Instagram & Facebook Reels (tarot / spiritual funnel) — editing AI-avatar talking-head videos (hook + body), faceless neon line-art explainers, captions, pop-ups, music, hard cuts, glitch cleanup, naming and delivery. Use for ANY video edit, Reel, avatar batch, hook prompt or new format request from this user, even when they only say "edita esses vídeos", "faça no estilo X" or drop files in VIDEOS PARA EDITAR.
---

# Midnight Studio — how we make the videos

Everything lives in `<STUDIO>` (your local studio folder; the editing scripts are in this repo's `studio/` — never commit secrets, keys or media).
Inputs arrive in `<WORK_DIR>\VIDEOS PARA EDITAR`. Answer in the user's language; on-screen copy is in the audio's language (headline, pops, captions, CTA).

Detailed notes per topic are in `references/` (synced from Claude's memory). Read the one for the format you use.

**Skills to load first:** `required-skills.md` — always `hyperframes`, `hyperframes-core`, `hyperframes-cli`, `earshot` (+ `hyperframes-animation` for motion changes). The setup installs them all.

**First run:** if this file still shows path placeholders in capitals between angle brackets, nothing is installed yet: follow `SETUP.md` of the repository (https://github.com/Douthzdev/lumen-editor-publico). If the person is new or asks how to start, present `references/primeiros-passos.md`. If `references/meu-padrao.md` exists, read it: it has this person's own rules (names, language, keyword, delivery) and wins over this file.

## 0. Ground rules (always)
- **Keep everything in the studio folder.** Tools, caches, temp → `<TOOLS>` / `<CLAUDE_HOME>\temp`. FFmpeg `<TOOLS>\ffmpeg\bin` (prepend to PATH). Set `HYPERFRAMES_EXTRACT_CACHE_DIR=TMPDIR=TEMP=TMP=<TOOLS>/hf-frames` for renders. → `references/hyperframes-setup-on-m-drive.md`
- **Only edit**, never rewrite the script or regenerate voice. Copy risks (fear, urgency, money promises, engagement bait, expiring dates) → keep the words verbatim, flag them briefly in the final message.
- **Hard cuts, zero breaths/pauses** in talking heads (`tools/vad.py` + silencedetect 0.14 s @ −40 dB). → `references/no-breaths-hard-cuts.md`
- **Remove AI glitches**: repeated sentences, garbled restarts, stage directions read aloud → `src/t_<slug>/edits.json` `{"drop":[[a,b]],"add":[…],"retext":[[t,"word"|""]]}`. Run `tools/verify/reps.py`. → `references/ai-avatar-glitch-cleanup.md`
- **Headline** readable from frame 0, one strong persuasive line (+ key phrase in the colour of the style, see section 2), gone by ~4–5 s (or when the hook ends). On avatar edits it is alarming, red and ALWAYS at the top.
- **Finish in one go**: build → snapshot check → render → verify audio → deliver → clean intermediates. Don't stop for approval mid-way.
- Use the HyperFrames / earshot skills automatically.

## 1. Pick the format (edit OPTIONS — offer by name)
| Format | Tool (`auraly-lineart/tools/`) | When | Note |
|---|---|---|---|
| **STANDARD: headline (3 styles) + dimmed captions + one stories card** ⭐ | `overlay.mjs` + `scenes.mjs` | EVERY avatar batch, without asking, unless the user names another format | `references/glass-clean-2-scenes-ghost-captions.md` |
| Glass Clean (base of the standard) | `overlay.mjs` | pop types, colour tones, 16:9, "pick a card" | `references/overlay-popups-format.md` |
| Avatar batch (viral + split + glow captions) | `batch.mjs` | 4 scripts × 4 avatars | `references/avatar-batch-editor.md` |
| Minimal headline | `minimal.mjs` | panels w/ drawn icons + face card | `references/minimal-headline-format.md` |
| Story-arc diagram | `arc.mjs` | neon chart + face card | `references/story-arc-diagram-format.md` |
| Viral motion | `viral.mjs` / `viral2.mjs` | glass pop-ups, glowing numbers, split | `references/viral-motion-format.md` |
| Clean kinetic (Apple serif) | `clean.mjs` | word-by-word serif captions | `references/clean-kinetic-format.md` |
| Split-panel talking head | `split.mjs` / `edit.mjs` | top animated panel, face pushed down | `references/split-panel-talking-head-format.md` |
| Line-art neon (faceless) | `build.mjs` + `videos*.mjs` | scripts → Kokoro TTS → drawn scenes | `references/lineart-motion-pipeline.md` |
| Thread particles (faceless) | `thread.mjs` | continuous descent, karaoke captions | `references/thread-particle-format.md` |
| Moon ritual line-art | `ritual.mjs` | dotted glow, pill captions | `references/moon-ritual-lineart-format.md` |
| Kinetic type + icon map | (not built) | word-sized type, step icon-map | `references/kinetic-iconmap-format.md` |

## 2. Standard avatar batch (current workflow)
**Start from `auraly-min/scripts/_TEMPLATE-standard.json`** (with `prep_template.sh`, `build.sh`, `render.sh`, `qa.sh`). What the viewer sees:
- **Headline** at the TOP for ~4 s, or for the whole hook, in one of 3 styles: `hand` handwriting + red underline, `outline` white/yellow with black outline, `box` white app box (`headStyle` in the config; the lines between `*` are the key phrase). Alternate the three in a batch: `headStyles()` in `auraly-lineart/tools/headstyle.mjs` picks by the mood of the copy (hand = hope, longing; outline = joy, money, urgency; box = secret, calm direct message). 2 lines as the rule, 3 at most; the size is automatic; it never covers the face. `bold` (white + red label) is still available.
- **Captions** `capGhost: true`, under the chin: the line is on screen dimmed and each word lights up when spoken.
- Slow zooms, and ONE rounded "tap my photo" stories card (`scene` / `story`) at 40-50 % of the video. No other pop-ups unless the person asks.
- **Music**: a different song per video. `node auraly-lineart/tools/songs.mjs <batch> <slug>:<name>:<mood> ...` gives each video the next song of the music folder and starts over at the end. Level, start and loop are automatic (`music.mjs`): the loudest part sits 24 dB under the voice. Leave `musicDb` and `musicStart` out.

`GAP` warnings are normal in this style. The steps:
1. **Join hook + Fala** → copy `auraly-min/prep_template.sh` to `prep_<batch>.sh`, fill `LIST`, run it: makes `src/<slug>.mp4` (30 fps, 1080×1920, 48 k) + 16 k wav + Parakeet transcript (`npx hyperframes@0.9.67 transcribe`, run FROM `auraly-min/src`).
2. **Read every transcript** (dump with timestamps). Find glitches → edits.json per slug. ASR caption errors → config `fix` (word map) or `retext` (by time).
3. **Config per script** (`auraly-min/scripts/mk_hb.mjs` → `hb_r<n>.json`, template `_TEMPLATE-glass-clean.json`): `hook` (silent b-roll length), `headDur`, `head`, `music`, `fix`, `accent` words, `pops` each tied to a spoken phrase (`at`, `end`/`dur`, `pos` tl|tr|top|ml|bot|cta).
   Pop types: chip, card, question, day, list (`strike`, `check`), stats (count-up, ring), pattern, circle, cta, **letters** (initials grid), **comment** (types the word spoken after `at`), **stories** (profile pic + IG ring + arrow to the real profile pic, holds to the end).
   **Colour tones** (`"tones": true`, per-pop `tone`: gold = abundance/blessings, green = money/good news, red = warnings/dates/scarcity, pink = love, none) tint the glass + accent caption words by meaning.
   **Hook attention package** (`"attn": true`): sub hit + chime + glowing headline at 0, slow push-in, riser into the hook→body cut, flash + punch-out + impact on it, music ducked before it. With a b-roll hook that has speech/action, set `hook` = the scene-change time (kept whole). **16:9 sources**: `"wide": true` (1920×1080 render, overlays ×1.25). Example batch: `scripts/mk_n.mjs`, `prep_n.sh`, `build_n.sh`.
   **Tarot "pick a card" hook** (`pick: {cards, corner}` + `hook: 6`): glowing 1/2 tracked on the held cards (`auraly-min/scripts/cardtrack.py`) + "Pick a card." → body. Example batch: `scripts/mk_p.mjs`, `prep_p.sh`, `build_p.sh`.
4. **Build all** `bash auraly-min/build.sh list.txt` (twice; `list.txt` has `slug|Name` per line) → fix every `skipped:` (phrase not said by that avatar — use words all avatars say), `CLASH` (same zone busy → change `pos`), real `GAP` > 5 s (add a pop; gaps inside a stats/stories pop are fine).
5. **Snapshot** `node auraly-min/poptimes.mjs <slug>` → `source auraly-min/env.sh` (always before a manual `npx hyperframes` command, or it does not find FFmpeg) → `npx hyperframes@0.9.67 snapshot --at <times> --no-end -o snaps` → look at contact-sheet.jpg.
6. **Render** `bash auraly-min/render.sh list.txt` (background; ~4–5 min each; `--workers 5`). Transient `ERR_NO_BUFFER_SPACE` → just re-run that slug.
7. **Verify**: `bash auraly-min/qa.sh <slug> "<Name>"` (pauses, words, loudness). By hand: `silencedetect=n=-40dB:d=0.25` on `<slug>/assets/voice.wav` → only the silent hook may show up.
8. **Deliver** (see §4) + SendUserFile (files > 30 MB only show in the desktop app — say so).

## 3. Look & sound rules
- Glass: `rgba(18,18,22,.46)` + blur 22, white line icons, sage accent `#A8E6BE`, coral `#FF9C86` for problems. Minimal, never cluttered.
- Captions: dimmed line that lights up per word (`capGhost`), white Inter 600 + accent words in Instrument Serif italic; size and position per avatar in the config (`capSize`, `capTop`). No boxes behind captions.
- Instagram UI: profile pic ≈ (180, 1550) in 1080×1920; right rail x > 880, y 880–1620; bottom ~20 % is dead. "Tap my profile picture" arrows point DOWN-LEFT. → `references/instagram-reels-ui-layout.md`
- Music: queue (`songs.mjs`) + automatic level (`music.mjs`), see section 2; soft pop/tick SFX only. Final loudness -16 LUFS. The older editors (batch, minimal, arc, thread, ritual, viral, clean, split, kinetic, build) still mix by the average: use `musicBed` from `music.mjs` before using one.
- Source A/V pitfall: AI mp4s have audio timestamp jumps → cut audio from a decoded 48 k wav, `fps=30:start_time=0`, snap cuts to the 1/30 s grid, tpad last frame.

## 4. Naming & delivery
- Avatar edits → `<WORK_DIR>\VIDEOS EDITADOS\<Avatar>.mp4`, `<Avatar> 2.mp4`… (number = script order R01, R02…). Unknown avatar → `？.mp4`.
- **If the copy names an exact date**, add it to the name: `Ana 2 (data 23-11).mp4`; several days → `(data 17 a 19-12)`. No suffix for vague windows ("tonight", "this week").
- Faceless line-art only → `<WORK_DIR>\Midnight Videos\MD <n>.mp4` via `tools/deliver.mjs` (ledger `md-ledger.json`).
- After delivery delete heavy intermediates, keep the light project. → `references/video-cleanup-after-render.md`, `references/midnight-folder-and-md-naming.md`

## 5. Other recurring jobs
- Hook recreation prompts from a reference Reel (A first frame / B Flow animation / C talking frame per avatar) → `references/hook-recreation-workflow.md`.
- Feedback prompts for the video generator (MUSE): structured list of what went wrong (glitches, repeats, stage directions read aloud, pauses) + generic quality rules.

## 6. Keeping this skill current
After any new format, user feedback, or tool change: update the memory note, then copy it into `references/`. Edit this SKILL.md directly when the workflow itself changes.
