// Lantern Lake: the cel-shaded pixel-art scene. A fishing hut on a mountain lake
// that grows into a village as you buy things. Drawn at W×H and scaled up with
// crisp pixels. Style rules: flat colour areas in 2-3 tones (light from the upper
// left), dark outlines around objects, no noisy speckle, warm cosy palette.
// Purely decorative: reads the state, never changes it.
import { DAY_LEN, START_HOUR } from './data.js?v=13';

export const W = 384, H = 168;
export const HZ = 118;   // water line
const GY = 110;   // where buildings stand
export const FEET = 112; // where people stand (the bank)

let cv, g, top, tg, land, lg, sky, sg, far, back, front, treeImg;
let skyKey = '', time = 0, dark = 0;
let parts = [], walkers = [], clouds = [], lanterns = [];
let rods = [], you = { tx: 0, ty: 0 }, lightBeam = null, dtNow = 0.016;
const cast = { t: 0, bx: 0, by: 0, st: 0, style: '' };
export const HOME_X = 72, STALL_X = 256;
const FIGHT_X = 170, FIGHT_Y = HZ + 22;
let fightCol = '#c9d4dc';
let rings = [];
let arcs = [];

// ---------------------------------------------------------------- helpers
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const INK = '#2b1d2a';
const sh = (c, k) => mix(c, INK, k);
const li = (c, k) => mix(c, '#fff6dc', k);
function vn(x, scale, seed) {
  const t = x / scale, i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
}

// cel box: outline, lit top edge, shaded right side
function box(c, x, y, w, h, col, ol = true) {
  if (ol) R(c, x - 1, y - 1, w + 2, h + 2, sh(col, 0.62));
  R(c, x, y, w, h, col);
  R(c, x, y, w, 1, li(col, 0.28));
  R(c, x + w - 2, y + 1, 2, h - 1, sh(col, 0.16));
}
// gable roof above a wall that starts at (x, y) with width w
function roof(c, x, y, w, h, col) {
  const cx = x + w / 2, half0 = w / 2 + 3;
  for (let i = 0; i < h; i++) {
    const half = Math.max(1, Math.round(half0 * (i + 1) / h)), yy = y - h + i;
    R(c, cx - half - 1, yy, half * 2 + 2, 1, sh(col, 0.62));
    R(c, cx - half, yy, half, 1, li(col, 0.1));
    R(c, cx, yy, half, 1, sh(col, 0.12));
    if (i > 1 && i % 3 === 0) { R(c, cx - half + 1, yy, half - 1, 1, col); R(c, cx, yy, half - 1, 1, sh(col, 0.22)); }
  }
  R(c, cx - half0 - 1, y, half0 * 2 + 2, 1, sh(col, 0.62));
}
function windowAt(c, x, y, w = 4, h = 4, lit = true) {
  R(c, x - 1, y - 1, w + 2, h + 2, '#4a2e24');
  R(c, x, y, w, h, '#8fc9d6'); R(c, x, y, 1, 1, '#e6fbff');
  if (w > 3) R(c, x + (w >> 1), y, 1, h, '#4a2e24');
  if (lit) light(x, y, w, h, '#ffcf6a', false, 7);
}
function door(c, x, y, w = 4, h = 6, col = '#6b3f2a') {
  R(c, x - 1, y - 1, w + 2, h + 1, sh(col, 0.6)); R(c, x, y, w, h, col); R(c, x + w - 2, y + (h >> 1), 1, 1, '#f2c94c');
}
function chimney(c, x, y, h, rate) {
  box(c, x, y - h, 3, h, '#9a6a5a');
  if (Math.random() < rate) parts.push({ x: x + 1.5, y: y - h - 1, vx: 1.5 + Math.random(), vy: -3 - Math.random() * 2, life: 3.2, smoke: 1 });
}
function sprite(c, x, y, rows, pal) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') R(c, x + i, y + j, 1, 1, pal[r[i]]); });
}
// cel-shaded union of circles (tree canopies, rocks, clouds) into its own canvas
function celBlobs(w, h, blobs, tones, outline) {
  const [c, x] = mk(w, h);
  const val = new Float32Array(w * h).fill(-9);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    for (const [bx, by, r] of blobs) {
      const dx = px - bx, dy = py - by, d = Math.hypot(dx, dy);
      if (d < r) val[py * w + px] = Math.max(val[py * w + px], (-dx * 0.55 - dy) / r);
    }
  }
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const v = val[py * w + px];
    if (v > -9) R(x, px, py, 1, 1, v > 0.42 ? tones[0] : v > -0.15 ? tones[1] : tones[2]);
    else if (outline) {
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const qx = px + a, qy = py + b; return qx >= 0 && qy >= 0 && qx < w && qy < h && val[qy * w + qx] > -9; });
      if (n) R(x, px, py, 1, 1, outline);
    }
  }
  return c;
}

// ---------------------------------------------------------------- sky palette by hour
const KEYS = [
  [0, '#141a3c', '#2f3c6c', 1, 0],
  [4.5, '#141a3c', '#2f3c6c', 1, 0],
  [6, '#6a6fb2', '#ffb98a', 0.4, 1],
  [7.5, '#78c3e2', '#fde6c2', 0, 0.2],
  [17.5, '#78c3e2', '#fde6c2', 0, 0.15],
  [19.3, '#5c5598', '#ff9e7a', 0.38, 1],
  [21, '#141a3c', '#2f3c6c', 1, 0],
  [24, '#141a3c', '#2f3c6c', 1, 0],
];
function palette(h) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0] || 1);
  return { top: mix(a[1], b[1], t), bot: mix(a[2], b[2], t), dark: a[3] + (b[3] - a[3]) * t, warm: a[4] + (b[4] - a[4]) * t };
}
function drawSky(p) {
  const bands = 7;
  for (let y = 0; y < HZ; y++) {
    const t = Math.min(1, y / 96) * (bands - 1), b0 = Math.floor(t), f = t - b0;
    R(sg, 0, y, W, 1, mix(p.top, p.bot, b0 / (bands - 1)));
    if (f > 0.66) { sg.fillStyle = mix(p.top, p.bot, Math.min(bands - 1, b0 + 1) / (bands - 1)); for (let x = (y & 1); x < W; x += 2) sg.fillRect(x, y, 1, 1); }
  }
  if (p.dark > 0.3) {
    for (let i = 0; i < 80; i++) {
      sg.globalAlpha = Math.min(1, (p.dark - 0.3) * 1.6) * (0.5 + hash(i, 3) * 0.5);
      const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) * 64);
      R(sg, x, y, 1, 1, '#fff6dc');
      if (hash(i, 5) > 0.9) { R(sg, x - 1, y, 3, 1, '#fff6dc'); R(sg, x, y - 1, 1, 3, '#fff6dc'); }
    }
    sg.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- static layers
function mountainHeight(x) {
  return 78 - 48 * Math.exp(-(((x - 150) / 46) ** 2)) - 30 * Math.exp(-(((x - 262) / 48) ** 2)) - 16 * Math.exp(-(((x - 40) / 36) ** 2))
    - vn(x, 16, 1) * 8 - vn(x, 6, 2) * 2;
}
function drawFar(c) {
  const top = [];
  for (let x = -3; x <= W + 3; x++) top[x + 3] = mountainHeight(x);
  const at = x => top[Math.max(0, Math.min(top.length - 1, x + 3))];
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(at(x)), slope = at(x + 2) - at(x - 2);
    for (let y = y0; y < 100; y++) {
      const facet = Math.sin((x * 0.9 - y * 1.4) / 13 + vn(x, 11, 3) * 2.5) + slope * 0.4;
      const lit = facet < 0.1;
      const snow = y < 44 + vn(x, 9, 4) * 8 && y0 < 52 && y - y0 < 20;
      let col = snow ? (lit ? '#fff3e2' : '#c9c0e2') : (lit ? '#e9c09c' : '#9b87ac');
      if (!snow && y - y0 > 18 + vn(x, 7, 5) * 6) col = lit ? '#c7a0a2' : '#85779f';
      if (y > 78) col = mix(col, '#a6b3d2', Math.min(0.85, (y - 78) / 22));
      if (y === y0) col = snow ? '#ffffff' : li(col, 0.25);
      R(c, x, y, 1, 1, col);
    }
  }
  // soft green hills in front of the range
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(84 - 6 * Math.sin(x * 0.03 + 2) - 5 * vn(x, 18, 6));
    for (let y = y0; y < 100; y++) R(c, x, y, 1, 1, y === y0 ? '#9fd08a' : y - y0 < 3 ? '#7fbf7a' : '#69a873');
  }
}
function pine(c, x, base, h, light, dark, ol) {
  for (let i = 0; i < h; i++) {
    const tier = i % 4, w = Math.floor(i * 0.34) + (tier === 0 ? 0 : 1) - (tier === 3 ? 1 : 0), y = base - h + i;
    if (ol) R(c, x - w - 1, y, w * 2 + 3, 1, ol);
    R(c, x - w, y, w, 1, light); R(c, x, y, w + 1, 1, dark);
  }
  if (ol) R(c, x - 1, base - h - 1, 3, 1, ol);
  R(c, x, base, 1, 2, '#6b4636');
}
function drawBack(c) {
  for (let x = -4; x < W + 4; x += 6) pine(c, x + Math.round(hash(x, 1) * 3), 100, 11 + Math.round(hash(x, 2) * 8), '#5d9a72', '#467f62', '#335f4d');
}
function drawFront(c) {
  // meadow: flat cel bands
  for (let y = 98; y < 113; y++) R(c, 0, y, W, 1, y < 100 ? '#5f9e57' : y < 104 ? '#8fcf6a' : y < 110 ? '#7cbf5e' : '#69ad55');
  for (let x = 0; x < W; x += 1) { if (hash(x, 31) > 0.82) R(c, x, 103, 1, 1, '#a8de80'); if (hash(x, 32) > 0.9) R(c, x, 108, 1, 1, '#5d9c4c'); }
  for (let x = 2; x < W; x += 5) if (hash(x, 11) > 0.7) { R(c, x, 106, 1, 1, ['#f7d36b', '#f28fa8', '#ffffff', '#b59cf2'][Math.floor(hash(x, 12) * 4)]); R(c, x, 107, 1, 1, '#4f9447'); }
  // the bank: grass lip, warm earth bands, a few cel pebbles
  for (let x = 0; x < W; x++) {
    R(c, x, 112, 1, 1, '#4f9447'); if (hash(x, 13) > 0.55) R(c, x, 113, 1, 1, '#4f9447');
    R(c, x, 113 + (hash(x, 13) > 0.55 ? 1 : 0), 1, 2, '#d4956c');
    R(c, x, 115, 1, 2, '#b9785a'); R(c, x, 117, 1, 1, '#8f5644');
  }
  for (let x = 6; x < W; x += 13) { const px = x + Math.round(hash(x, 21) * 6); R(c, px, 115, 3, 2, '#c9c0b4'); R(c, px, 115, 2, 1, '#ebe5dc'); R(c, px + 2, 116, 1, 1, '#9b9389'); }
}

// ---------------------------------------------------------------- lights
const lights = [];
function light(x, y, w, h, col, always = false, halo = 0) { lights.push([x, y, w, h, col, always, halo]); }

// ---------------------------------------------------------------- buildings
function hut(c) {
  // your fishing hut, always there
  const x = 18, w = 30, h = 16, y = GY - h;
  box(c, x, y, w, h, '#c98b5a');
  for (let yy = y + 3; yy < GY - 1; yy += 3) R(c, x, yy, w - 2, 1, '#b57a4e');
  roof(c, x, y, w, 11, '#c9584a');
  chimney(c, x + 22, y - 3, 6, 0.05);
  windowAt(c, x + 4, y + 5, 5, 4);
  door(c, x + 18, GY - 8, 5, 8);
  R(c, x + 12, y + 4, 1, 3, '#4a2e24'); R(c, x + 11, y + 7, 3, 2, '#f2c94c'); light(x + 11, y + 7, 3, 2, '#ffd27a', false, 9);
  // nets drying on a pole
  R(c, x - 6, GY - 14, 1, 14, '#7a5240'); R(c, x - 9, GY - 13, 7, 6, 'rgba(240,232,210,.55)');
  for (let i = 0; i < 7; i += 2) R(c, x - 9 + i, GY - 13, 1, 6, 'rgba(120,90,70,.5)');
}
function smokehouse(c) {
  const x = 54, y = GY - 11;
  box(c, x, y, 12, 11, '#6e5a52'); roof(c, x, y, 12, 6, '#4f4650'); door(c, x + 4, GY - 6, 4, 6, '#3a2a24');
  chimney(c, x + 8, y - 2, 5, 0.12);
}
function garden(c) {
  const x0 = 70;
  for (let r = 0; r < 3; r++) {
    const y = 102 + r * 3;
    R(c, x0, y, 26, 2, '#8a5a40'); R(c, x0, y, 26, 1, '#a8704e');
    for (let i = 1; i < 26; i += 3) { R(c, x0 + i, y - 1, 1, 1, r === 1 ? '#f28a3a' : '#5fae4a'); R(c, x0 + i, y - 2, 1, 1, '#7fd05a'); }
  }
  R(c, x0 + 28, 96, 1, 12, '#7a5240'); R(c, x0 + 25, 99, 7, 1, '#7a5240');
  R(c, x0 + 26, 99, 5, 4, '#c94f45'); R(c, x0 + 27, 95, 3, 3, '#e8c48a'); R(c, x0 + 26, 94, 5, 1, '#8a6a3a');
}
function bakery(c) {
  const x = 100, w = 24, h = 17, y = GY - h;
  box(c, x, y, w, h, '#f1e2c4');
  R(c, x, y + 7, w - 2, 1, '#8a5a40'); R(c, x + 6, y, 1, h, '#8a5a40'); R(c, x + 16, y, 1, h, '#8a5a40');
  roof(c, x, y, w, 10, '#5d8fb0'); chimney(c, x + 4, y - 4, 6, 0.08);
  windowAt(c, x + 2, y + 2, 3, 3); windowAt(c, x + 18, y + 2, 3, 3);
  windowAt(c, x + 2, y + 9, 3, 4); door(c, x + 9, GY - 8, 5, 8, '#7a4a36');
  R(c, x + 17, y + 9, 5, 3, '#5a3a2a'); R(c, x + 18, y + 10, 3, 1, '#f2c98a');
}
function inn(c) {
  const x = 130, w = 32, h = 26, y = GY - h;
  box(c, x, y, w, h, '#efe0c0');
  for (const xx of [x, x + 10, x + 20, x + 30]) R(c, xx, y, 1, h, '#7a4a36');
  R(c, x, y + 12, w, 1, '#7a4a36'); R(c, x, y + 13, w, 1, '#c9b48e');
  roof(c, x, y, w, 13, '#4f8a5f'); chimney(c, x + 26, y - 6, 7, 0.07);
  for (const xx of [x + 3, x + 13, x + 23]) windowAt(c, xx, y + 3, 5, 5);
  windowAt(c, x + 3, y + 16, 5, 5); windowAt(c, x + 23, y + 16, 5, 5);
  door(c, x + 13, GY - 9, 6, 9, '#6b3f2a');
  R(c, x + w, y + 14, 6, 1, '#4a2e24'); R(c, x + w + 2, y + 15, 5, 4, '#4a2e24'); R(c, x + w + 3, y + 16, 3, 2, '#f2c94c');
  R(c, x - 3, y + 15, 2, 3, '#4a2e24'); light(x - 3, y + 15, 2, 3, '#ffd27a', false, 10);
}
function market(c) {
  const cols = [['#e0574b', '#fff1e0'], ['#f2c94c', '#fff1e0'], ['#4fa3a5', '#fff1e0']];
  for (let i = 0; i < 3; i++) {
    const x = 168 + i * 12;
    R(c, x + 1, GY - 11, 1, 11, '#7a5240'); R(c, x + 10, GY - 11, 1, 11, '#7a5240');
    R(c, x - 1, GY - 14, 14, 1, sh(cols[i][0], 0.5));
    for (let k = 0; k < 12; k++) R(c, x + k, GY - 13, 1, 3, Math.floor(k / 2) % 2 ? cols[i][1] : cols[i][0]);
    box(c, x + 1, GY - 5, 10, 5, '#a8704e');
    for (let k = 0; k < 4; k++) R(c, x + 2 + k * 2, GY - 6, 2, 1, ['#f28a3a', '#e0574b', '#9fd05a', '#f2c94c'][(k + i) % 4]);
  }
}
function mill(c) {
  const x = 208, y = GY - 22;
  box(c, x, y + 8, 18, 14, '#b9b0a2'); for (let yy = y + 11; yy < GY - 1; yy += 3) for (let xx = x + (yy % 2 ? 0 : 2); xx < x + 16; xx += 5) R(c, xx, yy, 3, 1, '#a39a8c');
  box(c, x + 1, y, 16, 8, '#c98b5a'); roof(c, x + 1, y, 16, 8, '#c9584a');
  windowAt(c, x + 6, y + 2, 4, 4); door(c, x + 3, GY - 7, 4, 7);
  const cx = x + 23, cy = GY - 6, r = 8, a = time * 1.2;
  for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) { const d = Math.hypot(xx, yy); if (d <= r && d > r - 1.6) R(c, cx + xx, cy + yy, 1, 1, '#5a3a2a'); }
  for (let k = 0; k < 8; k++) { const ang = a + k * Math.PI / 4; for (let t = 1; t < r; t++) R(c, cx + Math.cos(ang) * t, cy + Math.sin(ang) * t, 1, 1, t > r - 3 ? '#a8704e' : '#7a5240'); }
  R(c, cx - 1, cy - 1, 2, 2, '#3a2a24');
  if (Math.random() < 0.2) parts.push({ x: cx + 6, y: GY + 4, vx: 3, vy: -6, life: 0.5, col: '#d8f3f5' });
}
function townhall(c) {
  const x = 236, y = 56;
  box(c, x, y + 14, 12, 98 - y - 14, '#d9cbb2'); roof(c, x, y + 14, 12, 8, '#5d8fb0');
  R(c, x + 2, y + 2, 8, 1, '#5d8fb0'); R(c, x + 5, y - 6, 2, 8, '#5d8fb0'); R(c, x + 5, y - 8, 1, 2, '#f2c94c');
  box(c, x + 1, y + 3, 10, 3, '#d9cbb2');
  R(c, x + 3, y + 17, 6, 6, '#fff6dc'); R(c, x + 3, y + 17, 6, 1, '#4a2e24'); R(c, x + 6, y + 18, 1, 3, '#2b1d2a'); R(c, x + 6, y + 20, 2, 1, '#2b1d2a');
  windowAt(c, x + 4, y + 27, 4, 4);
}
let rocksImg = null;
function lighthouse(c) {
  const x = 366, base = GY + 2;
  if (!rocksImg) rocksImg = celBlobs(26, 12, [[8, 9, 7], [16, 10, 6], [13, 6, 5]], ['#d5cfc6', '#aaa297', '#7f786f'], '#4f4a44');
  c.drawImage(rocksImg, x - 9, base - 9);
  for (let i = 0; i < 50; i++) {
    const y = base - 6 - i, half = Math.round(5 - i * 0.05), band = Math.floor(i / 8) % 2;
    R(c, x - half - 1, y, 1, 1, INK); R(c, x + half + 1, y, 1, 1, INK);
    R(c, x - half, y, half, 1, band ? '#e0574b' : '#fff6e8'); R(c, x, y, half + 1, 1, band ? '#b94238' : '#e0d6c8');
  }
  const ty = base - 56;
  R(c, x - 5, ty, 11, 2, INK); R(c, x - 3, ty - 6, 7, 6, '#4a2e24'); R(c, x - 2, ty - 5, 5, 4, '#f2e29a');
  R(c, x - 3, ty - 9, 7, 3, '#e0574b'); R(c, x, ty - 10, 1, 1, '#e0574b');
  light(x - 2, ty - 5, 5, 4, '#fff1a8', false, 16);
  return { x, y: ty - 3 };
}
function castle(c) {
  const x = 276, base = 82, stone = '#c8bfb3';
  box(c, x, base - 14, 30, 14, stone);
  for (const tx of [x - 3, x + 12, x + 27]) { box(c, tx, base - 24, 7, 24, stone); for (let k = 0; k < 7; k += 2) R(c, tx + k, base - 26, 1, 2, stone); }
  R(c, x + 15, base - 33, 1, 8, '#4a2e24'); R(c, x + 16, base - 33, 5, 3, '#e0574b');
  windowAt(c, x + 2, base - 20, 2, 3); windowAt(c, x + 14, base - 19, 2, 3); windowAt(c, x + 29, base - 20, 2, 3); windowAt(c, x + 8, base - 9, 2, 3); windowAt(c, x + 20, base - 9, 2, 3);
}
function viaduct(c) {
  const y = 88;
  R(c, 300, y, W - 300, 3, '#b9a88f'); R(c, 300, y, W - 300, 1, '#d9cbb2'); R(c, 300, y + 3, W - 300, 1, '#8a7a66');
  for (let x = 302; x < W; x += 12) { R(c, x, y + 4, 3, 98 - y - 4, '#b9a88f'); R(c, x + 2, y + 4, 1, 98 - y - 4, '#8a7a66'); }
  const period = 26, t = (time % period) / period, tx = W + 10 - t * (W - 280 + 60);
  if (tx < W + 8 && tx > 260) {
    const ty = y - 6;
    box(c, tx, ty + 1, 9, 5, '#3f5a7a'); R(c, tx + 1, ty - 2, 2, 3, '#2b2f3a'); R(c, tx + 6, ty - 1, 3, 2, '#3f5a7a');
    for (let k = 1; k <= 3; k++) { box(c, tx + k * 11, ty + 1, 9, 5, k % 2 ? '#c9584a' : '#4f8a5f'); windowAt(c, tx + k * 11 + 2, ty + 2, 2, 2); windowAt(c, tx + k * 11 + 5, ty + 2, 2, 2); }
    if (Math.random() < 0.3) parts.push({ x: tx + 2, y: ty - 3, vx: 3, vy: -3, life: 2, smoke: 1 });
  }
}
function cottage(c, x, base, seed) {
  const roofs = ['#c9584a', '#5d8fb0', '#4f8a5f', '#a8704e'];
  const w = 10 + Math.round(hash(seed, 1) * 4), h = 7;
  box(c, x, base - h, w, h, hash(seed, 2) > 0.5 ? '#f1e2c4' : '#d9b08a');
  roof(c, x, base - h, w, 5, roofs[Math.floor(hash(seed, 3) * 4)]);
  windowAt(c, x + 2, base - 5, 2, 2, hash(seed, Math.floor(time / 20)) > 0.3);
}

// the fishmonger's stall, where you sell your catch
function fishmonger(c, S) {
  const x = STALL_X - 4;
  R(c, x + 1, GY - 13, 1, 13, '#7a5240'); R(c, x + 18, GY - 13, 1, 13, '#7a5240');
  R(c, x - 1, GY - 16, 22, 1, sh('#4fa3c5', 0.5));
  for (let k = 0; k < 20; k++) R(c, x + k, GY - 15, 1, 3, Math.floor(k / 2) % 2 ? '#fff6e8' : '#4fa3c5');
  box(c, x + 1, GY - 6, 18, 6, '#a8704e');
  R(c, x + 2, GY - 7, 16, 1, '#e6fbff');
  for (let k = 0; k < 4; k++) { R(c, x + 3 + k * 4, GY - 8, 3, 1, ['#c9d4dc', '#f2a8c8', '#9fd05a', '#ff9a7a'][k]); R(c, x + 6 + k * 4, GY - 9, 1, 1, '#c9d4dc'); }
  // the fishmonger herself, behind the counter
  sprite(c, x + 12, GY - 12, ['.hh.', '.ss.', 'cccc'], { h: '#8a5a40', s: '#f0c8a0', c: '#4fa3c5' });
  // sign with a fish
  R(c, x + 4, GY - 22, 12, 6, '#4a2e24'); R(c, x + 5, GY - 21, 10, 4, '#f1e2c4');
  R(c, x + 7, GY - 20, 5, 2, '#4fa3c5'); R(c, x + 12, GY - 21, 1, 4, '#4fa3c5');
  R(c, x + 9, GY - 16, 1, 1, '#4a2e24');
  light(x + 2, GY - 13, 16, 1, 'rgba(255,220,150,.5)', false, 8);
}
// what your upgrades look like
function gearOf(S) {
  const u = S.u;
  return {
    rod: u.bait6 ? '#e8b84a' : u.bait4 ? '#c9d0da' : u.bait2 ? '#3a3a44' : '#7a5240',
    tip: u.bait6 ? '#fff1a8' : u.bait4 ? '#ffffff' : u.bait2 ? '#5a5a66' : '#a8704e',
    glow: !!u.bait6,
    pack: !!(u.bag2 || u.bag3),
    cart: u.bag5 ? 'pony' : u.bag4 ? 'hand' : null,
    ride: u.walk3 ? 'pony' : u.walk2 ? 'bike' : null,
    net: !!u.fork_net, fly: !!u.fork_fly,
  };
}
// the basket, or a handcart / pony cart once you have one
function carrier(c, x, y, gear, n, dir) {
  if (gear.cart === 'pony') {
    box(c, x - 4, y - 7, 10, 4, '#a8704e'); wheel(c, x - 2, y - 2); wheel(c, x + 4, y - 2);
    if (n) { R(c, x - 3, y - 8, 2, 1, '#c9d4dc'); R(c, x + 1, y - 9, 2, 2, '#9fd05a'); R(c, x + 4, y - 8, 1, 1, '#f2a8c8'); }
    if (dir !== 0 && n !== null) pony(c, dir > 0 ? x + 8 : x - 15, y - 7, dir, Math.floor(time * 8) % 2);
  } else if (gear.cart === 'hand') {
    box(c, x - 2, y - 6, 8, 4, '#a8704e'); wheel(c, x + 2, y - 2); R(c, dir > 0 ? x + 6 : x - 4, y - 5, 3, 1, '#7a5240');
    if (n) { R(c, x - 1, y - 7, 2, 1, '#c9d4dc'); R(c, x + 2, y - 8, 1, 2, '#9fd05a'); }
  } else basket(c, x + 2, y - 4, n);
}
function wheel(c, x, y) { R(c, x - 1, y - 1, 3, 3, INK); R(c, x, y, 1, 1, '#c9b48e'); }
function pony(c, x, y, dir, step) {
  const rows = ['.......hh.', '......hhhe', 'bbbbbbbh..', 'bbbbbbbb..', step ? '.b.b..b.b.' : 'b..b.b..b.', step ? '.b.b..b.b.' : 'b..b.b..b.'];
  sprite(c, x, y, dir > 0 ? rows : rows.map(r => [...r].reverse().join('')), { b: '#b07a52', h: '#7a4a32', e: INK });
}
function bike(c, x, y, step) {
  for (const wx of [x, x + 7]) { R(c, wx - 1, y - 4, 4, 1, INK); R(c, wx - 1, y - 1, 4, 1, INK); R(c, wx - 2, y - 3, 1, 2, INK); R(c, wx + 3, y - 3, 1, 2, INK); }
  R(c, x + 1, y - 4, 7, 1, '#e0574b'); R(c, x + 4, y - 6, 1, 2, '#e0574b'); R(c, x + 3, y - 6, 3, 1, INK); R(c, x + 8, y - 6, 1, 2, '#c9d0da');
  R(c, x + 4 + (step ? 1 : -1), y - 3, 1, 2, '#3f4a6a');
}
function van(c, x, y, dir) {
  const rows = ['....wwwwwwwwww..', '...wwbbwwwwwwww.', '..wwwbbwwwwwwwww', '.wwwwwwwwwwwwwww', 'wwrrrrrrrrrrrrww', 'wwwwwwwwwwwwwwww', '..kk........kk..'];
  const pal = { w: '#f4efe6', b: '#8fc9d6', r: '#4fa3c5', k: INK };
  R(c, x - 1, y - 1, 18, 9, 'rgba(43,29,42,.35)');
  sprite(c, x, y, dir < 0 ? rows : rows.map(r => [...r].reverse().join('')), pal);
  light(dir < 0 ? x : x + 15, y + 3, 1, 1, '#fff1a8', false, 6);
}
// a wicker basket, with fish peeking out when it has some
function basket(c, x, y, n) {
  R(c, x - 1, y - 1, 7, 5, INK); R(c, x, y, 5, 3, '#c9a070'); R(c, x, y + 1, 5, 1, '#a8804e');
  if (n > 0) { R(c, x + 1, y - 1, 1, 1, '#c9d4dc'); if (n > 3) R(c, x + 3, y - 2, 1, 2, '#9fd05a'); if (n > 8) R(c, x + 2, y - 1, 1, 1, '#f2a8c8'); }
}

// ---------------------------------------------------------------- people
const PERSON = (shirt, hair) => ({ h: hair, s: '#f0c8a0', c: shirt, l: '#4a3a4a' });
const PERSON_ROWS = ['.hh.', '.ss.', 'cccc', '.cc.', '.l.l'];
function person(c, x, y, pal, step) { sprite(c, x, y, PERSON_ROWS.map((r, i) => (i === 4 && step ? '..l.' : r)), pal); }
const SHIRTS = ['#e0574b', '#4fa3a5', '#f2c94c', '#8a6bc8', '#5fae4a', '#d97aa0'];

// ---------------------------------------------------------------- water things
function rowboat(c, x, y, shirt) {
  R(c, x - 1, y + 1, 16, 1, INK);
  R(c, x, y, 14, 3, '#a8704e'); R(c, x, y, 14, 1, '#c98b5a'); R(c, x + 1, y + 3, 12, 1, INK);
  R(c, x + 2, y + 1, 10, 1, '#6b3f2a');
  person(c, x + 5, y - 5, PERSON(shirt, '#5a3a2a'), 0);
  R(c, x + 2, y - 1, 1, 1, '#c9a070'); R(c, x + 1, y + 1, 1, 2, '#c9a070'); R(c, x + 11, y - 1, 1, 1, '#c9a070'); R(c, x + 12, y + 1, 1, 2, '#c9a070');
}
function ferry(c, x, y) {
  R(c, x - 1, y + 4, 34, 1, INK);
  R(c, x, y, 32, 4, '#fff6e8'); R(c, x, y + 2, 32, 1, '#e0574b'); R(c, x + 1, y + 4, 30, 1, sh('#fff6e8', 0.4));
  box(c, x + 8, y - 5, 16, 5, '#f1e2c4'); for (let k = 0; k < 4; k++) windowAt(c, x + 10 + k * 3, y - 4, 2, 2, false);
  box(c, x + 20, y - 10, 3, 5, '#c9584a');
  if (Math.random() < 0.15) parts.push({ x: x + 21, y: y - 11, vx: 2, vy: -3, life: 2.4, smoke: 1, wat: 1 });
}
function jetty(c) {
  const x = 84;
  for (let y = HZ; y < 142; y += 2) { R(c, x - 1, y, 14, 2, INK); R(c, x, y, 12, 1, '#c98b5a'); R(c, x, y + 1, 12, 1, '#a8704e'); }
  for (const px of [x, x + 10]) R(c, px, 142, 2, 8, '#6b3f2a');
  R(c, x + 2, 138, 3, 2, '#5a6b7a');
}

// ---------------------------------------------------------------- sky things
function skyThings(c, S) {
  const h = (START_HOUR + S.clock / DAY_LEN * 24) % 24;
  const dayT = (h - 6) / 14;
  if (dayT > -0.05 && dayT < 1.05) {
    const x = 20 + dayT * (W - 40), y = 62 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 50;
    for (let yy = -5; yy <= 5; yy++) for (let xx = -5; xx <= 5; xx++) { const d = xx * xx + yy * yy; if (d <= 26) R(c, x + xx, y + yy, 1, 1, d > 17 ? '#ffd66b' : d > 6 ? '#ffe9a0' : '#fff6cf'); }
  }
  const nightT = ((h + 4) % 24) / 10;
  if (nightT >= 0 && nightT <= 1) {
    const x = 30 + nightT * (W - 60), y = 52 - Math.sin(nightT * Math.PI) * 38;
    for (let yy = -5; yy <= 5; yy++) for (let xx = -5; xx <= 5; xx++) if (xx * xx + yy * yy <= 25 && (xx - 2) ** 2 + (yy - 1) ** 2 > 12) R(c, x + xx, y + yy, 1, 1, xx < 0 ? '#fff6dc' : '#e9dfc0');
  }
}

// ---------------------------------------------------------------- per-frame land layer
function drawLand(S, p) {
  const b = S.b, total = Object.values(b).reduce((a, x) => a + x, 0);
  lights.length = 0;
  lg.clearRect(0, 0, W, HZ);
  for (const cl of clouds) lg.drawImage(cl.img, Math.round(((cl.x + time * cl.sp) % (W + 90)) - 80), cl.y);
  skyThings(lg, S);
  lg.drawImage(far, 0, 0);
  if (b.castle > 0) castle(lg);
  lg.drawImage(back, 0, 0);
  if (b.rail > 0) viaduct(lg);
  lg.drawImage(front, 0, 0);
  // the village grows: cottages on the meadow behind
  const spots = [[196, 101], [64, 100], [254, 101], [110, 99], [320, 100], [180, 99], [40, 99], [270, 99], [340, 101], [150, 99], [226, 99], [8, 100]];
  const nCot = Math.min(spots.length, Math.floor(Math.log2(1 + total) * 1.4));
  for (let i = 0; i < nCot; i++) cottage(lg, spots[i][0], spots[i][1], i + 1);
  if (b.hall > 0) townhall(lg);
  lg.drawImage(treeImg, 286 - 34, GY - 74);
  hut(lg);
  if (b.smoke > 0) smokehouse(lg);
  if (b.garden > 0) garden(lg);
  if (b.bakery > 0) bakery(lg);
  if (b.inn > 0) inn(lg);
  if (b.market > 0) market(lg);
  if (b.mill > 0) mill(lg);
  lightBeam = b.light > 0 ? lighthouse(lg) : null;
  fishmonger(lg, S);
  if (b.fest > 0) {
    const ys = x => 84 + Math.sin((x - 20) / 150 * Math.PI) * 6;
    for (let x = 22; x < 206; x++) R(lg, x, ys(x), 1, 1, '#4a2e24');
    for (let x = 26; x < 206; x += 7) light(x, ys(x) + 1, 1, 2, ['#ff8a6a', '#ffd27a', '#8fe0ff', '#b5ff8a'][(x / 7 | 0) % 4], true, 4);
  }
  // fishers on the bank
  const fishers = [[60, '#4fa3a5'], [196, '#e0574b'], [326, '#f2c94c']];
  rods = [];
  for (let i = 0; i < Math.min(3, b.rod); i++) {
    const [x, shirt] = fishers[i];
    sprite(lg, x, FEET - 4, ['.hh.', '.ss.', 'cccl', 'll..'], { h: '#7a5240', s: '#f0c8a0', c: shirt, l: '#4a3a4a' });
    R(lg, x + 4, FEET - 6, 1, 1, '#7a5240'); R(lg, x + 5, FEET - 8, 1, 2, '#7a5240'); R(lg, x + 6, FEET - 10, 1, 2, '#7a5240');
    rods.push([x + 6, FEET - 10, x + 14 + (i % 2) * 4, HZ + 8 + i * 3]);
  }
  // villagers wander once there is somewhere to go
  const want = b.bakery > 0 ? Math.min(6, 1 + Math.floor(Math.log2(1 + total))) : 0;
  while (walkers.length < want) walkers.push({ x: 40 + Math.random() * 230, d: Math.random() < 0.5 ? -1 : 1, s: 2.5 + Math.random() * 3, c: SHIRTS[walkers.length % SHIRTS.length] });
  walkers.length = want;
  for (const w of walkers) {
    w.x += w.d * w.s * dtNow; if (w.x < 30 || w.x > 300) w.d *= -1;
    person(lg, w.x, FEET - 5, PERSON(w.c, '#5a3a2a'), Math.floor(time * 5 + w.s) % 2);
  }
  // you: fishing by the hut, or off to the fishmonger with your gear
  const YOU = { h: '#3a2a24', s: '#f0c8a0', c: '#c9584a', l: '#3f4a6a' };
  const gear = gearOf(S), T = S.trip;
  const atHome = !T || T.van;
  if (atHome) {
    const yx = HOME_X, flick = cast.t > 0 ? 1 : 0;
    sprite(lg, yx, FEET - 6, ['.hhh.', '.sss.', 'cccc.', 'cccc.', '.l.l.', '.l.l.'], YOU);
    R(lg, yx, FEET - 7, 5, 1, '#e8b84a');
    if (gear.pack) R(lg, yx - 1, FEET - 4, 2, 3, '#7a5240');
    if (S.fight) {
      const shakeY = Math.round(Math.sin(time * 30));
      for (let k = 0; k < 9; k++) R(lg, yx + 4 + k, FEET - 4 - Math.round(k * 0.9 - k * k * 0.07) + (k > 5 ? shakeY : 0), 1, 1, k > 6 ? gear.tip : gear.rod);
      you = { tx: yx + 13, ty: FEET - 6 + shakeY };
    } else {
      for (let k = 0; k < 8; k++) R(lg, yx + 4 + k, FEET - 4 - k - (flick && k > 3 ? 2 : 0), 1, 1, k > 5 ? gear.tip : gear.rod);
      you = { tx: yx + 12, ty: FEET - 12 - flick * 2 };
    }
    if (gear.glow) light(yx + 10, FEET - 12, 2, 2, '#ffe27a', true, 6);
    carrier(lg, yx - 9, FEET, gear, S.bag.n, 1);
  }
  if (T) {
    const k = T.len ? 1 - T.t / T.len : 1;
    if (T.van) {
      // the van drives over from the stall, picks up, and drives back
      const goingHome = T.phase === 'go' && k < 0.5;
      const x = T.phase === 'go' ? (k < 0.5 ? STALL_X - (STALL_X - HOME_X - 14) * k * 2 : HOME_X + 14 + (STALL_X - HOME_X - 14) * (k - 0.5) * 2) : STALL_X - 4;
      van(lg, x, FEET - 9, goingHome ? -1 : 1);
    } else {
      const x = T.phase === 'go' ? HOME_X + (STALL_X - HOME_X) * k : T.phase === 'sell' ? STALL_X : STALL_X - (STALL_X - HOME_X) * k;
      const dir = T.phase === 'back' ? -1 : 1, step = T.phase === 'sell' ? 0 : Math.floor(time * 8) % 2;
      if (gear.ride === 'pony' && T.phase !== 'sell') { pony(lg, x - 3, FEET - 7, dir, step); sprite(lg, x, FEET - 12, ['.hhh.', '.sss.', 'cccc.', 'cccc.'], YOU); R(lg, x, FEET - 13, 5, 1, '#e8b84a'); }
      else if (gear.ride === 'bike' && T.phase !== 'sell') { bike(lg, x - 2, FEET, step); sprite(lg, x, FEET - 10, ['.hhh.', '.sss.', 'cccc.', 'cccc.', '.l.l.'], YOU); R(lg, x, FEET - 11, 5, 1, '#e8b84a'); }
      else { sprite(lg, x, FEET - 6, ['.hhh.', '.sss.', 'cccc.', 'cccc.', step ? '.l.l.' : '..ll.', step ? 'l...l' : '..ll.'], YOU); R(lg, x, FEET - 7, 5, 1, '#e8b84a'); }
      if (gear.pack && !gear.cart) R(lg, x + (dir > 0 ? -1 : 4), FEET - 4, 2, 3, '#7a5240');
      carrier(lg, dir > 0 ? x - 11 : x + 7, FEET, gear, T.phase === 'go' ? 1 : 0, dir);
      cast.bx = 0;
    }
    if (T.phase === 'sell' && Math.random() < 0.5) parts.push({ x: STALL_X + 4 + Math.random() * 8, y: FEET - 16, vx: (Math.random() - 0.5) * 10, vy: -12, life: 0.7, col: '#ffd24a' });
  }
  // smoke on land
  for (const q of parts) if (q.smoke && !q.wat) { lg.globalAlpha = Math.min(1, q.life * 0.6); const r = 1 + (3.2 - q.life) * 0.7; R(lg, q.x - r / 2, q.y - r / 2, r, r, '#efe9df'); }
  lg.globalAlpha = 1;
  // fireflies over the meadow at night
  if (p.dark > 0.5) for (let i = 0; i < 12; i++) {
    const fx = (hash(i, 7) * W + Math.sin(time * 0.7 + i) * 8 + W) % W, fy = 96 + hash(i, 8) * 12 + Math.sin(time * 1.3 + i * 2) * 3;
    if (Math.sin(time * 3 + i * 1.7) > 0.2) light(fx, fy, 1, 1, '#d9ff8a', true, 3);
  }
  // time of day tint, then the lights on top
  lg.globalCompositeOperation = 'source-atop';
  if (p.dark > 0) { lg.fillStyle = `rgba(22,26,70,${(p.dark * 0.6).toFixed(3)})`; lg.fillRect(0, 0, W, HZ); }
  if (p.warm > 0) { lg.fillStyle = `rgba(255,140,80,${(p.warm * 0.16).toFixed(3)})`; lg.fillRect(0, 0, W, HZ); }
  lg.globalCompositeOperation = 'source-over';
  const glow = Math.max(0.12, Math.min(1, p.dark * 1.3));
  for (const [x, y, w, h, col, always] of lights) { lg.globalAlpha = always ? 1 : glow; R(lg, x, y, w, h, col); }
  lg.globalAlpha = 1;
}

// ---------------------------------------------------------------- init
export function initScene(canvas) {
  cv = canvas; cv.width = W; cv.height = H;
  g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  [top, tg] = mk(W, HZ); [land, lg] = mk(W, HZ); [sky, sg] = mk(W, HZ);
  let c;
  [far, c] = mk(W, 100); drawFar(c);
  [back, c] = mk(W, HZ); drawBack(c);
  [front, c] = mk(W, HZ); drawFront(c);
  // the big tree, with a swing
  const canopy = celBlobs(70, 62, [[34, 30, 20], [16, 40, 13], [52, 40, 14], [26, 16, 12], [44, 18, 12], [34, 46, 13]], ['#9fd36a', '#6fb04e', '#468a42'], '#2f5f36');
  let tc; [treeImg, tc] = mk(70, 76);
  for (let y = 44; y < 76; y++) { const w = 7 + (y > 70 ? (y - 70) * 2 : 0); R(tc, 35 - w / 2 - 1, y, w + 2, 1, '#3a2620'); R(tc, 35 - w / 2, y, w / 2, 1, '#9a6a4e'); R(tc, 35, y, w / 2, 1, '#7a5240'); }
  tc.drawImage(canopy, 0, 0);
  R(tc, 14, 50, 1, 18, '#c9b48e'); R(tc, 22, 50, 1, 18, '#c9b48e'); R(tc, 12, 68, 13, 2, '#7a5240'); R(tc, 12, 68, 13, 1, '#a8704e');
  // clouds: flat cel puffs
  clouds = [0, 1, 2, 3].map(i => {
    const bl = [];
    for (let k = 0; k < 5; k++) bl.push([12 + k * 10 + hash(i, k) * 6, 14 - Math.sin(k / 4 * Math.PI) * 5 + hash(i, k + 9) * 2, 6 + Math.sin(k / 4 * Math.PI) * 5]);
    return { img: celBlobs(70, 24, bl, ['#ffffff', '#fff3e4', '#d9d4ea'], null), x: i * 110 + 10, y: 4 + i * 8 + (i % 2) * 5, sp: 1.2 + i * 0.5 };
  });
  lanterns = Array.from({ length: 10 }, (_, i) => ({ x: hash(i, 40) * W, y: HZ + 6 + hash(i, 41) * 40, s: 0.6 + hash(i, 42) }));
}

export function clickFx(col = '#c9d4dc', style = '') {
  cast.t = 0.5; cast.style = style; cast.st = 0.6;
  cast.bx = cast.fx || 96 + Math.random() * 120; cast.by = cast.fy || HZ + 8 + Math.random() * 30;
  for (let i = 0; i < 6; i++) parts.push({ x: cast.bx, y: cast.by, vx: (Math.random() - 0.5) * 16, vy: -8 - Math.random() * 8, life: 0.5, col: '#e6fbff', water: 1 });
  rings.push({ x: cast.bx + 1, y: cast.by + 2, t: 0, dur: 1, max: 14, flat: 0.3, col: '#e6fbff', a: 0.7 });
  if (style === 'net') for (let i = 0; i < 14; i++) parts.push({ x: cast.bx + (Math.random() - 0.5) * 20, y: cast.by, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 14, life: 0.6, col: '#e6fbff', water: 1 });
  arcs.push({ x0: cast.bx, y0: cast.by, x1: HOME_X - 5, y1: FEET - 6, t: 0, dur: 0.55, col });
  if (style === 'net') for (let i = 1; i < 4; i++) arcs.push({ x0: cast.bx + i * 4 - 8, y0: cast.by, x1: HOME_X - 5, y1: FEET - 6, t: -i * 0.06, dur: 0.55, col });
}

// ---------------------------------------------------------------- frame
let lastT = 0;
export function drawScene(S) {
  if (!cv) return;
  const now = performance.now() / 1000, dt = Math.min(0.1, now - lastT || 0.016); lastT = now; time += dt; dtNow = dt;
  const h = (START_HOUR + S.clock / DAY_LEN * 24) % 24, p = palette(h);
  dark = p.dark;
  const key = Math.round(h * 12);
  if (key !== skyKey) { skyKey = key; drawSky(p); }
  parts = parts.filter(q => (q.life -= dt) > 0);
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; if (!q.smoke) q.vy += 30 * dt; }
  cast.t = Math.max(0, cast.t - dt);

  drawLand(S, p);
  tg.drawImage(sky, 0, 0); tg.drawImage(land, 0, 0);
  g.drawImage(top, 0, 0);

  // the lake: a calm mirror image with flat cel bands of colour on top
  for (let y = HZ; y < H; y++) {
    const d = y - HZ, src = Math.max(0, HZ - 1 - Math.floor(d * 0.9));
    const off = Math.round(Math.sin(d * 0.5 + time * 1.2) * (d * 0.02));
    g.drawImage(top, 0, src, W, 1, off, y, W, 1);
  }
  const water = mix(mix('#4fb0c2', '#1c2c5a', p.dark), '#ff9a6a', p.warm * 0.25);
  g.globalAlpha = 0.5; R(g, 0, HZ, W, 18, water); g.globalAlpha = 0.62; R(g, 0, HZ + 18, W, 16, sh(water, 0.1)); g.globalAlpha = 0.72; R(g, 0, HZ + 34, W, H - HZ - 34, sh(water, 0.22)); g.globalAlpha = 1;
  for (let i = 0; i < 18; i++) {
    const y = HZ + 3 + Math.floor(hash(i, 60) * (H - HZ - 6)), x = (hash(i, 61) * W + time * (2 + hash(i, 62) * 3)) % (W + 20) - 10;
    g.globalAlpha = 0.35 + 0.25 * Math.sin(time + i); R(g, x, y, 4 + (i % 4) * 2, 1, li(water, 0.6));
  }
  g.globalAlpha = 1;

  // things on the water
  const b = S.b;
  if (b.jetty > 0) jetty(g);
  const boats = [[118, HZ + 10, '#4fa3a5'], [250, HZ + 16, '#f2c94c'], [176, HZ + 26, '#8a6bc8']];
  for (let i = 0; i < Math.min(3, b.boat); i++) { const [x, y, sc] = boats[i]; rowboat(g, x + Math.sin(time * 0.3 + i) * 6, y + Math.round(Math.sin(time * 1.4 + i)), sc); }
  if (b.ferry > 0) ferry(g, 40 + (Math.sin(time * 0.05) * 0.5 + 0.5) * 280, HZ + 34 + Math.round(Math.sin(time * 1.1)));
  for (const q of parts) if (q.smoke && q.wat) { g.globalAlpha = Math.min(1, q.life * 0.6); const r = 1 + (2.4 - q.life); R(g, q.x - r / 2, q.y - r / 2, r, r, '#efe9df'); }
  g.globalAlpha = 1;
  if (b.fest > 0 && p.dark > 0.3) for (const l of lanterns) {
    const x = (l.x + time * l.s) % W, y = l.y + Math.sin(time + l.x) * 0.8;
    R(g, x, y, 2, 2, '#ff9a5a'); R(g, x, y, 2, 1, '#ffd27a'); halo(x + 1, y + 1, 6, 'rgba(255,170,90,');
  }
  // fishing lines and bobbers
  for (const [x1, y1, x2, y2] of rods) { line(g, x1, y1, x2, y2, 'rgba(255,255,255,.55)'); R(g, x2, y2 + Math.round(Math.sin(time * 2 + x2)), 1, 2, '#e0574b'); }
  if (S.fight) {
    cast.bx = 0;
    const wild = S.fight.big ? 1 : 0.35;
    const fx = (cast.fx || FIGHT_X) + (Math.sin(time * 1.7) * 18 + Math.sin(time * 5.3) * 4) * wild, fy = (cast.fy || FIGHT_Y) + Math.sin(time * 2.3) * 3 * wild;
    taut(g, you.tx, you.ty, fx, fy);
    if (Math.random() < 0.6) parts.push({ x: fx + (Math.random() - 0.5) * 8, y: fy, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 18, life: 0.5, col: '#e6fbff', water: 1 });
    if (Math.random() < 0.08) rings.push({ x: fx, y: fy + 2, t: 0, dur: 0.9, max: 12, flat: 0.3, col: '#e6fbff', a: 0.8 });
    // now and then it leaps out of the water
    const leap = S.fight.big ? (time % 2.6) / 2.6 : 1;
    if (leap < 0.25) {
      const k = leap / 0.25, lx = fx + (k - 0.5) * 16, ly = fy - Math.sin(k * Math.PI) * 14;
      R(g, lx - 4, ly - 2, 9, 4, '#2b1d2a'); R(g, lx - 3, ly - 1, 7, 2, fightCol); R(g, lx + 4, ly - 3, 2, 6, '#2b1d2a');
    }
  }
  if (cast.bx) { const by = cast.by + Math.round(Math.sin(time * 3)); line(g, you.tx, you.ty, cast.bx, by, 'rgba(255,255,255,.6)'); R(g, cast.bx, by, 2, 2, '#e0574b'); R(g, cast.bx, by, 2, 1, '#fff6e8'); }
  if (cast.st > 0 && cast.bx) {
    cast.st -= dt;
    if (cast.style === 'net') { g.globalAlpha = Math.min(1, cast.st * 2); for (let i = -8; i <= 8; i += 3) { R(g, cast.bx + i, cast.by - 6, 1, 10, 'rgba(240,232,210,.7)'); R(g, cast.bx - 8, cast.by - 6 + (i + 8) / 1.7, 17, 1, 'rgba(240,232,210,.7)'); } g.globalAlpha = 1; }
    if (cast.style === 'fly') { const a = (0.6 - cast.st) * 10; for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2; R(g, cast.bx - 20 + Math.cos(t + a) * 10 + i, cast.by - 24 + Math.sin(t + a) * 6, 1, 1, 'rgba(255,255,255,.6)'); } }
  }
  for (const q of parts) if (!q.smoke) { g.globalAlpha = Math.min(1, q.life * 2); R(g, q.x, q.y, q.big ? 2 : 1, q.big ? 2 : 1, q.col); }
  // expanding rings: ripples on the water, poofs where something new appears
  rings = rings.filter(r => (r.t += dt) < r.dur);
  for (const r of rings) {
    const k = r.t / r.dur, rx = 2 + r.max * k, ry = rx * (r.flat || 1);
    g.globalAlpha = (1 - k) * (r.a || 0.8);
    for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2; R(g, r.x + Math.cos(t) * rx, r.y + Math.sin(t) * ry, 1, 1, r.col); }
  }
  g.globalAlpha = 1;

  arcs = arcs.filter(a => (a.t += dt) < a.dur);
  for (const a of arcs) {
    const k = a.t / a.dur, x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * 22;
    R(g, x - 1, y - 1, 5, 3, INK); R(g, x, y, 3, 1, a.col); R(g, x + 3, y - 1, 1, 3, a.col);
  }
  // soft glows at night: windows, lanterns, the lighthouse
  if (p.dark > 0.2) {
    for (const [x, y, w, hh, , , r] of lights) if (r) halo(x + w / 2, y + hh / 2, r, 'rgba(255,200,110,');
    if (lightBeam) {
      const a = Math.sin(time * 0.8);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.18 * p.dark;
      g.fillStyle = '#fff1a8'; g.beginPath(); g.moveTo(lightBeam.x, lightBeam.y); g.lineTo(lightBeam.x - 160, lightBeam.y - 20 + a * 30); g.lineTo(lightBeam.x - 160, lightBeam.y + 4 + a * 30); g.closePath(); g.fill();
      g.restore();
    }
  }
}
function halo(x, y, r, rgba) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, rgba + (0.45 * dark).toFixed(3) + ')'); gr.addColorStop(1, rgba + '0)');
  g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
}
function line(c, x1, y1, x2, y2, col) {
  const n = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
  c.fillStyle = col;
  for (let i = 0; i <= n; i++) { const t = i / n; c.fillRect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 3), 1, 1); }
}

// a sparkly poof where a newly bought building shows up
const SPOT = {
  rod: [62, 104], boat: [124, 130], jetty: [90, 124], smoke: [60, 94], garden: [84, 100], bakery: [112, 88], inn: [146, 80],
  market: [186, 98], mill: [222, 94], light: [366, 70], ferry: [200, 150], fest: [120, 84], hall: [242, 70], rail: [330, 84], castle: [290, 60],
};
export function poof(id, big = false) {
  const p = SPOT[id]; if (!p) return;
  const [x, y] = p;
  rings.push({ x, y, t: 0, dur: 0.8, max: big ? 26 : 16, flat: 0.8, col: '#fff3b0', a: 1 });
  for (let i = 0; i < (big ? 24 : 12); i++) {
    const a = Math.random() * Math.PI * 2, sp = 10 + Math.random() * 25;
    parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 10, life: 0.9, col: ['#fff3b0', '#ffd24a', '#ffffff', '#9fd05a'][i % 4], big: i % 3 === 0 });
  }
}

// a big bite starts: a big splash where the fish is
// something bites: pick where the fight happens; big bites splash hard in the middle of the lake
export function hookFx(big) {
  cast.fx = big ? FIGHT_X : 96 + Math.random() * 120;
  cast.fy = big ? FIGHT_Y : HZ + 8 + Math.random() * 30;
  rings.push({ x: cast.fx, y: cast.fy + 2, t: 0, dur: 0.8, max: 10, flat: 0.3, col: '#e6fbff', a: 0.8 });
  if (big) fightFx();
}
export function fightFx() {
  fightCol = '#8fb8c8';
  rings.push({ x: FIGHT_X, y: FIGHT_Y + 2, t: 0, dur: 1.2, max: 30, flat: 0.3, col: '#ffffff', a: 1 });
  for (let i = 0; i < 24; i++) parts.push({ x: FIGHT_X + (Math.random() - 0.5) * 10, y: FIGHT_Y, vx: (Math.random() - 0.5) * 50, vy: -15 - Math.random() * 30, life: 0.8, col: '#e6fbff', water: 1, big: i % 4 === 0 });
}
// a tight, nearly straight fishing line
function taut(c, x1, y1, x2, y2) {
  const n = Math.max(1, Math.abs(x2 - x1), Math.abs(y2 - y1));
  c.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i <= n; i++) { const t = i / n; c.fillRect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t + Math.sin(t * Math.PI) * 1.2), 1, 1); }
}
