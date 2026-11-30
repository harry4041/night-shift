// Cel-shaded pixel art for every fish and its variants, drawn in code and cached
// as data URLs. Light comes from above: dark back, mid body, light belly, a shine
// streak, a dark outline. Faces left.

const INK = '#2b1d2a';
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const lum = c => { const [r, g, b] = hex(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

// len/h: body size in pixels; back/body/belly/fin: colours; then features
const SPEC = {
  minnow: { len: 24, h: 8, back: '#5f7a8c', body: '#a9bac6', belly: '#e9eff3', fin: '#8fa4b2', stripe: '#3f5262', tail: 'fork' },
  perch: { len: 28, h: 13, back: '#3f6a28', body: '#86b648', belly: '#f2e2a8', fin: '#f07a3a', bars: 5, spiky: true, tail: 'fork' },
  roach: { len: 28, h: 12, back: '#4f6a86', body: '#c4cad2', belly: '#f4f6f8', fin: '#e0574b', eye: '#e0574b', tail: 'fork' },
  trout: { len: 32, h: 11, back: '#5f6a3a', body: '#b8ab7a', belly: '#f6e8c8', fin: '#a89a6a', band: '#ee9ac0', spots: '#2b2a24', tail: 'fork', adipose: true },
  carp: { len: 32, h: 15, back: '#8a5f22', body: '#d8a444', belly: '#f4d98e', fin: '#b9802e', scales: true, barbel: true, tail: 'fork' },
  pike: { len: 42, h: 10, back: '#355a28', body: '#76a452', belly: '#e9edcc', fin: '#9a8a4a', pale: '#d8e8a0', snout: true, rearDorsal: true, tail: 'round' },
  eel: { len: 46, h: 6, back: '#3a361c', body: '#6e683a', belly: '#c8be88', fin: '#5a5430', wavy: 1, tail: 'none', longFin: true },
  salmon: { len: 36, h: 12, back: '#3f5470', body: '#bcc6d2', belly: '#f6f6f6', fin: '#8a98aa', tint: '#f2b0a8', xspots: '#2b3444', tail: 'fork', adipose: true },
  char: { len: 32, h: 11, back: '#355466', body: '#c86a48', belly: '#ff9a62', fin: '#e0603a', finEdge: '#ffffff', pale: '#f2c8a8', tail: 'fork', adipose: true },
  sturgeon: { len: 46, h: 10, back: '#454e60', body: '#8994a6', belly: '#e0e4ea', fin: '#6a7486', scutes: true, pointy: true, barbel: true, tail: 'shark' },
  gtrout: { len: 32, h: 11, back: '#b97a1e', body: '#f2c64a', belly: '#fff0b0', fin: '#e8a83a', band: '#e0503a', spots: '#6a3a10', tail: 'fork', adipose: true },
  ghost: { len: 32, h: 15, back: '#aebfdc', body: '#e8f0ff', belly: '#ffffff', fin: '#cfdcf4', scales: true, barbel: true, glow: '#c9e6ff', tail: 'fork' },
  whiskers: { len: 44, h: 14, back: '#3f3020', body: '#806648', belly: '#d8c49c', fin: '#5a4530', whiskers: true, flatHead: true, tail: 'round' },
  serpent: { len: 60, h: 11, back: '#155c4e', body: '#38a888', belly: '#c4f0d4', fin: '#e0503a', wavy: 1.4, frill: true, horns: true, eye: '#ffe27a', tail: 'none', longFin: true, glow: '#6fffd0' },
};

// variant palettes: shiny = pastel aqua/pink sheen with sparkles; golden = everything gold
function variantColour(c, variant) {
  if (variant === 'golden') { const l = lum(c); return l > 0.72 ? mix('#ffe9a0', '#fffbe6', (l - 0.72) / 0.28) : l > 0.45 ? mix('#e8a830', '#ffe08a', (l - 0.45) / 0.27) : mix('#7a4410', '#c98420', l / 0.45); }
  if (variant === 'shiny') { const l = lum(c); return l > 0.6 ? mix('#ffd6f0', '#ffffff', (l - 0.6) / 0.4) : l > 0.35 ? mix('#8fd8ff', '#d8b0ff', (l - 0.35) / 0.25) : mix('#3a5aa8', '#6a8ae0', l / 0.35); }
  return c;
}

const cache = new Map();
export function fishArt(id, variant = 'normal', silhouette = false) {
  const key = id + variant + silhouette;
  if (cache.has(key)) return cache.get(key);
  const url = draw(SPEC[id] || SPEC.minnow, variant, silhouette, id);
  cache.set(key, url);
  return url;
}

function draw(sp, variant, silhouette, id) {
  const P = {};
  for (const k of ['back', 'body', 'belly', 'fin', 'stripe', 'band', 'spots', 'pale', 'tint', 'xspots', 'finEdge', 'eye', 'glow']) if (sp[k]) P[k] = variantColour(sp[k], variant);
  const pad = 10, Wd = sp.len + 18, Ht = sp.h + 16 + (sp.whiskers ? 4 : 0);
  const cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht;
  const g = cv.getContext('2d');
  const R = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const x0 = 4, midY = Math.floor(Ht / 2);
  // body shape: half height and centre line at each x
  const half = [], centre = [];
  for (let x = 0; x < sp.len; x++) {
    const t = x / (sp.len - 1);
    let hh;
    if (sp.wavy) hh = (sp.h / 2) * (t < 0.08 ? 0.55 + t * 5 : 1 - Math.max(0, t - 0.7) * 2.2);
    else {
      hh = (sp.h / 2) * Math.pow(Math.sin(Math.PI * Math.min(0.97, 0.06 + t * 0.9)), 0.55);
      if (t > 0.8) hh = Math.max(sp.h * 0.13, hh * (1 - (t - 0.8) * 2.4));
      if (sp.snout && t < 0.18) hh *= 0.55 + t * 2.5;
      if (sp.pointy && t < 0.2) hh *= 0.35 + t * 3.2;
      if (sp.flatHead && t < 0.15) hh = Math.max(hh, sp.h * 0.42);
    }
    half[x] = Math.max(1, hh);
    centre[x] = midY + (sp.wavy ? Math.sin(t * Math.PI * 2 * sp.wavy) * sp.h * 0.45 : 0);
  }
  const inBody = (x, y) => x >= 0 && x < sp.len && Math.abs(y + 0.5 - centre[x]) <= half[x];
  // fins first (behind the outline of the body)
  const finCol = P.fin;
  // crisp pixel triangles (canvas paths would blur the edges)
  const tri = (ax, ay, bx, by, cx, cy, col) => {
    const minX = Math.floor(Math.min(ax, bx, cx)), maxX = Math.ceil(Math.max(ax, bx, cx)), minY = Math.floor(Math.min(ay, by, cy)), maxY = Math.ceil(Math.max(ay, by, cy));
    const side = (px, py, x1, y1, x2, y2) => (px - x2) * (y1 - y2) - (x1 - x2) * (py - y2);
    g.fillStyle = col;
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5, py = y + 0.5, d1 = side(px, py, ax, ay, bx, by), d2 = side(px, py, bx, by, cx, cy), d3 = side(px, py, cx, cy, ax, ay);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) g.fillRect(x, y, 1, 1);
    }
  };
  const L = sp.len, X = x => x0 + x;
  if (!sp.wavy) {
    // dorsal
    const d0 = sp.rearDorsal ? 0.62 : 0.32, d1 = sp.rearDorsal ? 0.8 : 0.62;
    const topAt = t => centre[Math.floor(t * (L - 1))] - half[Math.floor(t * (L - 1))];
    if (sp.spiky) for (let k = 0; k < 5; k++) { const t = d0 + (d1 - d0) * k / 5; tri(X(t * L), topAt(t) + 1, X(t * L + 3), topAt(t) + 1, X(t * L + 1), topAt(t) - 5, finCol); }
    else tri(X(d0 * L), topAt(d0) + 1, X(d1 * L), topAt(d1) + 1, X(d0 * L + 2), topAt(d0) - sp.h * 0.45, finCol);
    if (sp.adipose) tri(X(0.8 * L), topAt(0.8) + 1, X(0.85 * L), topAt(0.85) + 1, X(0.82 * L), topAt(0.82) - 2, finCol);
    if (sp.scutes) for (let k = 0; k < 7; k++) { const t = 0.2 + k * 0.09; R(X(t * L), topAt(t) - 1, P.belly, 2, 1); R(X(t * L), topAt(t) - 2, INK); }
    // belly fins
    const botAt = t => centre[Math.floor(t * (L - 1))] + half[Math.floor(t * (L - 1))];
    tri(X(0.4 * L), botAt(0.4) - 1, X(0.48 * L), botAt(0.48) - 1, X(0.46 * L), botAt(0.46) + sp.h * 0.3, finCol);
    tri(X(0.66 * L), botAt(0.66) - 1, X(0.74 * L), botAt(0.74) - 1, X(0.72 * L), botAt(0.72) + sp.h * 0.25, finCol);
  } else if (sp.longFin) {
    for (let x = 6; x < L - 2; x++) { R(X(x), centre[x] - half[x] - 1, finCol); if (sp.frill && x % 4 < 2) R(X(x), centre[x] - half[x] - 3, finCol, 1, 2); R(X(x), centre[x] + half[x], finCol); }
  }
  // tail
  const tx = X(L - 1), ty = centre[L - 1];
  if (sp.tail === 'fork') { tri(tx, ty, tx + 9, ty - sp.h * 0.6, tx + 6, ty, finCol); tri(tx, ty, tx + 9, ty + sp.h * 0.6, tx + 6, ty, finCol); }
  else if (sp.tail === 'round') tri(tx - 1, ty - sp.h * 0.45, tx + 8, ty, tx - 1, ty + sp.h * 0.45, finCol), tri(tx + 3, ty - sp.h * 0.4, tx + 8, ty, tx + 3, ty + sp.h * 0.4, finCol);
  else if (sp.tail === 'shark') { tri(tx - 2, ty, tx + 11, ty - sp.h * 0.8, tx + 4, ty, finCol); tri(tx - 2, ty, tx + 7, ty + sp.h * 0.45, tx + 2, ty, finCol); }
  // body, cel-shaded in three bands
  for (let x = 0; x < L; x++) for (let y = Math.floor(centre[x] - half[x]); y <= Math.ceil(centre[x] + half[x]); y++) {
    if (!inBody(x, y)) continue;
    const v = (y + 0.5 - (centre[x] - half[x])) / (2 * half[x]);
    let c = v < 0.33 ? P.back : v < 0.68 ? P.body : P.belly;
    if (sp.tint && v > 0.4 && v < 0.6) c = mix(c, P.tint, 0.45);
    if (P.band && v > 0.42 && v < 0.58 && x > L * 0.15 && x < L * 0.85) c = P.band;
    if (P.stripe && Math.abs(v - 0.5) < 0.07 && x > L * 0.12) c = P.stripe;
    if (sp.bars && v < 0.75 && x > L * 0.2 && x < L * 0.85 && Math.floor((x - L * 0.2) / (L * 0.65 / sp.bars)) % 2 === 0 && (x % Math.ceil(L * 0.65 / sp.bars)) < 2) c = mix(c, INK, 0.45);
    if (sp.scales && v > 0.15 && v < 0.85 && (x + 2 * y) % 4 === 0 && x > L * 0.18) c = mix(c, INK, 0.22);
    if (P.spots && v < 0.6 && x > L * 0.2 && hash(x, y) > 0.86) c = P.spots;
    if (P.xspots && v < 0.45 && x > L * 0.25 && hash(x * 3, y) > 0.9) c = P.xspots;
    if (P.pale && v > 0.2 && v < 0.75 && x > L * 0.2 && hash(x * 7, y * 3) > 0.84) c = P.pale;
    if (v > 0.1 && v < 0.2 && x > L * 0.08 && x < L * 0.6) c = mix(c, '#ffffff', 0.45); // shine streak
    R(X(x), y, c);
  }
  // outline: any empty pixel next to a drawn one
  const img = g.getImageData(0, 0, Wd, Ht), a = (x, y) => x >= 0 && y >= 0 && x < Wd && y < Ht && img.data[(y * Wd + x) * 4 + 3] > 0;
  const ol = [];
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) if (!a(x, y) && (a(x + 1, y) || a(x - 1, y) || a(x, y + 1) || a(x, y - 1))) ol.push([x, y]);
  for (const [x, y] of ol) R(x, y, INK);
  // fin edges, gill line, mouth, eye
  if (P.finEdge) { const by = Math.round(centre[Math.floor(L * 0.44)] + half[Math.floor(L * 0.44)]); R(X(0.42 * L), by + 2, P.finEdge, 3, 1); }
  const gx = Math.round(L * (sp.snout ? 0.24 : 0.2));
  for (let y = Math.round(centre[gx] - half[gx] * 0.6); y < centre[gx] + half[gx] * 0.6; y++) R(X(gx), y, mix(P.body, INK, 0.5));
  const ex = Math.round(L * (sp.snout ? 0.14 : sp.pointy ? 0.17 : 0.1)) + 1, ey = Math.round(centre[ex] - half[ex] * 0.25) - 1;
  R(X(ex) - 1, ey - 1, INK, 3, 3); R(X(ex), ey, P.eye || '#fff6dc'); if (!P.eye) R(X(ex), ey, '#fff6dc');
  if (P.eye) { R(X(ex) - 1, ey - 1, INK, 3, 3); R(X(ex), ey, P.eye); }
  R(X(0), Math.round(centre[0] + 1), INK, 2, 1);
  if (sp.barbel) { R(X(1), centre[1] + 2, INK, 1, 3); }
  if (sp.whiskers) for (const [dx, dy, len] of [[-1, 1, 5], [0, 2, 6], [-1, -1, 4]]) for (let k = 0; k < len; k++) R(X(dx) - k, Math.round(centre[0] + dy + k * 0.6 * Math.sign(dy || 1)), INK);
  if (sp.horns) { R(X(4), centre[4] - half[4] - 3, '#f2e6c8', 1, 3); R(X(6), centre[6] - half[6] - 4, '#f2e6c8', 1, 4); }
  // glow (ghost carp, serpent) and variant sparkle
  if (P.glow && !silhouette) { g.globalCompositeOperation = 'destination-over'; g.shadowColor = P.glow; g.shadowBlur = 4; g.drawImage(cv, 0, 0); g.shadowBlur = 0; g.globalCompositeOperation = 'source-over'; }
  if (variant !== 'normal' && !silhouette) {
    const sc = variant === 'golden' ? '#fff6c0' : '#ffffff';
    for (let k = 0; k < 4; k++) {
      const sx = Math.round(X(L * (0.2 + 0.2 * k)) + hash(k, 9) * 4), sy = Math.round(centre[Math.min(L - 1, Math.floor(L * (0.2 + 0.2 * k)))] - half[0] - 3 + hash(k, 3) * sp.h);
      R(sx, sy, sc); R(sx - 1, sy, sc); R(sx + 1, sy, sc); R(sx, sy - 1, sc); R(sx, sy + 1, sc);
    }
  }
  if (silhouette) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#120d0a'; g.fillRect(0, 0, Wd, Ht); }
  return cv.toDataURL();
}
