# Midnight Studio — Claude skill (public copy)

A Claude Code skill describing a workflow for editing short vertical Reels
(AI-avatar talking heads and faceless line-art explainers) with
[HyperFrames](https://github.com/heygen-com/hyperframes): hard cuts, captions,
glass pop-ups, music mix, naming and delivery.

## Install

Copy `midnight-studio/` and everything in `deps/` into `~/.claude/skills/`. The skill uses the ones listed in
`midnight-studio/required-skills.md`.

## Placeholders

Machine-specific paths were replaced:

| Placeholder | Meaning |
|---|---|
| `<STUDIO>` | your studio project folder (tools, configs) |
| `<WORK_DIR>` | folder with the input and edited videos |
| `<TOOLS>` | where FFmpeg, caches and venvs live |
| `<CLAUDE_HOME>` | your Claude data folder |
| `<MUSIC_DIR>` | your music library |

Replace them in every file before the first run (search and replace across
`midnight-studio/`, `studio/` and `tools/`).

## Editing scripts (`studio/`, `tools/`)

`studio/` mirrors the layout of the studio folder: copy it to `<STUDIO>`.

| Path | What it does |
|---|---|
| `studio/auraly-lineart/tools/overlay.mjs` | **Glass Clean**, the main format: footage untouched, dark-glass pop-ups, captions (dimmed, lighting up per word), headline, music |
| `studio/auraly-lineart/tools/scenes.mjs` | illustrated pop-ups used by `overlay.mjs` (`type: "scene"`) |
| `studio/auraly-lineart/tools/vad.py` | hard cuts: removes pauses, breaths and gasps |
| `studio/auraly-lineart/tools/verify/` | checks: repeated lines (`reps.py`), voice diff |
| `studio/auraly-lineart/tools/*.mjs` | the other formats in the skill's table (arc, minimal, viral, clean, split, thread, ritual, line-art `build.mjs`) |
| `studio/auraly-min/prep_template.sh` | join hook + body, isolate the voice, transcribe |
| `studio/auraly-min/build.sh`, `render.sh` | build / render a batch from a list file (`slug|Name` per line) |
| `studio/auraly-min/qa.sh` | pauses left, re-ASR word check, LUFS |
| `studio/auraly-min/poptimes.mjs` | times of every pop, for `hyperframes snapshot` |
| `studio/auraly-min/scripts/_TEMPLATE-glass-clean.json` | config template: basic Glass Clean, all pop types |
| `studio/auraly-min/scripts/_TEMPLATE-standard.json` | **config template of the current standard** (replace every `at` with a phrase really spoken) |
| `tools/isolate_voice.sh` | Demucs vocals stem (drops music baked into the source) |
| `tools/wsp.py`, `wsp_batch.py` | Whisper second opinion on the transcript |

Requirements: Node 20+, `npx hyperframes@0.9.67`, FFmpeg in `<TOOLS>/ffmpeg/bin`, Python venvs in `<TOOLS>`
(`demucs-venv` with demucs + openai-whisper, `kokoro-venv` for vad.py and line-art TTS).

Not included: music (use your own library in `<MUSIC_DIR>`) and sound effects. `overlay.mjs` reads
`<STUDIO>/auraly-lineart/sfx/kit/{pop,tick,whoosh,hit,riser,sting,bell1,bell2,bell3}.wav`: make them with the
bundled earshot skill (`earshot kit`) or use your own.

## Quick start (Glass Clean)

1. Copy `prep_template.sh` to `prep_<batch>.sh`, fill `LIST` (`slug|hook file|body file`), run it.
2. Read each transcript; put AI glitches in `src/t_<slug>/edits.json`, write `scripts/<slug>.json` from `_TEMPLATE-standard.json`.
3. `bash build.sh list.txt` twice; fix every `skipped`, `CLASH` and `GAP`.
4. Snapshot the pop times and look at the contact sheet.
5. `bash render.sh list.txt`, then `bash qa.sh <slug> "<Name>"`.

The skill (`midnight-studio/SKILL.md`) explains each step and the look rules.

## Third-party skills (`deps/`)

Unmodified copies, except that local paths were replaced with placeholders:

- `hyperframes*`, `media-use`, `motion-graphics`, `embedded-captions`, `reverse-any-video`,
  `talking-head-recut` — from [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes),
  Apache-2.0 (see `LICENSE-hyperframes-Apache-2.0.txt`; `talking-head-recut/NOTICE.md` keeps its MIT notice).
- `earshot`, `real-sound` — from [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot), MIT (license in each folder).
