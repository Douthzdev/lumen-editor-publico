---
name: glass-clean-2-scenes-ghost-captions
description: "STANDARD for every avatar batch: headline in 3 alternating styles at the top + dimmed captions that light up per word + zooms + ONE stories card at 40-50%, no other pop-ups"
metadata:
  type: feedback
---

**This is the approved standard for avatar edits.**

## Current standard
- Config: `auraly-min/scripts/_TEMPLATE-standard.json`. Engine: `overlay.mjs`, `scenes.mjs` (card `story`), `music.mjs`, `songs.mjs`.
- Headline at the top for ~4 s (hook videos: the whole hook), one of 3 styles: `hand` handwriting + red underline, `outline` white/yellow with black outline, `box` white app box; `headstyle.mjs` picks and alternates. 2 lines as the rule, 3 at most, automatic size; never over the face.
- Captions `capGhost: true` under the chin. Slow zooms. ONE rounded stories card at 40-50 % of the video, clear of face, hands and caption line 2.
- Music: next song of the queue, loudest part 24 dB under the voice, final loudness -16 LUFS.
- No other pop-ups unless the person asks for them.

## Variation with illustrated pop-ups (only when asked)
- Files: `auraly-min/scripts/_TEMPLATE-standard.json` (config), `auraly-lineart/tools/overlay.mjs` (engine), `auraly-lineart/tools/scenes.mjs` (drawings).
- Base is [[overlay-popups-format]]: red alarming headline at the top, small chips pinned to the side for about 3 s with calm gaps, zooms, angel numbers every 10 s in the upper corner until the keyword (`numTop: 205`), keyword bar fixed until the end, stories card at the end.
- Captions `capGhost: true`: the line is already on screen dimmed and each word lights up when spoken. Lines never end on a loose connector.
- Illustrated moments, few and slow. Long video (130-150 s): one full-width panel of 6-8 s on the strongest image, a "3 seals" card (ticks like / save / send as they are spoken) and one small card (about 3 s). Short video (about 36 s): one 7 s panel. The rest is only the avatar and the captions.
- `split: true` = full-width panel on top while the avatar slides down (`splitY`), captions inside the panel. Other drawings are cards in the free side column, opposite the held prop. `crop` lifts a face when the prop takes the middle.
- A scene pop: `{type:"scene", name, at, end|dur, k:{anchor: phrase}, x:{texts}, split}`. `k` = the spoken phrases that move the drawing.
- Drawings are made for what the copy says. A new script needs new drawings; reuse only what the sentence really says.
- A different song in every video. `musicAt` (seconds) lets the hook's own sound play first.

## Rejected
- Drawings all the time: too fast, too much to follow.

**Why:** the audience is about 35-55 years old. It must be easy to follow. There is no performance data yet: do not claim this style performs better.
