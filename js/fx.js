// Juice: DOM effects layered over the game (pops, bursts, banners, shakes).
// Nothing here changes the game state.

const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = () => document.body;

function el(cls, html, x, y) {
  const e = document.createElement('div');
  e.className = cls; e.innerHTML = html;
  e.style.left = x + 'px'; e.style.top = y + 'px';
  layer().appendChild(e);
  return e;
}
const gone = (e, ms) => setTimeout(() => e.remove(), ms);

// a burst of little things flying out from a point
export function burst(x, y, { n = 10, chars = ['✦'], colors = ['#ffe08a'], spread = 70, up = 40, size = 14, life = 900 } = {}) {
  if (reduced()) n = Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, d = spread * (0.4 + Math.random() * 0.6);
    const e = el('fxp', chars[i % chars.length], x, y);
    e.style.color = colors[i % colors.length];
    e.style.fontSize = (size * (0.7 + Math.random() * 0.6)) + 'px';
    e.style.setProperty('--dx', Math.cos(a) * d + 'px');
    e.style.setProperty('--dy', (Math.sin(a) * d - up) + 'px');
    e.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
    e.style.animationDuration = life + 'ms';
    gone(e, life + 50);
  }
}

// text that pops up; tiers: '' (plain), rare (wobble), epic (wave + sparkles), legend (rainbow)
export function fancyPop(x, y, text, tier = '') {
  const letters = tier === 'epic' || tier === 'legend'
    ? [...text].map((c, i) => `<span style="animation-delay:${i * 45}ms">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('')
    : esc(text);
  const e = el('fpop ' + tier, letters, x, y);
  gone(e, tier === 'legend' ? 2200 : tier === 'epic' ? 1600 : 1100);
  if (tier === 'epic') burst(x, y, { n: 10, chars: ['✦', '✧', '⋆'], colors: ['#8fe0ff', '#ffffff', '#c9b0ff'], spread: 60, up: 30 });
  if (tier === 'legend') burst(x, y, { n: 24, chars: ['✦', '★', '✧', '◆'], colors: ['#ffd24a', '#ff8ad0', '#8fe0ff', '#9fff8a'], spread: 120, up: 60, size: 18, life: 1400 });
}

// the big sale number shooting out of the stall
export function salePop(x, y, text, big = true) {
  const e = el('salepop' + (big ? '' : ' small'), `<span class="coin">🪙</span>${esc(text)}`, x, y);
  gone(e, 1800);
  burst(x, y + 10, { n: big ? 14 : 6, chars: ['🪙', '✦'], colors: ['#ffd24a', '#fff3b0'], spread: big ? 90 : 50, up: 50, size: big ? 16 : 12, life: 1100 });
}

export function banner(html, cls = '') {
  const e = el('banner ' + cls, html, 0, 0);
  gone(e, 2600);
}

export function flash(color = 'rgba(255,224,138,.45)') {
  if (reduced()) return;
  const e = el('flash', '', 0, 0);
  e.style.background = color;
  gone(e, 500);
}

export function shake(target, strong = false) {
  if (reduced() || !target) return;
  target.classList.remove('shake', 'shake2');
  void target.offsetWidth;
  target.classList.add(strong ? 'shake2' : 'shake');
  setTimeout(() => target.classList.remove('shake', 'shake2'), strong ? 700 : 400);
}

export function bump(target) {
  if (!target) return;
  target.classList.remove('bump');
  void target.offsetWidth;
  target.classList.add('bump');
}

export function confetti(x, y, big = false) {
  burst(x, y, { n: big ? 22 : 12, chars: ['■', '●', '▲', '✦'], colors: ['#f2c25b', '#e0574b', '#4fa3c5', '#9fd05a', '#d97aa0'], spread: big ? 110 : 70, up: 40, size: big ? 11 : 9, life: 1000 });
}

function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
