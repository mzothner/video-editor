/* explainer kit: free-layout motion graphics on top of motion.js (M).
   Everything is a pure function of t, so render.js can draw any frame in any order.
   A clip calls K.* to make elements and register what they do over time, then K.scene({T}). */
(function () {
  const K = (window.K = {});
  const S = M.S, clamp = M.clamp, eo = M.eo;
  K.W = 1080; K.H = 1920;
  // Theme: change per channel in the clip or with K.theme({...}). Meaning, not decoration:
  // a = side A of a comparison, b = side B, acc = structure, hi = highlight, bad = warning.
  // paper (default): warm off-white, black ink, ONE accent; restrained on purpose (see graphics.md).
  // neon: the dense dark look of the first edit, only when a user asks for it.
  K.THEMES = {
    paper: { bg: '#EEEAE2', ink: '#151413', dim: '#8C877D', faint: 'rgba(21,20,19,.10)', panel: '#FFFFFF',
      a: '#151413', b: '#D8432E', acc: '#151413', hi: '#D8432E', bad: '#D8432E' },
    // The M.D. newsletter (the-md.beehiiv.com): white, cornflower blue, warm near-black, Lexend.
    md: { bg: '#FFFFFF', ink: '#1E1A17', dim: '#7D828C', faint: 'rgba(74,134,240,.14)', panel: '#FFFFFF',
      a: '#1E1A17', b: '#4A86F0', acc: '#4A86F0', hi: '#4A86F0', bad: '#E5484D', wash: '#6B95EE' },
    neon: { bg: '#0B0B0D', ink: '#F5F5F7', dim: '#9A9AA6', faint: 'rgba(255,255,255,.08)', panel: 'rgba(16,17,24,.88)',
      a: '#F07A2B', b: '#2BB673', acc: '#8A6CF0', hi: '#F5D33F', bad: '#FF4D6D' },
  };
  K.C = { ...K.THEMES.paper };
  K.theme = (c) => Object.assign(K.C, typeof c === 'string' ? K.THEMES[c] : c);
  // a flat panel of the theme's background over a band of the frame (the graphics half of a split)
  K.paper = (y0, y1) => K.el('', K.box(0, y0, K.W, y1 - y0, { background: K.C.bg }));
  // a painted wash (like a watercolour hero image) over a band: base colour with soft lighter and
  // darker blotches from SVG turbulence. Static, so it costs nothing per frame.
  K.wash = (y0, y1, base = K.C.wash || K.C.b, seed = 3) => {
    const h = y1 - y0, id = 'w' + seed;
    return K.el(`<svg width="${K.W}" height="${h}"><defs><filter id="${id}" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.012" numOctaves="4" seed="${seed}"/>
      <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -0.55"/></filter>
      <filter id="${id}d"><feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="${seed + 7}"/>
      <feColorMatrix values="0 0 0 0 0.12  0 0 0 0 0.2  0 0 0 0 0.55  0 0 0 1.2 -0.6"/></filter></defs>
      <rect width="100%" height="100%" fill="${base}"/><rect width="100%" height="100%" filter="url(#${id})" opacity=".35"/>
      <rect width="100%" height="100%" filter="url(#${id}d)" opacity=".5"/></svg>`, K.box(0, y0, K.W, h));
  };
  // an inline SVG covering the stage; draw paths in it with K.stroke
  K.svg = (inner, parent) => K.el(`<svg width="${K.W}" height="${K.H}" viewBox="0 0 ${K.W} ${K.H}" style="overflow:visible">${inner}</svg>`, K.box(0, 0, K.W, K.H), parent);
  // draw an SVG path or shape's outline from 0 to 1 between t0 and t0+dur
  K.stroke = (el, t0, dur = 0.6) => {
    el.setAttribute('pathLength', '1'); el.style.strokeDasharray = '1';
    return K.on((t) => { el.style.strokeDashoffset = (1 - M.eio((t - t0) / dur)).toFixed(4); });
  };
  // Safe area for 1080x1920 on TikTok, Reels and Shorts together: x 120..888 is fully safe;
  // the top 288 px are covered by the app's tabs. In a split, graphics live in y 300..860.
  K.TOP = { x: 60, y: 300, w: 960, h: 560 };

  const fns = [];
  K.on = (f) => { fns.push(f); return f; };
  let stage;
  const root = () => (stage = stage || document.getElementById('stage'));

  K.el = (html, style = {}, parent) => {
    const t = document.createElement('div');
    t.className = 'k';
    t.innerHTML = html;
    Object.assign(t.style, style);
    (parent || K._into || root()).appendChild(t);
    return t;
  };
  // draw everything after this inside el, in its own coordinates (e.g. a card: 0,0 is its top-left)
  K.into = (el) => { K._into = el; return el; };
  const px = (v) => (typeof v === 'number' ? v + 'px' : v);
  K.box = (x, y, w, h, extra = {}) => ({ left: px(x), top: px(y), width: px(w), height: h == null ? 'auto' : px(h), ...extra });

  // Entrance and exit. from: 'up' (rise), 'depth' (fly in from behind, tilted), 'left', 'right', 'pop'.
  // Arrivals ride a spring with a small overshoot; exits are quicker and never bounce.
  K.show = (el, tin, tout, o = {}) => {
    const from = o.from || 'up', base = o.base || '', dist = o.dist ?? 40;
    return K.on((t) => {
      const a = tin == null ? 1 : S(t - tin, o.w || 14, o.z || 0.8);
      const fade = tin == null ? 1 : eo((t - tin) / (o.fadeIn || 0.22));
      const b = tout == null ? 0 : eo((t - tout) / (o.out || 0.22));
      const op = fade * (1 - b);
      // visibility, not display: clips set display:flex/grid inline and must keep it
      if (op < 0.003) { el.style.visibility = 'hidden'; return; }
      el.style.visibility = '';
      el.style.opacity = op.toFixed(4);
      const blur = (1 - Math.min(1, a)) * 10 + b * 8;
      el.style.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
      const u = 1 - a;
      let tr = '';
      if (from === 'up') tr = `translateY(${(u * dist - b * dist * 0.5).toFixed(2)}px)`;
      if (from === 'left') tr = `translateX(${(-u * dist * 2).toFixed(2)}px)`;
      if (from === 'right') tr = `translateX(${(u * dist * 2).toFixed(2)}px)`;
      if (from === 'pop') tr = `scale(${(0.6 + 0.4 * a - 0.06 * b).toFixed(4)})`;
      if (from === 'depth') tr = `perspective(1400px) translateZ(${(-u * 420).toFixed(1)}px) rotateX(${(u * 28).toFixed(2)}deg) scale(${(1 - 0.04 * b).toFixed(4)})`;
      el.style.transform = tr + ' ' + base;
    });
  };

  // Words that land one by one: times is a list (one per word, put each on its spoken word) or
  // a start time with a stagger. Words wrapped in *stars* take the highlight colour.
  K.words = (el, text, times, o = {}) => {
    const ws = text.split(' ');
    let on = false; // *a highlighted phrase* can span words
    el.innerHTML = ws.map((w) => {
      const start = w.startsWith('*'), end = /\*[.,!?:;]?$/.test(w);
      const hi = on || start;
      on = (on || start) && !end;
      const clean = w.replace(/^\*/, '').replace(/\*([.,!?:;]?)$/, '$1');
      return `<span class="w" style="${hi ? `color:${o.hi || K.C.hi}` : ''}">${clean}</span>`;
    }).join(' ');
    const spans = [...el.querySelectorAll('.w')];
    spans.forEach((s, i) => {
      const tin = Array.isArray(times) ? times[Math.min(i, times.length - 1)] : times + i * (o.stagger ?? 0.08);
      K.show(s, tin, o.tout ?? null, { from: 'up', dist: o.dist ?? 26, out: 0.18 });
    });
    return el;
  };

  // A number that counts to its value: fmt(v) formats it. Lands on time t0+dur.
  K.count = (el, t0, dur, a, b, fmt = (v) => v.toFixed(0)) =>
    K.on((t) => M.setText(el, fmt(a + (b - a) * eo((t - t0) / dur))));

  // A bar that grows to frac of its track on a spring.
  K.grow = (el, t0, frac, prop = 'width', full = 100, unit = '%') =>
    K.on((t) => { el.style[prop] = (full * frac * clamp(S(t - t0, 10, 0.9), 0, 1.2)).toFixed(2) + unit; });

  // A line drawn across (strike-through, underline, connector): width from 0 to w.
  K.draw = (el, t0, dur = 0.35) => K.on((t) => { el.style.transform = `scaleX(${eo((t - t0) / dur).toFixed(4)})`; });

  // Highlight: a value 0..1 that springs on at t0 and off at t1 (for focus, glow, colour mixes).
  K.focus = (t0, t1) => (t) => clamp(S(t - t0, 12, 0.9)) * (t1 == null ? 1 : 1 - clamp(S(t - t1, 14, 1)));

  // Dark grid backdrop over a band of the frame (the graphics half of a split).
  K.backdrop = (y0, y1, tin, tout) => {
    const el = K.el('', K.box(0, y0, K.W, y1 - y0, { background: 'radial-gradient(120% 90% at 50% 40%, #171925 0%, #0B0B0D 70%)' }));
    K.el('', K.box(0, 0, K.W, y1 - y0, {
      backgroundImage: `linear-gradient(${K.C.faint} 1px, transparent 1px), linear-gradient(90deg, ${K.C.faint} 1px, transparent 1px)`,
      backgroundSize: '60px 60px', backgroundPosition: '30px 0',
      maskImage: 'radial-gradient(90% 80% at 50% 45%, #000 30%, transparent 100%)',
      WebkitMaskImage: 'radial-gradient(90% 80% at 50% 45%, #000 30%, transparent 100%)' }), el);
    K.on((t) => { el.style.opacity = (tin == null ? 1 : eo((t - tin) / 0.2)) * (tout == null ? 1 : 1 - eo((t - tout) / 0.2)); });
    return el;
  };

  // Mono label chip: "01 · THE SYSTEM"
  K.tag = (text, x, y, color, tin, tout) => {
    const el = K.el(`<i style="background:${color}"></i>${text}`, K.box(x, y, null, null), null);
    el.className = 'k tag';
    K.show(el, tin, tout, { from: 'left', dist: 14 });
    return el;
  };

  // Glass card with a coloured edge and a soft glow of the same colour.
  K.card = (x, y, w, h, color, html = '', o = {}) => {
    const el = K.el(html, K.box(x, y, w, h), o.parent);
    el.className = 'k card';
    el.style.setProperty('--c', color);
    return el;
  };

  // Lucide icon as an SVG string (icons.js); size in px
  K.icon = (name, size = 64, color = K.C.ink, sw = 2) => {
    const d = (window.KICONS || {})[name];
    if (!d) throw new Error('no icon ' + name + ' (add it in tools/make_assets.mjs)');
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  };
  // An icon staged as an object: a rounded tile with depth (soft shadow, a lighter top edge), not flat clip-art.
  // fill: tile colour; ink: icon colour. Returns the element; animate it with K.show(.., {from:'depth'}).
  K.obj = (x, y, size, name, o = {}) => {
    const fill = o.fill || '#FFFFFF', ink = o.ink || K.C.b;
    const el = K.el(K.icon(name, size * 0.56, ink, o.sw || 1.8), K.box(x, y, size, size, {
      display: 'grid', placeItems: 'center', borderRadius: (size * 0.26) + 'px', background: fill,
      boxShadow: `0 ${size * 0.04}px 0 rgba(255,255,255,.6) inset, 0 ${size * 0.12}px ${size * 0.3}px -${size * 0.08}px rgba(20,30,60,.28), 0 2px 6px rgba(20,30,60,.12)`,
      border: o.border || '1px solid rgba(20,30,60,.06)' }), o.parent);
    return el;
  };
  // World map (needs world.js, which build.py adds to any clip that calls K.map). The map is drawn in a
  // 1000 x 520 box; place and zoom it with view(t) -> {x, y, s} (screen position of the box's origin, and scale).
  // countries: {name: colour}; returns {el, xy([lon, lat]) -> [x, y] in the box, fill(name, colour)}.
  K.map = (o = {}) => {
    const W = window.KWORLD;
    const paths = Object.entries(W.c).map(([n, d]) => `<path data-n="${n}" d="${d}" fill="${(o.countries || {})[n] || 'none'}"/>`).join('');
    const el = K.el(`<svg width="1000" height="520" viewBox="0 0 1000 520" style="overflow:visible">
      <path d="${W.land}" fill="${o.land || '#E6E9EF'}" stroke="${o.coast || 'none'}"/>${paths}<g class="pins"></g></svg>`,
      K.box(0, 0, 1000, 520, { transformOrigin: '0 0' }), o.parent);
    const ne = (lon, lat) => { const l = lon * Math.PI / 180, f = lat * Math.PI / 180, f2 = f * f, f4 = f2 * f2;
      return [l * (0.8707 - 0.131979 * f2 + f4 * (-0.013791 + f4 * (0.003971 * f2 - 0.001529 * f4))),
        f * (1.007226 + f2 * (0.015085 + f4 * (-0.044475 + 0.028874 * f2 - 0.005916 * f4)))]; };
    const xy = ([lon, lat]) => { const [a, b] = ne(lon, lat); return [W.tx + W.k * a, W.ty - W.k * b]; };
    const fill = (n, c) => { const p = el.querySelector(`[data-n="${n}"]`); if (p) p.setAttribute('fill', c); };
    if (o.view) K.on((t) => { const v = o.view(t); el.style.left = v.x.toFixed(2) + 'px'; el.style.top = v.y.toFixed(2) + 'px'; el.style.transform = `scale(${v.s.toFixed(4)})`; });
    return { el, xy, fill, svg: el.querySelector('svg'), pins: el.querySelector('.pins') };
  };

  K.scene = ({ T, bg = null }) => {
    const st = root();
    const W = K.W, H = K.H;
    st.style.width = W + 'px'; st.style.height = H + 'px';
    const wrap = document.getElementById('wrap');
    wrap.style.width = W + 'px'; wrap.style.height = H + 'px';
    st.style.background = bg || 'transparent';
    if (!bg) document.documentElement.classList.add('alpha');
    const seek = (t) => { for (const f of fns) f(t); };
    window.seek = seek; window.DURATION = T;
    const RENDER = location.search.includes('render');
    document.body.classList.add(RENDER ? 'render' : 'preview');
    seek(0);
    if (!RENDER) {
      const fit = () => { const k = Math.min(innerWidth / W, (innerHeight - 30) / H); wrap.style.transform = `translate(-50%,-50%) scale(${k})`; };
      fit(); addEventListener('resize', fit);
      const t0 = performance.now();
      const loop = () => { seek(((performance.now() - t0) / 1000) % (T + 0.8)); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  };
})();
