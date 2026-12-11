---
name: explainer-motion
description: Edit a talking-head video into a high-budget, high-energy explainer with motion graphics that carry the story while the speaker stays in frame (kallaway-style splits, punch-ins, a circle picture-in-picture, animated numbers, comparison tables, kinetic type), for TikTok, Reels, Shorts or YouTube. Picks the edit style from the footage and what the user describes, cuts dead air, times every graphic to the spoken word, and saves each version with v2 so the user can watch and comment before posting. Use it whenever someone hands over a video (file, Drive link, upload) and wants it edited, wants motion graphics, B-roll, overlays, "make it look high budget", "edit it like <creator>", or a TikTok/Reels/Shorts explainer, even if they don't say "motion graphics".
---

# Explainer motion

You turn a raw talking-head take into an edit where graphics explain what the speaker is saying, on the word they say it, and the speaker never leaves the frame. The user hands you a video and says what they want. You pick the edit style, build version 1 without waiting for sign-off, save it with v2 and give them a link. They tweak it from there with comments.

Everything is code and data, so every version can be rebuilt and compared:

```
project/
├── assets/imported/source.mov     the footage (v2 import)
├── src/words.json                 word-level transcript
├── src/edl.json                   what to keep  → cut.py →  assets/scratch/work/cut.mp4
├── src/words.cut.json             the words on the cut's clock (time every graphic from this)
├── src/style.md                   the look (from a reference, or a style in references/styles.md)
├── src/clips/NN-name.html         one graphics clip per beat (+ _shared.js / _shared.css)
├── src/timeline.json              speaker layouts + which clip plays when → compose.py
├── scripts/build.sh               cut → render changed clips → compose
└── out/final.mp4                  the render v2 saves and pushes
```

`$SKILL` below is this skill's folder. Clip renders go in `assets/scratch/` because they rebuild from `src/clips/` (ProRes with alpha is ~15 MB a second; v2 must not store or upload it).

## 0. Tools (check once)

- `ffmpeg`, `node` with `playwright` (Chromium), `python3` with `numpy` and `Pillow`, `faster-whisper` for transcripts, and `v2` (git + ffmpeg version control for video projects; `v2 --help`).
- Make a venv if those Python packages are missing: `python3 -m venv .venv && .venv/bin/pip install faster-whisper numpy pillow`.
- If `require('playwright')` fails, `npm i playwright` in a scratch folder and set `NODE_PATH`. Don't reinstall browsers that already exist.
- Network a cloud sandbox may block, and what needs it: the Drive download host, `huggingface.co` plus its CDN for the whisper model (set `HF_HUB_DISABLE_XET=1` if only those are allowed), and `v2.video` plus v2's API host for `v2 push`.

## 1. Intake

You need two things, and the user has usually given both already:

- **The video.** For big files, take a Drive or Dropbox link and download it straight into the project. Don't pass a large file through a chat upload or a connector that returns base64 into the conversation.
- **What they want:** audience, platform, the one point to land, and how loud the edit should be. A reference creator ("like kallaway") or a reference video file goes through `v2 style extract`.

Ask once, in one round, only for what is missing. "You pick" is a valid answer: the edit-style choice is your job.

## 2. Set up the project

```bash
mkdir <video-slug> && cd <video-slug> && v2 init
v2 import /path/to/source.mov --as source.mov
```

One video, one project folder. Never run `v2 init` in `~`, Desktop or Downloads.

## 3. Look and listen

```bash
python3 $SKILL/scripts/transcribe.py assets/imported/source.mov src/words.json      # word timings
python3 $SKILL/scripts/phrases.py src/words.json                                    # read it as phrases
ffmpeg -v error -i assets/imported/source.mov -vf "fps=1/6,scale=270:-2,tile=8x3" -frames:v 1 assets/scratch/contact.jpg
```

Look at the contact sheet yourself, and note four things:

- Where the speaker's eyes are, as `[x, y]` from 0 to 1 of the frame. This becomes `focus` in the timeline. **Measure it, never estimate it from a contact sheet.** Run `python3 $SKILL/scripts/focus.py assets/scratch/work/mask.mp4` once the cut-out exists; it finds the top of the head and places the eyes below it. A guessed focus (0.32 for a speaker whose eyes were at 0.41) put the whole head inside the pop-out card.
- Whether the background is bright or dark.
- How much empty space surrounds the speaker.
- Whether the shot is one take or already cut.

Read the whole transcript before planning. Whisper mishears names and numbers ("what hospitals build" when the speaker said "bill"). Put what the speaker *said* on screen, corrected, and never a number they didn't say.

## 4. Pick the edit style

Read `references/styles.md` and choose one style. Choose from the content first, then the footage and the user's words:

| The video is mostly… | Style |
|---|---|
| numbers, comparisons, a system or process (finance, policy, science, how-it-works) | **Story diagrams** (Data split only if the user asks for a dense edit) |
| a tool, product or app being explained | **Product split** |
| an opinion, a story or a hot take, with few facts | **Punch & pop** |
| personal or emotional, or the footage is the point | **Raw** |

**Brand first.** If the channel has a brand, the graphics wear it. For The M.D. (the-md.beehiiv.com), call `K.theme('md')`. It gives white panels, cornflower blue `#4A86F0` as the only accent, warm near-black `#1E1A17`, and Lexend type, plus `K.wash` for the painted blue of the newsletter's hero.
- Start a video's shared file from `examples/_brand.js`, which holds the panel, labels, toggles and badge in that look.
- For a new brand, ask for a screenshot of its site or its colours and fonts, add a theme to `K.THEMES`, and add its fonts to `engine/fonts/` (only with a licence that allows it).
- Don't fetch a site through its bot check.

If the user named a reference creator or gave a reference video, run `v2 style extract <ref>`. Fill in its guide (see v2's agent notes) and let it set the layout mix, pace and colours. Write the chosen look into `src/style.md`: the style's name, the colours and what each one means, the type sizes, the layout mix, the pace, and anything the user asked for. Every clip follows this file.

## 5. Don't cut, unless asked

**Use the footage exactly as delivered.** Creators usually edit in CapCut or similar before handing the video over, so the cut is theirs. Don't trim dead air, tighten pauses, drop lines or move pieces, not even for a stronger hook, unless the user asks for that in so many words. "Add graphics" or "better motion graphics" is never permission to cut. Time graphics straight from `src/words.json`, and set `"video"` in the timeline to the imported file. (In 2026-11 the skill cut and reordered a video on its own; the user rejected it.)

If the user does ask for cuts or a reordered hook, write `src/edl.json` and run `python3 $SKILL/scripts/cut.py src/edl.json`, then time everything from `src/words.cut.json`.
- `auto` tightens pauses to `max_gap`.
- `drop` removes ranges.
- `segments` plays pieces of the source in a new order, each one tightened.
- Cut between phrases, never inside a word, and never speed up the voice.
- `cut.py` renders in one frame-accurate pass per forward run, so lip sync holds.
- If you think the hook could be stronger, suggest the reorder in your summary. Don't do it.

**Cut the speaker out** of the footage (not out of the video's timeline) for the pop-out card. `cardpop` is the default layout for explaining. It takes about 45 s for 2 minutes of footage:

```bash
uv venv -p 3.12 .venv-seg && uv pip install -p .venv-seg/bin/python "mediapipe==0.10.14" numpy   # once; mediapipe 0.10.x bundles the model
.venv-seg/bin/python $SKILL/scripts/segment.py assets/imported/source.mov assets/scratch/work/mask.mp4 30
```

Then set `"mask": "../assets/scratch/work/mask.mp4"` in `timeline.json`.

## 6. Plan the beats

A beat is one idea, usually 5 to 20 s long. For each beat, decide:

- **The speaker's layout.** Read `references/layouts.md`.
  - `full`, the plain shot, is for the first 0.6 to 1 s of the hook and for personal lines.
  - `cardpop` is the explainer workhorse: graphics in a rounded card on top, captions in the gap, and the speaker in a card at the bottom with their head popping out over its edge.
  - `split` puts plain graphics in the top 0 to 880 px with the speaker below, and has no cut-out.
  - `punch` is a 1.15 to 1.25× zoom for emphasis, asides and the closing question.
  - `pip`, the circle, is for when a graphic needs the whole frame, such as a table.
  - `card` and custom rects cover the rest.
- **The graphic.** Choose what makes the idea visible: a number that counts up, two bars, a table, a checklist, a flow of steps, a strike-through, kinetic words. Read `references/graphics.md` for the kit and patterns.
- **The words it lands on.** Every element enters on its spoken word.

Rules worth keeping. They are measured on top Reels or taken from the platforms' specs; sources are in `references/rules.md`.

- **The speaker always stays on screen.** Change their layout instead of cutting away.
- **Hook:** frame 0 is the speaker or a strong visual, never black or a logo. The first layout change lands at about 0.6 to 1.0 s, on the first charged word.
- **Pacing:** something changes every few seconds, but most changes are the creator: a punch-in, a cut, a new framing. Graphics are inserts of 2 to 5 s, a few a minute, never wallpaper. Read the taste rules at the top of `references/graphics.md` before planning. Layout changes are hard cuts.
- **Graphics never repeat the voiceover.** Show the structure, the scale or the picture behind the words. On-screen text is a few big words, never a transcript.
- **Safe zones at 1080×1920:**
  - The app's chrome covers the top 288 px, the bottom 672 px and the right 192 px. TikTok's buttons block x ≥ 780 below y = 840.
  - Graphics in a split live in y 300 to 860 and x 60 to 1020. Text in the lower part of the frame stays within x 120 to 888 and above y 1248.
- **Captions get added on the platform later.** In `cardpop` they go in the gap between the two cards (y ≈ 1000–1150). Keep that gap, and y 1150 to 1450 in full-frame shots, free of graphic text.
- **Colour means something.** One colour per side of a comparison (for example US orange, other country green), one for structure, one for highlights, and red only for warnings or "falling". Keep the same meaning across the whole video.

If the user gave a reference video, extract its style first (`v2 style extract`) and match it: palette, type, how long graphics stay, how much of the runtime is the creator. Save the plan as a table (time, line, layout, graphic, the words it lands on) in your summary to the user. Don't wait for approval. v2 is the review loop.

**Logos.** When the user asks for a company's logo, use the real one: the SVG from the company's own site (look for `logo` in the homepage's image and link tags).
- Ask for the site's host to be allowed rather than recreating the logo.
- Embed the SVG in a shared `_*.js`, and show it the first time the name is said.
- Never fetch through a bot check, and never use a logo for a company the user didn't ask for. Write other companies as plain text.

## 7. Build the clips

Write one HTML fragment per beat in `src/clips/NN-name.html`, using the kit (`references/graphics.md`).

**Draw for the card, at its real size.** For `cardpop`, start every clip with `card()` from `examples/_card.js`. It draws the white card at (60, 400), 960×580, with rounded corners and a soft shadow, and makes it the parent of everything after it (`K.into`). All coordinates are then card coordinates: margins of 64, centre x 480.
- Centre each composition in the card, both across and down.
- Keep everything inside the margins.
- Use the same object size (150 to 230) and label size (38 to 46) throughout.

Never draw for another layout and shift it into the card. In 2026-12 that left the content jammed against the card's edges and crowded at the top, and the user called it out. Shared helpers for this video, such as a recurring tab header, go in `src/clips/_shared.js`; the build includes every `_*.js` and `_*.css` file in every clip. Clip-local time = cut time − the clip's `in`. Write that offset in a comment at the top of each clip.

Check stills before rendering. That's quick, and it's where nearly every bug shows:

```bash
python3 $SKILL/engine/build.py assets/scratch/dist src/clips/*.html
node $SKILL/engine/beats.js assets/scratch/dist/NN-name.html assets/scratch/NN.png 1.2 4.0 9.5
```

Look at every sheet, at the moments where each state has settled. Fix overlaps, clipped text, things that appear before their word, anything outside the safe zones, and names shown before they're introduced. If a page throws, `seek` won't exist; load it and read the page error.

## 8. Render and compose

Two speeds. **Review versions go out as drafts**: half size, no motion blur, about 3.5 minutes for a 2:49 video on 4 cores. Render full quality only when the user approves a version, or asks for the final.

```bash
# draft for review (clips in gfx-draft/, out/final-draft.mp4); point the timeline's layers at gfx-draft/
DRAFT=1 $SKILL/scripts/render_clips.sh src/clips assets/scratch/gfx-draft 30 3
python3 $SKILL/scripts/compose.py src/timeline.json --draft
# final
$SKILL/scripts/render_clips.sh src/clips assets/scratch/gfx 30 3        # only the clips that changed
python3 $SKILL/scripts/compose.py src/timeline.json 0 15                 # a quick look at 0–15 s
python3 $SKILL/scripts/compose.py src/timeline.json                      # the whole video → out/final.mp4
```

What makes it fast (measured on a 12 s clip, 4-core cloud container):
- **Capture only the card.** `card()` sets `window.CAPTURE` (the card and its shadow), so the renderer screenshots only that box, and the timeline places it with `"pos": [20, 390]` on each layer.
- **Blur only what moves.** The renderer draws each frame once. If that frame equals the previous one (a held state), it reuses it instead of taking 4 motion-blur samples.
- **Drafts:** `DRAFT=1` renders at half size with one sample per frame, and `--draft` composes at 540×960 with a fast encode.
- **Timings:** the old full-frame render took 98 s for that clip; the new full render takes 50 s; a draft takes 14 s.
- **On the creator's own Mac** (10+ cores), expect another 3–4×.

Other notes:
- `timeline.json` holds the speaker's layouts and the clip layers. Use `"z": "under"` for a full-frame graphic behind a pip, and `"pos"` for clips captured in a box. Its format is in the docstring at the top of `compose.py`.
- Run three clip renders at once on four cores.
- Pull frames from the output at each layout change and each graphic's landing moment, and look at them on your footage. Check the framing: the eyes sit on the eye line in every panel, and no chin is cut off at the seam.
- Delete `out/final-draft.mp4` before a final save, so v2 doesn't store it, or save the draft as the version's render on purpose.

**Optional sound pass:** the `sound-effects` skill from github.com/Barty-Bart/motion-graphics (MIT) places real CC0 whooshes and pops on the cuts and mixes to −14/−16 LUFS. Give each effect something visible to sync with, about one every 2 s at most. Pass its mix to `compose.py` as `"audio"`.

## 9. Save, share, iterate

```bash
v2 save -m "<one line>" --prompt "<the user's words>" --model <your model id> \
  --change "0:00.7-0:11.9 added graphics src/clips/01-hook.html: 'Learn from others' then SINGAPORE" ...
v2 push        # prints the private link: give it to the user
```

- Set `.v2/config.json` → `"assemble": "scripts/build.sh"` and `"render": "out/final.mp4"`.
- Write one `--change` per beat, in words the viewer would use.
- Tightened pauses all through the video are one plain change (`--change "video src/edl.json: pauses tightened, 141 s to 136 s, no words removed"`). v2's `cut <where> <seconds>s <what>` form is for a single removed stretch.
- Keep `README.md` current: its first line is the video's title on v2.video.
- Then the user watches on v2.video, on their phone too, and leaves timed comments. Run `v2 comments`, fix only what each comment asks, re-render only the clips that changed, then save with `--resolves <id>` and push again.

In your summary, tell the user:
- the style you picked and why, in one line;
- the beat table;
- what you cut;
- content you'd cut but didn't;
- anything illustrative rather than factual, such as placeholder rows;
- the link.

## Gotchas

- **The pop-out card (the creator's review, 2026-12):**
  - Only the top of the head breaks out: keep `cardpop`'s default `eye` 0.22 and don't push it up.
  - The speaker must be drawn as one image with one alpha (`place_popout`). Drawing the card and the cut-out above it separately left a line across the face.
  - Never let the cut-out spill past the sides or bottom corners: it leaves ragged pixels.
  - Check the head and the four corners zoomed in on a few frames before every push.

- `base.css` already uses the class names `.a`, `.row`, `.L`, `.blend` and `.mono` with absolute positioning or blend modes. Don't reuse them for your own elements.
- Avoid browser globals as top-level names in clips (`top`, `name`, `status`, `parent`); the clip won't load.
- `K.show` hides elements with `visibility`, so inline `display:flex` survives. It also sets `transform`, so never `K.show` an element that something else scales or moves (a zooming map). Show a wrapper instead.
- `M.setText` sets text only. Use `innerHTML` in a `K.on` for coloured spans.
- An element made with `K.el` without a parent lands at the stage origin; pass the card as the parent.
- Give a tab its real name only once the speaker has said it (`deck(..., names, ...)` in the example).
- iPhone footage is often HEVC with rotation metadata; `compose.py` reads the shape as displayed.
- Rendering ProRes 4444 needs `prores_ks` in ffmpeg.

## Credits

`engine/motion.js`, `render.js`, `beats.js` and `build.py` come from Bart's motion-broll skill (github.com/Barty-Bart/motion-graphics, MIT, see `engine/LICENSE-motion-broll` and `engine/UPSTREAM`), adapted for portrait clips and the kit. Geist, Instrument Serif and Lexend are under the SIL OFL. Icons are Lucide (ISC, `engine/LICENSE-lucide`). The map is Natural Earth (public domain) via world-atlas and d3-geo (ISC), baked by `tools/make_assets.mjs`.
