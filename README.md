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

The editing scripts the skill mentions (`overlay.mjs`, `batch.mjs`, …) are not
included in this repository.

## Third-party skills (`deps/`)

Unmodified copies, except that local paths were replaced with placeholders:

- `hyperframes*`, `media-use`, `motion-graphics`, `embedded-captions`, `reverse-any-video`,
  `talking-head-recut` — from [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes),
  Apache-2.0 (see `LICENSE-hyperframes-Apache-2.0.txt`; `talking-head-recut/NOTICE.md` keeps its MIT notice).
- `earshot`, `real-sound` — from [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot), MIT (license in each folder).
