---
name: hook-recreation-workflow
description: How to deliver reference-video hook recreations for Google Flow (OmniFlash 1.1) per avatar — format the user approved
metadata:
  node_type: memory
  type: feedback
  originSessionId: 9bcfd8e5-5fb9-4c03-b545-1b21e99691ba
  modified: 2026-11-04T19:13:39.100Z
---

When the user sends a reference Reel + avatars: extract frames with FFmpeg (<TOOLS>\ffmpeg), find the hook→talking cut with scene detection, then deliver per avatar: (A) hook first-frame image prompt, (B) Flow/OmniFlash 1.1 hook animation prompt, (C) first frame when the avatar starts talking. Prompts in English, explanation in Portuguese, no on-screen text, adapt the setting to each avatar's context. User approved this format on 2026-11-04 ("ficou tudo perfeitamente bem").

**Why:** user confirmed the format; also said hard cuts are fine.
**How to apply:** mirror the reference's editing — if the reference hook uses hard cuts, write the animation as separate shots/clips with hard cuts instead of forcing one continuous take. Only use a continuous shot when the reference does. Use avatar names from [[avatar-roster]].

**Full generation in Flow (2026-12-06, "garrafa na luminária" hook, Flow PRO plan):** 1) Nano Banana Pro (0 credits) start frame = avatar photo + reference frame; 2) talking first frame = start frame + reference talking pose (this is also the deliverable "first frame"); 3) video = Omni 1.2 Flash, Frames mode, start + end frame, 10 s max when an end frame is set (30 credits), prompt with second-by-second beats incl. "quick hard cut to close-up" — it reproduced the reference cuts and the exact spoken line. Download 1080p (upscale ~1 min each). Delivered flat in `<WORK_DIR>\<batch>\` as `<Avatar> hook.mp4` + `<Avatar> first frame.png`.

**Object orientation lesson (garrafa na luminária, 2026-12-06):** never write "upside down" in a prompt — the model flips the object. Spell orientation out: "upright, cap pointing up, cap-first into the black socket, flat bottom faces down, never flipped". Check end frames for it BEFORE spending video credits. Non-English avatars (Ainara = Spanish) get the line translated in the video prompt ("says in natural native Spanish: …"). Retry worked first try: 10/10 takes cap-up, exact line.
