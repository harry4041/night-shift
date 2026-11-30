// Boot, main loop, input and saving.
import * as G from './game.js?v=6';
import { render, modal, pop, toast, arm, invalidate, setExport, esc, HOW_TO } from './ui.js?v=6';
import { initScene, drawScene, clickFx, W, H } from './scene.js?v=6';
import { FISH } from './data.js?v=6';
import { initBoss, toggleBoss, bossShown, setTabLook } from './boss.js?v=6';

let store;
try { store = window.localStorage; store.getItem('x'); } catch { store = { getItem: () => null, setItem: () => { } }; }

const THEME_KEY = 'night-shift-theme';
function setTheme(t) {
  if (t === 'office') document.documentElement.dataset.theme = 'office';
  else delete document.documentElement.dataset.theme;
  try { store.setItem(THEME_KEY, t); } catch { }
}
try { if (store.getItem(THEME_KEY) === 'office') document.documentElement.dataset.theme = 'office'; } catch { }

const wrap = document.getElementById('scenewrap');
initScene(document.getElementById('scene'));
// fit the scene to the window, keeping its shape and whole pixels where possible
function fit() {
  const maxW = Math.min(window.innerWidth - 16, 1600), maxH = Math.max(180, window.innerHeight * 0.52);
  let w = Math.min(maxW, maxH * W / H);
  if (w >= W * 2) w = Math.floor(w / W) * W + (w % W > W * 0.5 ? W / 2 : 0);
  wrap.style.width = Math.round(w) + 'px'; wrap.style.height = Math.round(w * H / W) + 'px';
}
fit(); window.addEventListener('resize', fit);
const hint = document.getElementById('hint');

const had = G.load(store);
const updateTitle = () => setTabLook(bossShown() || G.S.opt.title);
initBoss(() => { updateTitle(); G.save(store); });
updateTitle();

if (had) {
  const r = G.catchUp((Date.now() - G.S.t) / 1000);
  if (r && r.gain >= 1) modal(`<h2>Welcome back</h2><p class="note2">You were away for ${G.fmtTime(r.away)}. The village kept working${r.rate < 1 ? ' at half speed' : ''}${r.counted < r.away ? ` (up to ${G.fmtTime(r.counted)})` : ''}.</p><div class="credits" style="text-align:center">+${G.fmt(r.gain)} <small>coins</small></div>`);
} else {
  G.log('You', 'The old fishing hut is yours. Kettle on, rod ready, let us see what is biting.');
  modal(HOW_TO);
}

// simulation: real-time steps, robust to background-tab throttling
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  let dt = (now - last) / 1000; last = now;
  if (dt > 300) { G.catchUp(dt); return; }   // the computer slept: count it as time away
  while (dt > 0) { const d = Math.min(0.5, dt); G.tick(d); dt -= d; }
  while (G.newAch.length) { const a = G.newAch.shift(); toast(`🏆 <b>${esc(a.name)}</b> · ${esc(a.desc)} (+1% coins)`); }
}, 100);

let lastUi = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (bossShown() || document.hidden) return;
  drawScene(G.S);
  if (t - lastUi > 80) { lastUi = t; render(); hint.style.display = G.S.st.clicks > 30 ? 'none' : ''; }
}
requestAnimationFrame(frame);

setInterval(() => G.save(store), 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(store); });
window.addEventListener('pagehide', () => G.save(store));

// everything else
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v;
  if (el.tagName === 'LABEL') e.preventDefault();
  switch (a) {
    case 'click': {
      const r = G.click();
      if (r.busy) { pop(e.clientX, e.clientY, 'Off at the fishmonger…', 'warn'); break; }
      if (r.full) { pop(e.clientX, e.clientY, 'Basket full! Go and sell', 'warn'); break; }
      const i = FISH.indexOf(r.best), cls = r.best.legend ? 'legend' : i >= 8 ? 'epic' : i >= 4 ? 'rare' : '';
      pop(e.clientX, e.clientY, (r.n > 1 ? r.n + ' fish! ' : '') + r.best.name, cls);
      clickFx(r.best.col, G.S.u.fork_net ? 'net' : G.S.u.fork_fly ? 'fly' : ''); wrap.classList.add('hit'); setTimeout(() => wrap.classList.remove('hit'), 70);
      while (G.newFish.length) { const f = G.newFish.shift(); toast(`🐟 <b>New fish: ${esc(f.name)}</b> · worth ${G.fmt(f.v)} coins each`); }
      break;
    }
    case 'sell': G.goSell(); break;
    case 'fish': {
      const r = G.clickNote();
      if (r) { toast(`✨ <b>${esc(r.text)}</b>`); pop(e.clientX, e.clientY, r.e.name + '!'); }
      break;
    }
    case 'buy': G.buyBuilding(v); break;
    case 'up': G.buyUpgrade(v); break;
    case 'swap': G.swapFork(v); break;
    case 'upTab': G.S.opt.upTab = v; break;
    case 'qty': G.S.opt.buy = v === 'max' ? 'max' : +v; break;
    case 'moreUp': G.S.opt.showAllUp = !G.S.opt.showAllUp; break;
    case 'tab': G.S.opt.tab = v; break;
    case 'perk': G.buyPerk(v); break;
    case 'reboot':
      if (arm('reboot')) { const g = G.reboot(); if (g) { toast(`🏡 <b>New village founded</b> · +${g} heritage`); G.save(store); } }
      invalidate(); break;
    case 'help': modal(HOW_TO); return;
    case 'hide': toggleBoss(true); return;
    case 'closeModal': modal(null); return;
    case 'theme': setTheme(v); invalidate(); break;
    case 'title': G.S.opt.title = !G.S.opt.title; updateTitle(); break;
    case 'save': G.save(store); toast('Saved.'); break;
    case 'export': setExport(G.exportSave()); break;
    case 'import': {
      try { G.importSave(document.getElementById('saveText').value); setExport(''); invalidate(); G.save(store); toast('Save imported.'); }
      catch { modal('<h2>That did not work</h2><p class="note2">The save code could not be read. Copy the whole code, including LL1: at the start.</p>'); }
      break;
    }
    case 'wipe':
      if (arm('wipe')) { G.setState(G.fresh()); G.log('You', 'The old fishing hut is yours. Kettle on, rod ready, let us see what is biting.'); G.save(store); }
      invalidate(); break;
  }
  render();
});

// keyboard: space or enter on the scene also clicks
wrap.tabIndex = 0;
wrap.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); const r = G.click(); if (r.full) G.goSell(); } });
