// The M.D. brand (the-md.beehiiv.com): white panel, cornflower blue, warm near-black, Lexend.
K.theme('md');
const C = K.C;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function panel() {
  K.paper(0, 880);
  K.el('', K.box(0, 876, K.W, 4, {background: C.b}));
}
// the big words and numbers: Lexend bold (italic is ignored: the brand has none)
function serif(text, x, y, size, color, o = {}) {
  const el = K.el(text, K.box(x, y, o.w ?? null, null, {fontSize: Math.round(size * 0.82) + 'px', fontWeight: 700, color: color || C.ink, textAlign: o.align || 'left', whiteSpace: 'nowrap'}));
  el.className = 'k lexend';
  return el;
}
function label(text, x, y, size = 44, color, o = {}) {
  const el = K.el(text, K.box(x, y, o.w ?? null, null, {fontSize: size + 'px', fontWeight: 600, color: color || C.ink, textAlign: o.align || 'left', whiteSpace: 'nowrap'}));
  el.className = 'k lexend';
  return el;
}
// the newsletter's blue badge: "The M.D." in a serif on a blue square
function badge(x, y, s = 120) {
  return K.el(`<div style="position:absolute;left:${s * 0.08}px;top:${s * 0.16}px;font:${s * 0.13}px Georgia,serif;color:#fff">The</div>
    <div style="position:absolute;left:${s * 0.08}px;top:${s * 0.3}px;font:700 ${s * 0.34}px Georgia,serif;color:#fff;letter-spacing:-.02em">M.D.</div>`,
    K.box(x, y, s, s, {background: C.b}));
}
function toggle(x, y, name, onAt) {
  const el = K.el(`<div class="tg" style="position:absolute;left:0;top:0;width:118px;height:64px;border-radius:32px;background:#D9DCE2">
      <div class="kn" style="position:absolute;top:6px;left:6px;width:52px;height:52px;border-radius:26px;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.15)"></div></div>
    <div class="lexend" style="position:absolute;left:146px;top:8px;font-size:46px;font-weight:600;white-space:nowrap;color:${C.ink}">${name}</div>`, K.box(x, y, 700, 64));
  const tg = el.querySelector('.tg'), kn = el.querySelector('.kn'), off = [217, 220, 226], on = hex(C.b);
  K.on((t) => {
    const u = onAt == null ? 0 : M.clamp(M.S(t - onAt, 18, 0.75), 0, 1.15);
    kn.style.left = (6 + 54 * u).toFixed(2) + 'px';
    const c = M.clamp(u, 0, 1);
    tg.style.background = `rgb(${off.map((v, i) => Math.round(v + (on[i] - v) * c)).join(',')})`;
  });
  return el;
}
