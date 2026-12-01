// Boot, main loop, input and saving.
import * as G from './game.js?v=13';
import { render, modal, pop, toast, arm, invalidate, setExport, esc, HOW_TO, updateReel, flipWall } from './ui.js?v=13';
import { initScene, drawScene, clickFx, poof, fightFx, hookFx, W, H, STALL_X, FEET } from './scene.js?v=13';
import { burst, fancyPop, salePop, banner, flash, shake, bump, confetti } from './fx.js?v=13';
import { FISH, UPGRADES } from './data.js?v=13';
import { initBoss, toggleBoss, bossShown, setTabLook } from './boss.js?v=13';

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
  while (G.newAch.length) { const a = G.newAch.shift(); toast(`🏆 <b>${esc(a.name)}</b> · ${esc(a.desc)} (+1% coins)`, 'achv'); }
  drainEvents();
}, 100);

let lastUi = 0;
function frame(t) {
  requestAnimationFrame(frame);
  if (bossShown() || document.hidden) return;
  drawScene(G.S);
  updateReel();
  if (t - lastUi > 80) { lastUi = t; render(); hint.style.display = G.S.st.clicks > 30 || G.S.fight ? 'none' : ''; }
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
      tap = [e.clientX, e.clientY];
      const fighting = !!G.S.fight, r = G.click();
      if (r.busy) { pop(e.clientX, e.clientY, 'Off at the fishmonger…', 'warn'); break; }
      if (r.full) { pop(e.clientX, e.clientY, 'Basket full! Go and sell', 'warn'); break; }
      if (r.hooked) {
        hookFx(r.big);
        if (r.big) { fancyPop(e.clientX, e.clientY - 20, 'BIG BITE!', 'epic'); shake(wrap); flash('rgba(143,224,255,.25)'); }
        else fancyPop(e.clientX, e.clientY - 20, 'Fish on! Reel!', '');
      } else if (r.landed && !fighting) hookFx(false);
      if (r.reeling) burst(e.clientX, e.clientY, { n: 3, chars: ['💦'], colors: ['#8fe0ff'], spread: 30, up: 20, size: 12, life: 500 });
      wrap.classList.add('hit'); setTimeout(() => wrap.classList.remove('hit'), 70);
      drainEvents();
      break;
    }
    case 'sell': G.goSell(); break;
    case 'wv': { const [id, d] = v.split(':'); flipWall(id, +d); break; }
    case 'fish': {
      const r = G.clickNote();
      if (r) { toast(`✨ <b>${esc(r.text)}</b>`, 'gold'); fancyPop(e.clientX, e.clientY - 10, r.e.name + '!', 'epic'); burst(e.clientX, e.clientY, { n: 18, chars: ['🪙', '✦'], colors: ['#ffd24a', '#fff3b0'], spread: 100, up: 60, size: 16, life: 1200 }); flash('rgba(255,214,107,.3)'); }
      break;
    }
    case 'buy': { const before = G.S.b[v], n = G.buyBuilding(v); if (n) { const rc = el.getBoundingClientRect(); confetti(rc.left + rc.width * 0.15, rc.top + rc.height / 2, before === 0); poof(v, before === 0); } break; }
    case 'up': { const u = UPGRADES.find(x => x.id === v), rc = el.getBoundingClientRect(); if (G.buyUpgrade(v)) { if (u && u.fork) { confetti(rc.left + rc.width / 2, rc.top, true); flash('rgba(242,194,91,.25)'); } else burst(rc.left + rc.width / 2, rc.top + rc.height / 2, { n: 10, chars: ['✦', '★'], colors: ['#ffe08a', '#ffffff'] }); } break; }
    case 'swap': { const rc = el.getBoundingClientRect(); if (G.swapFork(v)) confetti(rc.left + rc.width / 2, rc.top, true); break; }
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

// ---------------------------------------------------------------- show-off helpers
// where a point of the scene is on screen
function sceneXY(sx, sy) {
  const r = wrap.getBoundingClientRect();
  return [r.left + sx / W * r.width, r.top + sy / H * r.height];
}
function showSale(ev) {
  if (document.hidden || bossShown()) return;
  const coins = document.querySelector('#bank .credits');
  if (ev.how === 'auto') {
    const b = document.querySelector('#bank .basket'), r = b ? b.getBoundingClientRect() : { left: 100, top: 100, width: 0 };
    salePop(r.left + r.width / 2, r.top, '+' + G.fmt(ev.v), false);
  } else if (ev.how !== 'away') {
    const [x, y] = sceneXY(STALL_X + 6, FEET - 26);
    salePop(x, y, '+' + G.fmt(ev.v), true);
  }
  setTimeout(() => bump(coins), 350);
}
// casting fast builds a (cosmetic) hot streak
const hot = { n: 0, t: 0 };
const STREAK_AT = [10, 25, 50, 100, 200, 500];
function streak(x, y) {
  const now = performance.now();
  hot.n = now - hot.t < 700 ? hot.n + 1 : 1;
  hot.t = now;
  if (STREAK_AT.includes(hot.n)) { fancyPop(x, y - 40, `Hot streak ×${hot.n}!`, hot.n >= 50 ? 'epic' : 'rare'); burst(x, y - 30, { n: 8, chars: ['🔥'], colors: ['#ff8a4a'], spread: 50, up: 30 }); }
}

// a fight ended: landed it, or it got away
function showFight(ev) {
  if (document.hidden || bossShown()) return;
  const r = wrap.getBoundingClientRect(), x = r.left + r.width * 0.47, y = r.top + r.height * 0.72;
  if (!ev.win) {
    fancyPop(x, y, 'It got away…', 'warn');
    burst(x, y + 10, { n: 6, chars: ['💦'], colors: ['#8fe0ff'], spread: 40, up: 20 });
    return;
  }
  const i = FISH.indexOf(ev.f), tier = ev.f.legend ? 'legend' : i >= 8 ? 'epic' : 'rare';
  banner(`<small>${ev.monster ? 'MONSTER LANDED' : 'LANDED'}</small>${ev.vr && ev.vr.id !== 'normal' ? ev.vr.icon + ' ' + ev.vr.name + ' ' : ''}${esc(ev.f.name)} · ${G.fmtKg(ev.kg)}`, ev.f.legend || (ev.vr && ev.vr.id === 'golden') ? 'legend' : '');
  variantToasts();
  confetti(x, y - 20, true);
  if (tier !== 'rare') flash();
  shake(document.getElementById('stage'), ev.f.legend || ev.monster);
  fancyPop(x, y - 30, '+' + G.fmt(ev.v) + ' in the basket', tier);
  if (ev.first) toast(`<span class="nf" style="background:${ev.f.col}"></span><b>NEW FISH: ${esc(ev.f.name)}</b> · landed in a fight!`, 'newfish');
  else if (ev.record) toast(`🏆 <b>New record: ${esc(ev.f.name)} ${G.fmtKg(ev.kg)}</b> · trophy wall bonus now +${Math.round(G.wallBonus() * 100)}%`, 'gold');
}

// shiny and golden catches get their own show
function showVariant(x, y, f, vr) {
  if (vr.id === 'golden') {
    banner(`<small>GOLDEN FISH</small>👑 ${esc(f.name)}`, 'legend');
    flash('rgba(255,214,107,.4)'); shake(document.getElementById('stage'), true);
    burst(x, y, { n: 26, chars: ['🪙', '✦', '★'], colors: ['#ffd24a', '#fff3b0', '#ffe08a'], spread: 130, up: 70, size: 18, life: 1400 });
  } else {
    setTimeout(() => fancyPop(x, y - 45, '✨ SHINY ' + f.name.replace(/^The /, '') + '!', 'epic'), 120);
    burst(x, y, { n: 16, chars: ['✦', '✧', '⋆'], colors: ['#9fe8ff', '#ffd6f0', '#ffffff'], spread: 90, up: 40, size: 16, life: 1100 });
    flash('rgba(159,232,255,.25)');
  }
}
function variantToasts() {
  while (G.newVariants.length) {
    const nv = G.newVariants.shift();
    if (nv.first) toast(`${nv.vr.icon} <b>NEW for the trophy wall: ${nv.vr.name} ${esc(nv.f.name.replace(/^The /, ''))}</b> · worth ×${nv.vr.mult}`, nv.vr.id === 'golden' ? 'gold' : 'newfish');
  }
}

// ---------------------------------------------------------------- catches
let tap = [0, 0];
function drainEvents() {
  while (G.events.length) {
    const ev = G.events.shift();
    if (ev.type === 'sale') showSale(ev);
    else if (ev.type === 'fight') showFight(ev);
    else if (ev.type === 'catch') showCatch(ev);
    else if (ev.type === 'escape') showEscape(ev);
  }
}
function tapPoint() {
  const r = wrap.getBoundingClientRect();
  return tap[0] && tap[0] >= r.left && tap[0] <= r.right ? tap : [r.left + r.width * 0.45, r.top + r.height * 0.75];
}
function showCatch(ev) {
  if (document.hidden || bossShown()) return;
  const [x, y] = tapPoint();
  const i = FISH.indexOf(ev.best), tier = ev.best.legend ? 'legend' : i >= 8 ? 'epic' : i >= 4 ? 'rare' : '';
  fancyPop(x, y - 10, (ev.n > 1 ? ev.n + '× ' : '') + ev.best.name + (ev.n === 1 ? ' ' + G.fmtKg(ev.bestKg) : '') + (tier ? '!' : ''), tier);
  if (G.newRecords.length) {
    const rec = G.newRecords.reduce((a, b) => (FISH.indexOf(b.f) > FISH.indexOf(a.f) ? b : a));
    setTimeout(() => fancyPop(x, y - 45, (rec.monster ? 'MONSTER! ' : 'New record! ') + rec.f.name + ' ' + G.fmtKg(rec.kg), rec.monster ? 'epic' : 'rare'), 250);
    toast(`🏆 <b>New record: ${esc(rec.f.name)} ${G.fmtKg(rec.kg)}</b> (was ${G.fmtKg(rec.old)}) · trophy wall bonus now +${Math.round(G.wallBonus() * 100)}%`, 'gold');
    G.newRecords.length = 0;
  }
  if (tier === 'legend') { banner(`<small>LEGENDARY CATCH</small>${esc(ev.best.name)}`, 'legend'); flash(); shake(document.getElementById('stage'), true); }
  else if (tier === 'epic') shake(wrap);
  streak(x, y);
  clickFx(ev.bestVar.col || ev.best.col, G.S.u.fork_net ? 'net' : G.S.u.fork_fly ? 'fly' : '');
  if (ev.bestVar.id !== 'normal') showVariant(x, y, ev.best, ev.bestVar);
  variantToasts();
  while (G.newFish.length) { const f = G.newFish.shift(); toast(`<span class="nf" style="background:${f.col}"></span><b>NEW FISH: ${esc(f.name)}</b> · ${G.fmt(f.v)} coins each`, 'newfish'); }
}
function showEscape(ev) {
  if (document.hidden || bossShown()) return;
  const [x, y] = tapPoint();
  fancyPop(x, y - 10, (ev.n > 1 ? 'They got away…' : 'It got away…'), 'warn');
  burst(x, y, { n: 4, chars: ['💦'], colors: ['#8fe0ff'], spread: 30, up: 20 });
}
