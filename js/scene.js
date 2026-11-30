// The pixel-art scene: an office by a lake under the mountains. Drawn at a low
// resolution (W×H) and scaled up with crisp pixels. The sky follows the office
// clock, and every kind of building you buy adds something to the scene.
// Purely decorative: reads the state, never changes it.

export const W = 384, H = 168;
const HZ = 118;   // water line
const GY = 108;   // where things stand
const SKY_H = 100;

let cv, g, top, tg, land, lg, sky, sg, far, near;
let skyKey = '', time = 0;
let parts = [], interns = [];
const robot = { x: 128, tx: 128, sweep: 0, face: 1 };

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// ---------------------------------------------------------------- sky palette by hour
const KEYS = [
  [0, '#0a0f2c', '#283466', 1, 0],
  [4.5, '#0a0f2c', '#283466', 1, 0],
  [6, '#3b3f7c', '#f0a35e', 0.45, 1],
  [7.5, '#5ba7e8', '#d2ebf7', 0, 0.15],
  [17, '#5ba7e8', '#d2ebf7', 0, 0.1],
  [19, '#4b3b7c', '#f2895a', 0.4, 1],
  [20.5, '#0a0f2c', '#283466', 1, 0],
  [24, '#0a0f2c', '#283466', 1, 0],
];
function palette(h) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0] || 1);
  return { top: mix(a[1], b[1], t), bot: mix(a[2], b[2], t), dark: a[3] + (b[3] - a[3]) * t, warm: a[4] + (b[4] - a[4]) * t };
}

// ---------------------------------------------------------------- one-off layers
function drawSky(p) {
  // banded, dithered gradient like hand-made pixel skies
  const bands = 9;
  for (let y = 0; y < HZ; y++) {
    const t = Math.min(1, y / SKY_H) * (bands - 1);
    const b0 = Math.floor(t), f = t - b0;
    const c0 = mix(p.top, p.bot, b0 / (bands - 1)), c1 = mix(p.top, p.bot, Math.min(bands - 1, b0 + 1) / (bands - 1));
    R(sg, 0, y, W, 1, c0);
    if (f > 0.5) { sg.fillStyle = c1; for (let x = (y & 1); x < W; x += 2) sg.fillRect(x, y, 1, 1); }
  }
  if (p.dark > 0.3) {
    for (let i = 0; i < 90; i++) {
      const x = Math.floor(hash(i, 1) * W), y = Math.floor(hash(i, 2) * 70);
      sg.globalAlpha = Math.min(1, (p.dark - 0.3) * 1.6) * (0.4 + hash(i, 3) * 0.6);
      R(sg, x, y, 1, 1, hash(i, 4) > 0.85 ? '#ffe9b0' : '#ffffff');
    }
    sg.globalAlpha = 1;
  }
}

// smooth value noise, so shapes read as rock faces rather than per-pixel speckle
function vn(x, scale, seed) {
  const t = x / scale, i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f);
  return hash(i, seed) * (1 - u) + hash(i + 1, seed) * u;
}
function mountainHeight(x) {
  return 76 - 50 * Math.exp(-(((x - 150) / 46) ** 2)) - 28 * Math.exp(-(((x - 258) / 50) ** 2)) - 14 * Math.exp(-(((x - 40) / 38) ** 2))
    - vn(x, 14, 1) * 9 - vn(x, 5, 2) * 3;
}

function drawFar(c) {
  // the big range: warm sunlit faces, cool purple shadows, snow on the high peaks
  const top = [];
  for (let x = -3; x <= W + 3; x++) top[x + 3] = mountainHeight(x);
  const at = x => top[Math.max(0, Math.min(top.length - 1, x + 3))];
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(at(x));
    const slope = at(x + 2) - at(x - 2);         // negative: rising to the right, faces the light
    for (let y = y0; y < 100; y++) {
      const depth = y - y0;
      // diagonal facets: rock faces split into lit and shaded planes
      const facet = Math.sin((x * 0.9 - y * 1.4) / 11 + vn(x, 9, 3) * 3) + slope * 0.35;
      const lit = facet < 0.15;
      const snowLine = 42 + vn(x, 7, 4) * 9;
      let col;
      if (y < snowLine && y0 < 50 && depth < 22) col = lit ? (hash(x >> 1, y >> 1) > 0.12 ? '#f7e8c8' : '#ead1a9') : '#b9b0cc';
      else {
        col = lit ? '#dba375' : '#7b729f';
        if (lit && facet < -0.7) col = '#e8b884';
        if (!lit && facet > 1.1) col = '#665f8c';
        if (depth > 16 + vn(x, 6, 5) * 8) col = lit ? '#a5868f' : '#5f5b86';
      }
      if (y > 80) col = mix(col, '#8392b9', Math.min(1, (y - 80) / 20));
      R(c, x, y, 1, 1, col);
    }
  }
  // closer blue-green hills
  for (let x = 0; x < W; x++) {
    const y0 = Math.round(86 - 6 * Math.sin(x * 0.035 + 2) - 4 * vn(x, 12, 6));
    for (let y = y0; y < 100; y++) R(c, x, y, 1, 1, y - y0 < 2 ? '#4f8a7a' : (hash(x >> 1, y >> 1) > 0.85 ? '#3d6f6a' : '#355f5c'));
  }
}

function pine(c, x, base, h, dark, light, shade) {
  for (let i = 0; i < h; i++) {
    const tier = i % 4, w = Math.floor(i * 0.32) + (tier === 0 ? 0 : 1) - (tier === 3 ? 1 : 0);
    const y = base - h + i;
    R(c, x - w, y, w, 1, light);
    R(c, x, y, w + 1, 1, dark);
    if (shade && i > 2 && hash(x, y) > 0.6) R(c, x + w, y, 1, 1, shade);
  }
  R(c, x, base, 1, 2, '#3b2a22');
}

function drawNear(c) {
  // back row of pines
  for (let x = -4; x < W + 4; x += 5) pine(c, x + Math.round(hash(x, 1) * 3), 99, 12 + Math.round(hash(x, 2) * 9), '#1b3d36', '#245049', null);
  // meadow
  for (let y = 96; y < 112; y++) for (let x = 0; x < W; x++) {
    const n = hash(x, y), patch = Math.sin(x * 0.05 + y * 0.3) + Math.sin(x * 0.013) > 0.6;
    let col = patch ? '#6fbf4a' : '#58a63e';
    if (y < 99) col = '#3e7f3a';
    if (n > 0.93) col = '#8fd45e'; else if (n < 0.06) col = '#3f8434';
    R(c, x, y, 1, 1, col);
  }
  // front pines at the edges, small round bushes
  for (const x of [6, 14, 362, 374, 381]) pine(c, x, 104, 22 + Math.round(hash(x, 7) * 8), '#1f4f37', '#2f6b45', '#173d2b');
  for (const x of [150, 236, 292]) pine(c, x, 106, 13, '#2a6a3e', '#4a944c', null);
  for (let x = 0; x < W; x += 3) if (hash(x, 11) > 0.8) R(c, x, 106, 1, 1, hash(x, 12) > 0.5 ? '#f1d37a' : '#e88a8a');
  // grass lip and the earth bank
  for (let x = 0; x < W; x++) {
    R(c, x, 111, 1, 1, '#4f9a3a');
    if (hash(x, 13) > 0.6) R(c, x, 110, 1, 1, '#5fae42');
    for (let y = 112; y < HZ; y++) {
      const n = hash(x, y);
      R(c, x, y, 1, 1, n > 0.85 ? '#b06b4c' : n < 0.12 ? '#6b3a2c' : (y === 112 ? '#7a4a34' : '#8c5240'));
    }
  }
}

function cloudSprite(seed) {
  const [c, x] = mk(72, 26);
  const blobs = [];
  for (let i = 0; i < 7; i++) blobs.push([10 + hash(seed, i) * 50, 12 + hash(seed, i + 9) * 6, 6 + hash(seed, i + 19) * 7]);
  for (let py = 0; py < 26; py++) for (let px = 0; px < 72; px++) {
    let inside = false, lightSide = 0;
    for (const [bx, by, r] of blobs) { const d = (px - bx) ** 2 + (py - by) ** 2; if (d < r * r) { inside = true; lightSide = Math.max(lightSide, (by - py) / r); } }
    if (!inside || py > 21) continue;
    const col = py > 17 ? '#c6b9b2' : lightSide > 0.45 ? '#fff8e8' : lightSide > 0.05 ? '#f0e2cc' : '#d9c9bb';
    R(x, px, py, 1, 1, col);
  }
  return c;
}

// ---------------------------------------------------------------- props
const lights = [];
const light = (x, y, w, h, col, always = false) => lights.push([x, y, w, h, col, always]);

function mainOffice(c, S, p, total) {
  const floors = 1 + Math.min(5, Math.floor(Math.log10(1 + total) * 2));
  const x0 = 22, w = 88, fh = 13, yTop = GY - floors * fh;
  for (let f = 0; f < floors; f++) {
    const y = GY - (f + 1) * fh;
    R(c, x0, y, w, fh, '#a8674a');
    for (let yy = y + 2; yy < y + fh; yy += 3) R(c, x0, yy, w, 1, '#8f5540');
    R(c, x0, y + fh - 1, w, 1, '#6e3e2e');
    for (let k = 0; k < 6; k++) {
      if (f === 0 && (k === 2 || k === 3)) continue;
      const wx = x0 + 5 + k * 14, wy = y + 3;
      R(c, wx - 1, wy - 1, 8, 8, '#5a3326');
      R(c, wx, wy, 6, 6, '#2b3550');
      R(c, wx, wy, 2, 2, '#8fb8d8');
      const on = hash(k + f * 7, Math.floor(time / 9 + k * f)) > 0.35 - S.b.macro * 0.01;
      if (on) light(wx, wy, 6, 6, S.b.macro > 0 && (k + f) % 3 === 0 ? '#7ff0a8' : '#ffd97a');
    }
  }
  // door and sign
  R(c, x0 + 36, GY - 12, 16, 12, '#5a3326');
  R(c, x0 + 38, GY - 10, 12, 10, '#3a2a24');
  R(c, x0 + 43, GY - 6, 2, 1, '#e0c070');
  R(c, x0 + 34, GY - fh - 1, 20, 5, '#3a2a24');
  R(c, x0 + 36, GY - fh, 16, 3, '#e8d9b0');
  light(x0 + 38, GY - 10, 12, 10, 'rgba(255,200,110,.35)');
  // gable roof
  const rh = 15;
  for (let i = 0; i < rh; i++) {
    const half = Math.round((w / 2 + 4) * (i + 1) / rh), y = yTop - rh + i, cx = x0 + w / 2;
    R(c, cx - half, y, half, 1, i % 3 === 0 ? '#3a3b44' : '#55565f');
    R(c, cx, y, half, 1, i % 3 === 0 ? '#2e2f37' : '#44454d');
  }
  return { yTop: yTop - rh, x0, w };
}

function sprite(c, x, y, rows, pal) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') R(c, x + i, y + j, 1, 1, pal[r[i]]); });
}
const ROBOT = ['....a....', '....b....', '..bbbbb..', '.bccccdb.', '.bceceeb.', '.bccccdb.', '.bbbbbbb.', '.fbbbbbf.', '..g...g..'];
const INTERN = ['.aa.', 'abba', 'aaaa', '.c.c'];

function drawProps(c, S, p) {
  const b = S.b, total = Object.values(b).reduce((a, x) => a + x, 0);
  lights.length = 0;
  // background: subsidiaries skyline and the stock tower, behind the forest line
  const towers = [[156, 22], [170, 30], [184, 18], [226, 26], [240, 34], [258, 20], [274, 28], [300, 24], [314, 32], [134, 16], [206, 14], [328, 20]];
  for (let i = 0; i < Math.min(towers.length, b.sub); i++) {
    const [x, h] = towers[i];
    R(c, x, 99 - h, 10, h, '#5b6688'); R(c, x + 7, 99 - h, 3, h, '#4a5374');
    for (let yy = 101 - h; yy < 96; yy += 3) for (let xx = x + 2; xx < x + 8; xx += 3) if (hash(xx, yy + i) > 0.45) light(xx, yy, 1, 1, '#ffd97a');
  }
  if (b.stock > 0) {
    R(c, 198, 34, 14, 66, '#7f9cc4'); R(c, 207, 34, 5, 66, '#6683ad'); R(c, 203, 28, 4, 6, '#9fb8dc'); R(c, 204, 22, 2, 6, '#c9d4ea');
    for (let yy = 38; yy < 96; yy += 4) R(c, 199, yy, 12, 1, '#9fb8dc');
    const off = Math.floor(time * 6) % 14;
    for (let i = 0; i < 14; i++) light(198 + i, 44, 1, 2, (i + off) % 4 < 2 ? '#6fe08a' : '#ff6b6b', true);
  }
  return total;
}

function drawGround(c, S, p, total) {
  const b = S.b;
  const office = mainOffice(c, S, p, total);
  // radio mast for the call centre
  if (b.callc > 0) {
    const mx = office.x0 + office.w - 12, my = office.yTop + 6;
    R(c, mx, my - 22, 1, 22, '#c9cdd6'); R(c, mx - 2, my - 16, 5, 1, '#c9cdd6'); R(c, mx - 3, my - 9, 7, 1, '#c9cdd6');
    if (Math.floor(time * 2) % 2) light(mx, my - 23, 1, 1, '#ff4b4b', true);
    const ph = (time * 0.8) % 1;
    for (let k = 0; k < 2; k++) { const r = 3 + ((ph + k / 2) % 1) * 10; light(mx + r, my - 22, 1, 3, `rgba(170,220,255,${(1 - ((ph + k / 2) % 1)) * 0.8})`, true); }
  }
  // spare mop and bucket
  if (b.mop > 0) { R(c, 113, GY - 5, 6, 5, '#7c8794'); R(c, 113, GY - 5, 6, 1, '#a3adb8'); R(c, 120, GY - 18, 1, 16, '#a37b52'); R(c, 118, GY - 3, 5, 3, '#d9d9d9'); }
  // billboard
  if (b.mkt > 0) {
    R(c, 156, 82, 1, GY - 82, '#5a4a3a'); R(c, 174, 82, 1, GY - 82, '#5a4a3a');
    R(c, 151, 70, 28, 14, '#3a2a24');
    const ad = Math.floor(time / 4) % 3, cols = [['#f2c94c', '#e0544b'], ['#8fb3ff', '#ffffff'], ['#7fc8a0', '#2a5e45']][ad];
    R(c, 152, 71, 26, 12, cols[0]);
    sprite(c, 155, 73, ['bbb.b.b.b.b', 'b.b.b.b.b.b', 'bbb.b.b..b.', 'b.b.b.b..b.', 'bbb..b...b.'].map(r => r), { b: cols[1] });
    light(151, 69, 28, 1, 'rgba(255,240,200,.6)');
  }
  // coffee kiosk
  if (b.coffee > 0) {
    R(c, 183, GY - 10, 20, 10, '#7a4a2e'); R(c, 183, GY - 10, 20, 1, '#9a6a44');
    R(c, 184, GY - 22, 1, 12, '#c9cdd6'); R(c, 201, GY - 22, 1, 12, '#c9cdd6');
    for (let i = 0; i < 22; i++) R(c, 182 + i, GY - 24, 1, 3, Math.floor(i / 3) % 2 ? '#ffffff' : '#e0544b');
    R(c, 190, GY - 8, 6, 4, '#e8e1d5');
    light(186, GY - 18, 14, 1, 'rgba(255,220,150,.55)');
    if (Math.random() < 0.06) parts.push({ x: 193, y: GY - 26, vx: (Math.random() - .5) * 2, vy: -5, life: 1.6, col: '#e9edf2' });
  }
  // print shed with flying paper
  if (b.printer > 0) {
    R(c, 208, GY - 15, 20, 15, '#8a5a3a'); for (let yy = GY - 13; yy < GY; yy += 3) R(c, 208, yy, 20, 1, '#704630');
    for (let i = 0; i < 6; i++) R(c, 206 + i * 0, GY - 19 + i, 24 - i * 0, 1, i < 2 ? '#4a4a52' : '#55565f');
    R(c, 213, GY - 10, 6, 5, '#2b3550'); light(213, GY - 10, 6, 5, '#ffd97a');
    R(c, 222, GY - 6, 6, 6, '#f1f1f1'); R(c, 222, GY - 6, 6, 1, '#ffffff');
    if (Math.random() < 0.03 + Math.min(0.1, b.printer * 0.004)) parts.push({ x: 225, y: GY - 8, vx: 6 + Math.random() * 6, vy: -6 - Math.random() * 4, life: 3, col: '#ffffff', paper: 1 });
  }
  // server hut
  if (b.server > 0) {
    R(c, 232, GY - 16, 16, 16, '#6b7280'); R(c, 232, GY - 16, 16, 1, '#9aa1ad'); R(c, 240, GY - 16, 1, 16, '#5a606c');
    R(c, 234, GY - 13, 4, 3, '#3a3f4a');
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if (hash(i + j * 5, Math.floor(time * 3)) > 0.4) light(243 + j * 2, GY - 13 + i * 3, 1, 1, j ? '#f2c94c' : '#6fe08a', true);
  }
  // IT block (glass), with the board's helicopter on the roof
  if (b.it > 0) {
    const h = 40 + Math.min(20, b.it);
    R(c, 252, GY - h, 30, h, '#3f5f8a'); R(c, 274, GY - h, 8, h, '#334e74'); R(c, 252, GY - h, 30, 2, '#5a7fb0');
    for (let yy = GY - h + 4; yy < GY - 4; yy += 5) for (let xx = 255; xx < 280; xx += 5) {
      R(c, xx, yy, 3, 3, '#8fb3ff');
      if (hash(xx, yy + Math.floor(time / 11)) > 0.45) light(xx, yy, 3, 3, '#9fe6ff');
    }
    R(c, 262, GY - 8, 8, 8, '#22324c');
    if (b.board > 0) {
      const hy = GY - h - 6;
      R(c, 258, GY - h - 1, 18, 1, '#e8e8e8');
      sprite(c, 259, hy, ['....bbbb.....', '.bbbbbbbbbbb.', 'cccbddbbb....', '...bbbbb.....', '..e.....e....'], { b: '#2d2f3a', c: '#2d2f3a', d: '#8fb3ff', e: '#9aa1ad' });
      const rot = Math.floor(time * 10) % 2;
      R(c, 256 + rot * 2, hy - 1, 16, 1, '#4a4a52');
    }
  } else if (b.board > 0) {
    const hx = 60 + ((time * 8) % 300), hy = 30 + Math.sin(time) * 3;
    sprite(c, hx, hy, ['....bbbb.....', '.bbbbbbbbbbb.', 'cccbddbbb....', '...bbbbb.....'], { b: '#2d2f3a', c: '#2d2f3a', d: '#8fb3ff' });
    R(c, hx - 2, hy - 1, 16, 1, '#4a4a52');
  }
  // courthouse for legal
  if (b.legal > 0) {
    R(c, 286, GY - 22, 26, 22, '#d8cfb8'); R(c, 284, GY - 2, 30, 2, '#bfb39a');
    for (let i = 0; i < 4; i++) { R(c, 288 + i * 6, GY - 19, 3, 17, '#f1ead6'); R(c, 290 + i * 6, GY - 19, 1, 17, '#bfb39a'); }
    for (let i = 0; i < 8; i++) R(c, 285 + i * 2, GY - 23 - i, 28 - i * 4, 1, i % 2 ? '#e7dfc8' : '#c9bfa6');
  }
  // the big tree
  c.drawImage(treeImg, 338 - 45, GY - 90);
}

function tree(c, cx, base) {
  for (let y = base - 30; y < base; y++) {
    const w = 8 + (y > base - 5 ? (y - (base - 5)) * 2 : 0);
    for (let x = cx - w / 2; x < cx + w / 2; x++) R(c, x, y, 1, 1, x < cx - 1 ? '#7a5240' : hash(x, y) > 0.7 ? '#5a3a2e' : '#6b4636');
  }
  const blobs = [[cx, base - 52, 24], [cx - 20, base - 40, 16], [cx + 20, base - 42, 17], [cx - 8, base - 66, 15], [cx + 12, base - 62, 15], [cx, base - 36, 15]];
  for (let y = base - 84; y < base - 22; y++) for (let x = cx - 40; x < cx + 40; x++) {
    let best = -1;
    for (const [bx, by, r] of blobs) { const d = Math.hypot(x - bx, y - by); if (d < r) best = Math.max(best, ((by - y) - (x - bx) * 0.6) / r); }
    if (best < -0.99) continue;
    const n = hash(x, y), clump = hash(Math.floor(x / 4), Math.floor(y / 3));
    let col = best > 0.55 ? '#6fb04e' : best > 0.15 ? '#4e9442' : best > -0.3 ? '#357a3a' : '#25592e';
    if (n > 0.85 && best > -0.3) col = '#8fca5e';
    if (clump > 0.82) col = mix(col, '#1d4a28', 0.5);
    R(c, x, y, 1, 1, col);
  }
}

function drawSkyThings(c, S, p) {
  // sun and moon on an arc
  const h = (22 + S.clock / 600 * 24) % 24;
  const dayT = (h - 6) / 14;
  if (dayT > -0.05 && dayT < 1.05) {
    const x = 20 + dayT * (W - 40), y = 60 - Math.sin(Math.max(0, Math.min(1, dayT)) * Math.PI) * 48;
    for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) if (xx * xx + yy * yy <= 17) R(c, x + xx, y + yy, 1, 1, xx * xx + yy * yy > 9 ? '#ffd66b' : '#fff1b8');
  }
  const nightT = ((h + 4) % 24) / 10;
  if (nightT >= 0 && nightT <= 1) {
    const x = 30 + nightT * (W - 60), y = 50 - Math.sin(nightT * Math.PI) * 36;
    for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) if (xx * xx + yy * yy <= 16 && (xx - 2) ** 2 + (yy - 1) ** 2 > 9) R(c, x + xx, y + yy, 1, 1, '#f4f1d0');
  }
  // orbital data centre: a little station that catches the light
  if (S.b.orbit > 0) {
    const x = 92, y = 18;
    R(c, x, y, 14, 1, '#c9d4ea'); R(c, x + 6, y - 3, 2, 7, '#c9d4ea'); R(c, x - 4, y - 1, 4, 3, '#8fb3ff'); R(c, x + 14, y - 1, 4, 3, '#8fb3ff');
    light(x + 6, y, 2, 1, '#ffffff', true);
  }
  // satellites crossing
  for (let i = 0; i < Math.min(3, S.b.sat); i++) {
    const x = ((time * (6 + i * 3) + i * 140) % (W + 20)) - 10, y = 12 + i * 9;
    R(c, x, y, 1, 1, '#d9e2f2'); R(c, x - 2, y, 1, 1, '#8fb3ff'); R(c, x + 2, y, 1, 1, '#8fb3ff');
    if (Math.floor(time * 2 + i) % 2) light(x, y, 1, 1, '#ffffff', true);
  }
}

// ---------------------------------------------------------------- per-frame
let clouds = [], treeImg;
export function initScene(canvas) {
  let tc; [treeImg, tc] = mk(90, 90); tree(tc, 45, 90);
  cv = canvas; cv.width = W; cv.height = H;
  g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  [top, tg] = mk(W, HZ); [land, lg] = mk(W, HZ); [sky, sg] = mk(W, HZ);
  let fc; [far, fc] = mk(W, 100); drawFar(fc);
  let nc; [near, nc] = mk(W, HZ); drawNear(nc);
  clouds = [0, 1, 2, 3].map(i => ({ img: cloudSprite(i + 3), x: i * 110 + 20, y: 6 + i * 9 + (i % 2) * 6, sp: 1.5 + i * 0.6 }));
}

export function clickFx() {
  robot.sweep = 0.3;
  for (let i = 0; i < 4; i++) parts.push({ x: robot.x + 4 + (Math.random() - 0.5) * 8, y: GY - 2, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 8, life: 0.6, col: Math.random() < 0.5 ? '#c9b8a0' : '#9a8a7a' });
}

let lastT = 0;
export function drawScene(S) {
  if (!cv) return;
  const now = performance.now() / 1000, dt = Math.min(0.1, now - lastT || 0.016); lastT = now; time += dt;
  const h = (22 + S.clock / 600 * 24) % 24, p = palette(h);
  const key = Math.round(h * 12);
  if (key !== skyKey) { skyKey = key; drawSky(p); }

  // land layer (everything that is lit by the sun), then darken it for the time of day
  lg.clearRect(0, 0, W, HZ);
  for (const cl of clouds) { const x = ((cl.x + time * cl.sp) % (W + 90)) - 80; lg.drawImage(cl.img, Math.round(x), cl.y); }
  drawSkyThings(lg, S, p);
  lg.drawImage(far, 0, 0);
  const total = drawProps(lg, S, p);
  lg.drawImage(near, 0, 0);
  drawGround(lg, S, p, total);

  // interns wander about
  const want = Math.min(8, S.b.intern);
  while (interns.length < want) interns.push({ x: 120 + Math.random() * 150, d: Math.random() < 0.5 ? -1 : 1, s: 3 + Math.random() * 4 });
  interns.length = want;
  for (const it of interns) {
    it.x += it.d * it.s * dt;
    if (it.x < 118 || it.x > 300) it.d *= -1;
    sprite(lg, it.x, GY - 4 - (Math.floor(time * 6 + it.s) % 2), INTERN, { a: '#b8c2d6', b: '#182032', c: '#3a3f4a' });
  }
  // Unit 7
  if (Math.abs(robot.x - robot.tx) < 1 && Math.random() < 0.01) robot.tx = 120 + Math.random() * 36;
  robot.face = robot.tx > robot.x ? 1 : robot.tx < robot.x ? -1 : robot.face;
  robot.x += Math.sign(robot.tx - robot.x) * Math.min(Math.abs(robot.tx - robot.x), 10 * dt);
  robot.sweep = Math.max(0, robot.sweep - dt);
  const ry = GY - 9 - (robot.sweep > 0 ? 1 : 0);
  sprite(lg, robot.x, ry, ROBOT, { a: '#f2c94c', b: '#9fb0d0', c: '#182032', d: '#182032', e: '#7fe0ff', f: '#7a8aa8', g: '#3a3f4a' });
  const mopX = robot.x + (robot.face > 0 ? 9 : -2) + (robot.sweep > 0 ? Math.round(Math.sin(time * 40) * 2) : 0);
  R(lg, mopX, ry + 2, 1, 7, '#a37b52'); R(lg, mopX - 1, GY - 1, 3, 1, '#d9d9d9');

  // particles
  parts = parts.filter(q => (q.life -= dt) > 0);
  for (const q of parts) {
    q.x += q.vx * dt; q.y += q.vy * dt; if (!q.paper) q.vy += 20 * dt; else q.vx *= 0.99;
    lg.globalAlpha = Math.min(1, q.life * 2); R(lg, q.x, q.y, q.paper ? 2 : 1, 1, q.col);
  }
  lg.globalAlpha = 1;

  // time of day
  lg.globalCompositeOperation = 'source-atop';
  if (p.dark > 0) { lg.fillStyle = `rgba(14,18,58,${(p.dark * 0.66).toFixed(3)})`; lg.fillRect(0, 0, W, HZ); }
  if (p.warm > 0) { lg.fillStyle = `rgba(255,130,60,${(p.warm * 0.2).toFixed(3)})`; lg.fillRect(0, 0, W, HZ); }
  lg.globalCompositeOperation = 'source-over';
  // lights glow through the dark
  const glow = Math.max(0.15, p.dark);
  for (const [x, y, w, hh, col, always] of lights) {
    lg.globalAlpha = always ? 1 : glow;
    R(lg, x, y, w, hh, col);
  }
  lg.globalAlpha = 1;

  tg.drawImage(sky, 0, 0);
  tg.drawImage(land, 0, 0);
  g.drawImage(top, 0, 0);

  // the lake: a rippling mirror image
  for (let y = HZ; y < H; y++) {
    const d = y - HZ, src = Math.max(0, HZ - 1 - d);
    const off = Math.round(Math.sin(d * 0.55 + time * 1.4) * (0.2 + d * 0.022));
    g.drawImage(top, 0, src, W, 1, off, y, W, 1);
  }
  const wg = g.createLinearGradient(0, HZ, 0, H);
  wg.addColorStop(0, `rgba(30,50,70,${0.25 + p.dark * 0.2})`); wg.addColorStop(1, `rgba(10,20,40,${0.5 + p.dark * 0.25})`);
  g.fillStyle = wg; g.fillRect(0, HZ, W, H - HZ);
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(hash(i, Math.floor(time * 1.5)) * W), y = HZ + 2 + Math.floor(hash(i + 50, Math.floor(time * 1.5)) * (H - HZ - 4));
    g.globalAlpha = 0.5; R(g, x, y, 2 + (i % 3), 1, '#dfe8f2');
  }
  g.globalAlpha = 1;
}
