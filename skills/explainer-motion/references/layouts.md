# Speaker layouts (compose.py)

Every layout is a rect on the 1080×1920 frame that the speaker fills, cropped around `focus` (the eyes) so the eyes sit on the eye line, 38% down the rect. Anything the speaker doesn't cover shows `bg`, plus any `"z": "under"` layers.

| name | rect [x, y, w, h] | zoom | use |
|---|---|---|---|
| `full` | 0, 0, 1080, 1920 | 1.0 | hook frame 0, personal lines, the ending |
| `punch` | 0, 0, 1080, 1920 | 1.15–1.25 | emphasis, asides, a pattern break inside a long full-frame stretch |
| `split` | 0, 880, 1080, 1040 | 1.25 | the default for explaining: graphics in 0–880 above |
| `stack` | 0, 0, 1080, 1000 | 1.15 | speaker on top, graphics below (tried 2026-11-30, then dropped for `cardpop`): speaker on top, graphics below, so captions can go in the lower third under the face. Add `"rule": [6, "#4A86F0"]` for a line under the speaker. Clips drawn for the top band move down with the layer fields `"src": [290, 870], "at": 1006` |
| `cardpop` | 60, 1190, 960, 670 | 1.08, `eye` 0.22, `pop` 260 (room for the hair when the speaker leans in; only their outline is drawn there) | **the default for explaining (the creator's pick, 2026-11-30, after kallaway):**<br>• graphics in a rounded card on top;<br>• captions in the gap between;<br>• the speaker in a rounded card at the bottom, head and hands breaking out over its edge.<br>Needs `"mask"` from `scripts/segment.py`. Graphics clips draw their own card at (60, 400, 960, 580) with `card()` from `examples/_card.js`, so the layers need no placement fields. Use a tinted `bg` such as `#E9EEF6`, so both cards read as cards.<br>**Keep the preset's `eye` (0.22):** only the crown and hair break the top edge. At 0.13 the whole forehead sat outside and the creator called it "too cut out". The speaker is drawn as one image with one alpha, so no line crosses the face, and the cut-out spills over the top edge only, never the sides |
| `card` | 48, 900, 984, 960 | 1.3 | split with rounded corners and an outline, for a softer, "framed" look |
| `pip` | 120, 300, 340, 340 | 2.4 | circle; a full-frame graphic plays under it (`"z": "under"`) |

Override any field on a key: `{"t": 50.2, "name": "pip", "rect": [620, 300, 340, 340]}`. Changes are hard cuts unless the key says `"move": "spring"`. A spring eases over about 0.5 s with a small overshoot; save it for one or two moments in a video.

Geometry notes:

- The split line at y = 880 matches top Reels: B-roll at y 0–880.
- The pip sits inside the cross-platform safe area. Move it to the right only above y = 840, because TikTok's buttons sit lower on the right.
- `focus` is measured once per video, or per stretch, from a still: it is the point between the eyes, as fractions of the source frame. If the speaker shifts a lot, set `focus` on the individual layout keys.
- With 16:9 output, set `"size": [1920, 1080]` and pass rects in 1920×1080 pixels. The presets scale by frame size, so prefer explicit rects for landscape layouts: a side-by-side split with the speaker on the right third works well.
