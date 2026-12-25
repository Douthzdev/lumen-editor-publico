# Lumen Editor: edição de vídeos com o Claude

Você coloca vídeos brutos numa pasta, pede "edita os vídeos que coloquei na pasta" e recebe Reels verticais prontos: cortes, headline, legenda, música e conferência.

A Claude Code skill describing a workflow for editing short vertical Reels
(AI-avatar talking heads and faceless line-art explainers) with
[HyperFrames](https://github.com/heygen-com/hyperframes): hard cuts, captions,
glass pop-ups, music mix, naming and delivery.

## Instalar / Install

Abra o Claude Code e cole:

> Instala essa skill e me ensina a usar: https://github.com/Douthzdev/lumen-editor-publico

O Claude mostra o que precisa, cria as pastas, instala as ferramentas e explica como começar.

**Claude: when someone asks you to install, set up or use this repository, clone it, read [SETUP.md](SETUP.md) and follow it from step 1. Do not only copy the skill folder.**

By hand (Windows): `node setup.mjs "D:/MidnightStudio" --install`, then read
[primeiros-passos.md](midnight-studio/references/primeiros-passos.md).

## Placeholders

`setup.mjs` replaces these in the installed copies:

| Placeholder | Meaning |
|---|---|
| `<WORK_DIR>` | the folder you chose, with the input and edited videos |
| `<STUDIO>` | `estudio/`: scripts and projects |
| `<TOOLS>`, `<CLAUDE_HOME>` | `ferramentas/`: FFmpeg, Python environments, caches |
| `<MUSIC_DIR>` | `MUSICAS/`: your own music |

## Editing scripts (`studio/`, `tools/`)

`studio/` mirrors the layout of the studio folder; the setup copies it there.

| Path | What it does |
|---|---|
| `studio/auraly-lineart/tools/overlay.mjs` | **Glass Clean**, the main format: footage untouched, dark-glass pop-ups, captions (dimmed, lighting up per word), headline, music |
| `studio/auraly-lineart/tools/scenes.mjs` | illustrated pop-ups used by `overlay.mjs` (`type: "scene"`) |
| `studio/auraly-lineart/tools/headstyle.mjs` | picks one of the 3 headline styles per video and alternates them |
| `studio/auraly-lineart/tools/music.mjs`, `songs.mjs` | music: level under the voice, start and loop; queue that gives each video the next song |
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

Requirements: Windows, Node 20+, Git, Python 3.10+. The setup adds FFmpeg and, with `--voice`, Demucs. Optional and not
installed by the setup: `openai-whisper` (for `wsp*.py`) and `kokoro-onnx` (voices of the line-art format).

Not included: music. The sound effects in `studio/auraly-lineart/sfx/kit` come from the
[earshot](https://github.com/Leonxlnx/earshot) sound bank (MIT, license in the folder).

## Quick start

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
