// The graphics card for the cardpop layout: everything is drawn inside one white card above the speaker's card.
// Copy into a video's src/clips/ next to _brand.js (which sets the theme and defines label/serif).
// Card coordinates: 960 x 580, margins 64, centre x 480. Call card() first in every clip.
const CW = 960, CH = 580, PAD = 64, MID = 480;
// the renderer captures only this box (card plus its shadow); the timeline places it with "pos": [20, 390]
window.CAPTURE = {x: 20, y: 390, width: 1040, height: 660};
function card() {
  const c = K.el('', K.box(60, 400, CW, CH, {background: '#FFFFFF', borderRadius: '40px', overflow: 'hidden',
    boxShadow: '0 28px 60px -28px rgba(30,50,90,.30)'}));
  return K.into(c);
}
// a short connector with an arrow head, drawn on at t0 (card coordinates)
function arrow(x0, y, x1, t0, col) {
  const c = col || '#B7BDC8';
  const sv = K.svg(`<path d="M${x0} ${y} L${x1} ${y}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>
    <path d="M${x1 - 14} ${y - 13} L${x1} ${y} L${x1 - 14} ${y + 13}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);
  const [l, h] = sv.querySelectorAll('path');
  K.stroke(l, t0, 0.3);
  K.show(h, t0 + 0.25, null, {from: 'pop'});
  return sv;
}
// an icon object centred on (cx, cy)
function objAt(cx, cy, size, icon, o) { return K.obj(cx - size / 2, cy - size / 2, size, icon, o || {}); }
// a label centred under (cx, y)
function under(text, cx, y, size, color) { return label(text, cx - 230, y, size || 40, color || C.ink, {w: 460, align: 'center'}); }
// a stack of three named blocks (the General Medicine video's): three blocks built bottom-up in the left column (x 64-344).
// names: when each block's name shows; active: [[t, index], ...]; tin: when the outlines appear (null = already there)
const STACK = ['AI chat', 'Medical group', 'Pharmacy'];
function stack(tin, names, active) {
  const lit = (i) => (t) => { let a = -1; for (const [t0, k] of active) if (t >= t0) a = k; return a === i; };
  STACK.forEach((n, i) => {
    const b = K.el(`<div class="lexend" style="position:absolute;inset:0;display:grid;place-items:center;font-size:36px;font-weight:700"></div>`,
      K.box(PAD, CH - PAD - 120 - i * 136, 290, 120, {borderRadius: '24px', border: '4px solid #D5DAE3', background: '#F6F8FB'}));
    K.show(b, tin == null ? null : tin + i * 0.18, null, {from: 'up', dist: 24});
    const tx = b.firstChild, on = lit(i);
    K.on((t) => {
      const shown = names && names[i] != null && t >= names[i];
      M.setText(tx, shown ? n : '');
      const o = on(t);
      b.style.background = o ? C.b : (shown ? '#FFFFFF' : '#F6F8FB');
      b.style.borderColor = o ? C.b : (shown ? C.ink : '#D5DAE3');
      tx.style.color = o ? '#fff' : C.ink;
    });
  });
}
const RIGHT = 640; // centre of the area right of the stack
