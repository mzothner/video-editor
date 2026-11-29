# Graphics kit

## Taste first (from the user's review of v1, 2026-11-29)

v1 of the first video was rejected as "too busy". These rules win over everything else in this file:

- **Stay on the creator.** The creator is the show. Graphics are short inserts, 2 to 5 s each, at most a few a minute, with whole stretches of plain talking head between them. Don't fill every beat.
- **Never transcribe the voiceover.** If the words on screen are the words being said, cut them. A graphic shows what the voice *can't*: a diagram of how the parts connect, a map, a flow of money, a before and after, a scale comparison, a metaphor, a real photo or clip.
- **Few words, big.** At most about 3 to 5 words on screen at once, at 60 px and up on a 1080-wide frame. No small print, no captions under labels, no stat rows. If it needs reading, it's the wrong graphic.
- **One idea per graphic,** shown simply and held still long enough to land, then gone.
- **No "AI-default" design.** Each of these marks a generic AI edit; leave them out unless the reference uses them:
  - bright multicolour palettes, with a different neon per element;
  - glowing outlined boxes and glass cards;
  - mono-caps tracked labels ("01 · HOW IT WORKS");
  - grid backdrops;
  - every number counting up;
  - checklists of the script;
  - kinetic words echoing speech.
- **But not too few, and not plain shapes** (the review of v3, 2026-11-29). With the creator full frame 70% of the time and only circles, toggles and boxes, it was "too light" and the "wrong kind of visual". Two things fixed it:
  - **Give every named part its own picture.** Each program, step or country the speaker introduces gets one, and the creator stays in the lower half during the stretch. Aim for the creator full frame 35–55% of the runtime.
  - **Use visuals with substance:**
    - a world map that flies and zooms (`K.map`);
    - real-world objects as icon tiles with depth (`K.obj`), such as piggy bank, shield, government building, hospital, receipt;
    - coins moving between them;
    - a heartbeat line;
    - a GDP coin with its slice cut out;
    - a grid of 1,000 squares for 99.9%.
- **Take the look from a reference, not from the kit's defaults.** Run `v2 style extract` on the reference the user gives and follow its palette, type, layout and pacing. Without one, use a restrained palette (near-black, off-white, one accent) and type with character, not a default UI font.

A clip is an HTML fragment. `engine/build.py` wraps it with the engine (`motion.js`, as `M`), the kit (`kit.js`, as `K`), the fonts, and every `_*.js` / `_*.css` beside it. `render.js` draws frame by frame with motion blur to ProRes 4444 with alpha. Every style is a pure function of `t`: no CSS transitions, no timers.

```html
<title>04 Spend and life expectancy</title>
<style>.num{font-weight:800;letter-spacing:-.03em}</style>
<script>
// local = cut - 28.8      ← write the offset; every time below is clip-local
const C = K.C;
K.backdrop(0, 880, null, null);                       // dark grid behind the top half
K.tag('Healthcare spending · % of GDP', 120, 330, C.hi, 0.3, 5.3);
const n = K.el('', K.box(620, 400, 340, null, {fontSize: '88px', color: C.a})); n.className = 'k num';
K.show(n, 1.6, 5.3, {from: 'up'});
K.count(n, 1.6, 0.9, 0, 18, (v) => v.toFixed(0) + '%');   // lands on "18 percent"
K.scene({T: 13.2});                                   // clip length; transparent background
</script>
```

## K

| call | does |
|---|---|
| `K.el(html, style, parent?)` | a positioned element. `K.box(x, y, w, h, extra)` builds the style; pass `parent` for content inside a card |
| `K.show(el, tin, tout, {from})` | entrance on a spring and a quicker exit. `from`: `up`, `depth` (flies in from behind, tilted), `left`, `right`, `pop`. `base` adds a transform such as `rotate(-4deg)` |
| `K.words(el, 'text with *highlight phrase*', times or t0, {hi, tout})` | kinetic words, one per spoken word; a `*phrase*` takes the highlight colour |
| `K.count(el, t0, dur, from, to, fmt)` | a number that counts up and lands at `t0 + dur` |
| `K.grow(el, t0, frac)` | a bar that springs to `frac` of its track |
| `K.draw(el, t0, dur)` | a line that draws across: strike-through, underline, connector |
| `K.focus(t0, t1)` | a 0→1→0 value, for highlighting and dimming |
| `K.backdrop(y0, y1, tin, tout)` | the dark grid band; use `(0, 880)` in a split and `(0, 1920)` under a pip |
| `K.tag(text, x, y, colour, tin, tout)` | mono caps label with a dot |
| `K.card(x, y, w, h, colour, html, {parent})` | glass card with a coloured edge and glow (class `card`) |
| `K.on(t => …)` | anything else, per frame |
| `K.scene({T, bg})` | finish the clip; `bg: null` (default) renders with alpha |
| `K.C`, `K.theme('paper' or 'neon' or {...})` | colours: `bg`, `ink`, `dim`, `a`, `b` (the two sides), `acc`, `hi`, `bad`. `paper` (default): warm off-white, black ink, one red. Put a brand's colours here |
| `K.paper(y0, y1)` | a flat panel in the theme's background, e.g. `(0, 880)` for the top of a split |
| `K.svg(inner)`, `K.stroke(el, t0, dur)` | an SVG over the stage, and draw a path or shape's outline on |
| `K.icon(name, size, colour, stroke)` | a Lucide icon (ISC) from `engine/icons.js`: hospital, shield(-check), piggy-bank, landmark, receipt, heart-pulse, users, banknote, coins, lock, tag, badge-dollar-sign, file-text, globe, map-pin, plane… Add more in `tools/make_assets.mjs` |
| `K.obj(x, y, size, icon, {fill, ink})` | an icon staged as an object: a rounded tile with depth and a soft shadow. Enter it `from: 'depth'` |
| `K.map({land, countries: {name: colour}, view: t => ({x, y, s}), parent})` | Natural Earth world map in a 1000×520 box with 23 named countries; `.xy([lon, lat])` places points and `.fill(name, colour)` recolours. `view` zooms it. Put the map in a wrapper and animate the wrapper, because `K.show` replaces `transform` |

`M` (motion.js) is there too: `M.S` (spring), `M.track` (many-target springs), `M.eo` / `M.eio` (easing), `M.icon(name, size, colour, stroke)`, `M.setText`. Its one-shape-and-cursor scene (`M.scene`) is still available for Product split interactions (`references/engine-api.md`).

## Type

The class `serif` is Instrument Serif (OFL), regular and italic, for the few big words and numbers. Use the sans (Geist) at 40 px and up for short labels. To match a brand, add its fonts to `engine/fonts/` (woff2, with a licence that allows it) and an `@font-face` in `kit.css` using `url(__FONT:file.woff2__)`; `build.py` inlines it.

## Example video, v2 (the look the user preferred)

The project `explainer-01` has nine inserts in `src/clips/`, sharing `_paper.js`:
- a single italic word as a chapter title;
- two circles whose areas are to scale (18% vs under 5%);
- two big numbers with an arrow;
- three "M" slots;
- a slice of a pay bar dropping into a jar;
- a bill falling through three shelves;
- toggles that are on by default against opt-in;
- three blocks snapping together.

Each is 3–7 s inside a split, and the creator is full frame the rest of the time, with punch-ins (1.12–1.25×) every 10–15 s for energy.

## Patterns that read as high budget

- **Land on the word.** Elements enter 0–0.1 s before their word, never after the word ends. Numbers finish counting on the word.
- **Stagger.** Groups enter 80–250 ms apart in reading order. Two things never pop in on the same frame.
- **Depth.** Cards come from `depth` (perspective, tilt); text rises (`up`); stamps `pop`. Exits are about 40% shorter than entrances and never bounce.
- **Continuity.** When the speaker walks through parts, keep a header across clips (tabs, a numbered rail) and move the highlight. The same element in the same place across a cut feels like one shot.
- **Hierarchy.** One hero per frame (a number at 150–200 px, a title at 84–92 px), labels in mono at 22–30 px, nothing to be read under 28 px except labels. Five words at most per line.
- **Density.** The top half should never be one lonely line for more than ~2 s. Add the label, the unit, the comparison or the next step.
- **Facts.** Show only the numbers the speaker says. Where a visual needs filler (a price list), use skeleton bars and say so in the summary.

## Checking

`node $SKILL/engine/beats.js dist/NN.html sheet.png t1 t2 …` makes a sheet of stills. Look at the settled state of every beat and at one moment mid-entrance.
