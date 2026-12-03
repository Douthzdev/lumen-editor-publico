---
name: hyperframes-setup-on-m-drive
description: Where video tooling lives - FFmpeg and HyperFrames caches are on <TOOLS>, not C:
metadata:
  type: project
---

Keep tools and caches on a data drive (`<TOOLS>`), not the system drive:
- FFmpeg 9.0.2 at `<TOOLS>\ffmpeg\bin` (on user PATH; prepend it in Bash sessions).
- `~/.cache/hyperframes` and `~/.hyperframes` are junctions to `<TOOLS>\hf-cache` / `hf-home` (Parakeet model ~640 MB lives there).
- Render frame cache: `HYPERFRAMES_EXTRACT_CACHE_DIR=<TOOLS>\hf-frames`; also set TMPDIR there for renders.
- earshot (audio "ears", skills `earshot` + `real-sound`, installed 2026-11-18): repo + venv at `<TOOLS>\earshot`, models (~1.1 GB) in its `.cache`. Kokoro TTS venv: `<TOOLS>\kokoro-venv`.
- Video projects go under `<WORK_DIR>\<project>`.

**How to apply:** Never install tools/models to C:. Related: [[video-cleanup-after-render]].

ffmpeg encodes use NVENC (RTX 4060, 2026-11-22): `-c:v h264_nvenc -preset p5 -rc vbr -cq 19 -b:v 0` for the silence-cut bodies (7x faster than libx264 crf16 fast, same SSIM, similar size); previews `h264_nvenc -b:v 1500k`. Machine is Windows — no VideoToolbox. HyperFrames' own render encode is separate (`--gpu` flag exists, untested; render time is mostly frame capture).
Render speed (2026-11-22): browser GPU is already auto-on in HyperFrames renders; '--gpu' only adds NVENC encoding (≈no time saved, ~2x bigger files) — don't use it. Speed comes from '--workers 5' ; batch.mjs uses it. User wants speed AND reasonable file sizes.

