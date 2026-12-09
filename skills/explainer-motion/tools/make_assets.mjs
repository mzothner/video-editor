// Bakes the kit's map and icon data: engine/world.js and engine/icons.js.
// usage (from a folder with world-atlas, d3-geo, topojson-client and lucide-static installed):
//   node make_assets.mjs <node_modules> <engine_dir>
import fs from 'fs'; import path from 'path'; import {createRequire} from 'module';
const [nm, out] = process.argv.slice(2);
const require = createRequire(path.join(nm, 'x.js'));
const d3 = require('d3-geo'), topo = require('topojson-client');
const w110 = JSON.parse(fs.readFileSync(path.join(nm, 'world-atlas/countries-110m.json')));
const w50 = JSON.parse(fs.readFileSync(path.join(nm, 'world-atlas/countries-50m.json')));
const land = topo.feature(w110, w110.objects.land);
const countries = topo.feature(w50, w50.objects.countries).features;
// Natural Earth projection fitted to a 1000 x 520 box at the origin; clips place and scale it.
const proj = d3.geoNaturalEarth1().fitSize([1000, 520], land);
const round = (s) => s.replace(/(\d+\.\d)\d+/g, '$1');
const p = d3.geoPath(proj);
const pick = ['United States of America', 'Canada', 'Mexico', 'United Kingdom', 'France', 'Germany', 'Netherlands', 'Switzerland', 'Sweden', 'Norway',
  'Japan', 'South Korea', 'Taiwan', 'Australia', 'New Zealand', 'Singapore', 'Malaysia', 'Indonesia', 'China', 'India', 'Brazil', 'Italy', 'Spain'];
const C = {};
for (const f of countries) if (pick.includes(f.properties.name)) C[f.properties.name] = round(p(f));
const [k, [tx, ty]] = [proj.scale(), proj.translate()];
fs.writeFileSync(path.join(out, 'world.js'), `/* World map for the kit: Natural Earth data (public domain) via world-atlas (ISC), projected with
   d3-geo's Natural Earth 1 into a 1000 x 520 box. K.world.land is every coast; K.world.c[name] is a country;
   K.world.xy([lon, lat]) places a point in the same box. Made by tools/make_assets.mjs. */
window.KWORLD = {land: ${JSON.stringify(round(p(land)))}, c: ${JSON.stringify(C)}, k: ${k}, tx: ${tx}, ty: ${ty}};
`);
// icons
const names = ['hospital', 'shield', 'shield-check', 'piggy-bank', 'landmark', 'receipt', 'heart-pulse', 'activity', 'users', 'user', 'wallet',
  'banknote', 'hand-coins', 'coins', 'lock', 'scale', 'stethoscope', 'pill', 'building-2', 'badge-dollar-sign', 'file-text', 'trending-down',
  'trending-up', 'globe', 'map-pin', 'plane', 'briefcase', 'circle-dollar-sign', 'tag', 'link', 'puzzle', 'check', 'x', 'arrow-right', 'toggle-right', 'baby', 'hourglass',
  'store', 'shopping-bag', 'message-circle', 'bot', 'flask-conical', 'video', 'smartphone', 'layers', 'credit-card', 'id-card', 'calendar-check',
  'sparkles', 'circle-help', 'watch', 'syringe', 'clipboard-check', 'badge-check', 'circle-x', 'zap', 'search', 'route'];
const I = {};
for (const n of names) {
  const f = path.join(nm, 'lucide-static/icons', n + '.svg');
  if (!fs.existsSync(f)) { console.error('no icon', n); continue; }
  I[n] = fs.readFileSync(f, 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/\s+/g, ' ').trim();
}
fs.writeFileSync(path.join(out, 'icons.js'), `/* Lucide icons (ISC licence, lucide.dev), 24-unit grid, stroke only. K.icon(name, size, colour, strokeWidth).
   Made by tools/make_assets.mjs; add names there and re-run it. */
window.KICONS = ${JSON.stringify(I)};
`);
console.log('countries', Object.keys(C).length, 'icons', Object.keys(I).length);
