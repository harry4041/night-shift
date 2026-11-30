// Boot, main loop, input and saving.
import * as G from './game.js';
import { BUILDINGS } from './data.js';
import { render, modal, pop, toast, arm, invalidate, setExport, esc, HOW_TO } from './ui.js';
import { DESK_SVG, updateDesk, resetDesk } from './desk.js';
import { initBoss, toggleBoss, bossShown, setTabLook } from './boss.js';

let store;
try { store = window.localStorage; store.getItem('x'); } catch { store = { getItem: () => null, setItem: () => { } }; }

const THEME_KEY = 'night-shift-theme';
function setTheme(t) {
  if (t === 'office') document.documentElement.dataset.theme = 'office';
  else delete document.documentElement.dataset.theme;
  try { store.setItem(THEME_KEY, t); } catch { }
}
try { if (store.getItem(THEME_KEY) === 'office') document.documentElement.dataset.theme = 'office'; } catch { }

const desk = document.getElementById('desk');
desk.innerHTML = DESK_SVG;

const had = G.load(store);
const updateTitle = () => setTabLook(bossShown() || G.S.opt.title);
initBoss(() => { updateTitle(); G.save(store); });
updateTitle();

if (had) {
  const r = G.catchUp((Date.now() - G.S.t) / 1000);
  if (r && r.gain >= 1) modal(`<h2>Welcome back</h2><p class="note2">You were away for ${G.fmtTime(r.away)}. Your buildings kept working${r.rate < 1 ? ' at half speed' : ''}${r.counted < r.away ? ` (up to ${G.fmtTime(r.counted)})` : ''}.</p><div class="credits" style="text-align:center">+${G.fmt(r.gain)} <small>credits</small></div>`);
} else {
  G.log('Unit 7', 'Night shift, day one. Everyone has gone home. Time to tidy up.');
  modal(HOW_TO);
}

// simulation: real-time steps, robust to background-tab throttling
let last = performance.now();
setInterval(() => {
  const now = performance.now();
  let dt = (now - last) / 1000; last = now;
  if (dt > 300) { G.catchUp(dt); return; }   // the computer slept: count it as time away
  while (dt > 0) { const d = Math.min(0.5, dt); G.tick(d); dt -= d; }
  while (G.newAch.length) { const a = G.newAch.shift(); toast(`🏆 <b>${esc(a.name)}</b> · ${esc(a.desc)} (+1% credits)`); }
}, 100);

let lastUi = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (bossShown() || document.hidden) return;
  if (t - lastUi > 80) { lastUi = t; render(); updateDesk(desk, G.S, BUILDINGS); }
}
requestAnimationFrame(frame);

setInterval(() => G.save(store), 10000);
document.addEventListener('visibilitychange', () => { if (document.hidden) G.save(store); });
window.addEventListener('pagehide', () => G.save(store));

// sticky note
document.getElementById('note').addEventListener('click', e => {
  const r = G.clickNote();
  if (r) { toast(`🗒️ <b>${esc(r.text)}</b>`); pop(e.clientX, e.clientY, r.e.name + '!'); }
  render();
});

// everything else
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const a = el.dataset.a, v = el.dataset.v;
  if (el.tagName === 'LABEL') e.preventDefault();
  switch (a) {
    case 'click': {
      const g = G.click();
      pop(e.clientX, e.clientY, '+' + G.fmt(g));
      desk.classList.add('hit'); setTimeout(() => desk.classList.remove('hit'), 70);
      break;
    }
    case 'buy': G.buyBuilding(v); break;
    case 'up': G.buyUpgrade(v); break;
    case 'qty': G.S.opt.buy = v === 'max' ? 'max' : +v; break;
    case 'moreUp': G.S.opt.showAllUp = !G.S.opt.showAllUp; break;
    case 'tab': G.S.opt.tab = v; break;
    case 'perk': G.buyPerk(v); break;
    case 'reboot':
      if (arm('reboot')) { const g = G.reboot(); if (g) { resetDesk(); toast(`🔄 <b>Rebooted</b> · +${g} firmware`); G.save(store); } }
      invalidate(); break;
    case 'help': modal(HOW_TO); return;
    case 'hide': toggleBoss(true); return;
    case 'closeModal': modal(null); return;
    case 'theme': setTheme(v); invalidate(); break;
    case 'title': G.S.opt.title = !G.S.opt.title; updateTitle(); break;
    case 'save': G.save(store); toast('Saved.'); break;
    case 'export': setExport(G.exportSave()); break;
    case 'import': {
      try { G.importSave(document.getElementById('saveText').value); setExport(''); resetDesk(); invalidate(); G.save(store); toast('Save imported.'); }
      catch { modal('<h2>That did not work</h2><p class="note2">The save code could not be read. Copy the whole code, including NS1: at the start.</p>'); }
      break;
    }
    case 'wipe':
      if (arm('wipe')) { G.setState(G.fresh()); G.log('Unit 7', 'Night shift, day one. Everyone has gone home. Time to tidy up.'); resetDesk(); G.save(store); }
      invalidate(); break;
  }
  render();
});

// keyboard: space or enter on the desk also clicks
desk.tabIndex = 0;
desk.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); G.click(); } });
