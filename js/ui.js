// DOM rendering. Panels are rebuilt only when their "signature" (what is shown)
// changes; numbers and button states update in place every frame through
// bindings, so nothing gets replaced under the mouse.
import * as G from './game.js?v=13';
import { BUILDINGS, UPGRADES, PERKS, ACHIEVEMENTS, FISH, BRANCHES, TREE, VARIANTS } from './data.js?v=13';
import { fishArt } from './fishart.js?v=13';

const fmt = G.fmt;
export const VERSION = '13 · reel in every fish';
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------------------------------------------------------- binding machinery
const P = {};
let BF = null;
const V = fn => { const i = BF.length; BF.push(['t', fn]); return `<span data-bi="${i}"></span>`; };
const EN = fn => { const i = BF.length; BF.push(['e', fn]); return ` data-bi="${i}"`; };
const CL = (fn, cls) => { const i = BF.length; BF.push(['c', fn, cls]); return ` data-bi="${i}"`; };

function panel(id, sig, html) {
  const el = document.getElementById(id);
  const p = P[id] || (P[id] = { sig: null, b: [] });
  if (p.sig !== sig) {
    BF = [];
    el.innerHTML = html();
    p.sig = sig;
    p.b = [...el.querySelectorAll('[data-bi]')].map(e => [e, BF[+e.dataset.bi]]);
    BF = null;
  }
  for (const [e, [k, fn, x]] of p.b) {
    const v = fn();
    if (k === 't') { const s = String(v); if (e.textContent !== s) e.textContent = s; }
    else if (k === 'e') { const d = !v; if (e.disabled !== d) e.disabled = d; }
    else if (k === 'c') e.classList.toggle(x, !!v);
  }
}
export function invalidate() { for (const k in P) P[k].sig = null; }

export const armed = { k: null, t: 0 };
export function arm(k) { if (armed.k === k && performance.now() - armed.t < 4000) { armed.k = null; return true; } armed.k = k; armed.t = performance.now(); return false; }
const isArmed = k => armed.k === k && performance.now() - armed.t < 4000;

// mods are rebuilt once per frame and shared by every binding
let M = null;
const m = () => M;

// ---------------------------------------------------------------- header + bank
function header() {
  panel('company', 'c' + G.S.fw.reboots, () => V(() => G.S.fw.reboots ? 'now living in ' + G.companyName() : 'a cosy idle game'));
  panel('daybar', 'd', () => `<div class="track"><i class="mark"${CL(() => G.isNight(), 'moon')}></i></div><div class="lbl board">${V(() => `Day ${G.S.st.days + 1} · ${G.clockText()} · ${G.isNight() ? 'quiet night' : 'busy day'} ×${G.isNight() ? M.night : M.day}`)}</div>`);
  const mk = document.querySelector('#daybar .mark');
  if (mk) mk.style.left = (G.hour() / 24 * 100).toFixed(2) + '%';
  panel('rhud', 'r', () => `<div class="board">${V(() => fmt(G.clickValue(M)))} <b>per cast</b><br>${V(() => (M.hooks > 1 ? M.hooks + ' fish a cast · ' : '') + G.fishPool(M).length + ' kinds biting')}</div>`);
}

function nextThing() {
  const S = G.S, c = G.cps(M);
  let best = null;
  BUILDINGS.forEach((b, i) => {
    if (G.buildingState(i) === 'none') return;
    const cost = G.priceOf(b.id, M);
    if (cost > S.c && (!best || cost < best.cost)) best = { cost, name: G.buildingState(i) === 'open' ? b.name : 'a new building' };
  });
  for (const u of UPGRADES) if (G.upgradeVisible(u) && u.cost > S.c && (!best || u.cost < best.cost)) best = { cost: u.cost, name: u.name };
  if (!best) return '';
  return c > 0 ? `Next: ${best.name} in ${G.fmtTime((best.cost - S.c) / c)}` : `Next: ${best.name} (${fmt(best.cost)})`;
}

// the coin counter rolls up to its new value instead of jumping
let shownC;
function rolledCoins() {
  const c = G.S.c;
  if (shownC === undefined || c < shownC || !Number.isFinite(shownC)) shownC = c;
  else shownC += (c - shownC) * 0.28;
  if (c - shownC <= Math.max(0.5, c * 1e-4)) shownC = c;
  return fmt(shownC);
}
function tripText() {
  const T = G.S.trip;
  if (!T) return G.S.bag.n ? 'Sell at the fishmonger' : 'Catch some fish first';
  if (T.van) return T.phase === 'go' ? `The van is collecting… ${Math.ceil(T.t)}s` : T.phase === 'sell' ? `Van sold it for ${fmt(T.sold)}!` : `Van heading back… ${Math.ceil(T.t)}s`;
  if (T.phase === 'go') return `Walking to the fishmonger… ${Math.ceil(T.t)}s`;
  if (T.phase === 'sell') return `Sold for ${fmt(T.sold)}!`;
  return `Walking home… ${Math.ceil(T.t)}s`;
}
function bank() {
  panel('bank', 'b', () => `<div class="board"><div class="credits">${V(rolledCoins)} <small>coins</small></div>
    <div class="cps">${V(() => fmt(G.cps(M)) + ' per second')} <span class="mult"${CL(() => M.time * M.buff < 1, 'low')}>${V(() => { const x = M.time * M.buff; return x === 1 ? '' : '×' + +x.toFixed(2); })}</span></div>
    <div class="next">${V(nextThing)}</div>
    <div class="basket">🧺 <span${CL(() => G.S.bag.n >= M.cap, 'full')}>${V(() => `${fmt(G.S.bag.n)} / ${fmt(M.cap)} fish`)}</span> ${V(() => G.S.bag.n ? '· worth ' + fmt(G.S.bag.v) : '')}</div>
    <div class="sellwrap"${CL(() => G.S.bag.n >= M.cap && !G.S.trip, 'pulse')}><button class="sell" data-a="sell"${EN(() => !G.S.trip && G.S.bag.n > 0)}>${V(tripText)}</button></div></div>`);
  panel('buffs', G.S.buffs.map(b => b.id).join(','), () => G.S.buffs.map(b => {
    const name = { over: 'Overclock ×5', admin: 'Admin rights: clicks ×100', sale: 'Sale: 40% off' }[b.id];
    return `<span class="chip">${name} ${V(() => { const x = G.S.buffs.find(y => y.id === b.id); return x ? Math.ceil(x.t) + 's' : ''; })}</span>`;
  }).join(''));
}

// ---------------------------------------------------------------- upgrades
const UP_ICON = { click: '🎣', all: '🏡', time: '🏮', note: '✨', misc: '⭐' };
const upIcon = u => u.icon || (BUILDINGS.find(b => b.id === u.kind) || {}).icon || UP_ICON[u.kind] || '⭐';
function upgrades() {
  const S = G.S, tab = S.opt.upTab === 'village' ? 'village' : 'tree';
  const vis = UPGRADES.filter(u => !u.tree && G.upgradeVisible(u)).sort((a, b) => a.cost - b.cost);
  const shown = S.opt.showAllUp ? vis : vis.slice(0, 6);
  const treeSig = Object.keys(S.u).filter(k => UPGRADES.find(u => u.id === k && u.tree)).sort().join(',') + '|' +
    UPGRADES.filter(u => u.tree && !S.u[u.id] && u.req(S)).map(u => u.id).join(',');
  const sig = tab + '|' + (tab === 'tree' ? treeSig : shown.map(u => u.id).join(',') + vis.length + S.opt.showAllUp) + '|' + vis.length;
  panel('upgrades', sig, () => {
    const canTree = () => UPGRADES.filter(u => u.tree && G.upgradeVisible(u) && G.S.c >= u.cost).length;
    const canVil = () => UPGRADES.filter(u => !u.tree && G.upgradeVisible(u) && G.S.c >= u.cost).length;
    let h = `<div class="uptabs"><button data-a="upTab" data-v="tree" class="${tab === 'tree' ? 'on' : ''}">🌳 Tackle tree <span class="n">${V(() => canTree() || '')}</span></button>
      <button data-a="upTab" data-v="village" class="${tab === 'village' ? 'on' : ''}">🏡 Village upgrades <span class="n">${V(() => canVil() || '')}</span></button></div>`;
    if (tab === 'tree') return h + tackleTree(S);
    if (!vis.length) h += '<p class="note2">No village upgrades right now. More appear as you buy buildings.</p>';
    for (const u of shown) h += `<div class="up"><span class="ic">${upIcon(u)}</span><div><div class="nm">${esc(u.name)}</div><div class="d">${esc(u.desc)}</div></div>
      <button data-a="up" data-v="${u.id}"${EN(() => G.S.c >= u.cost)}>${fmt(u.cost)}</button></div>`;
    if (vis.length > 6) h += `<div class="more"><button data-a="moreUp">${S.opt.showAllUp ? 'Show fewer' : `Show all ${vis.length}`}</button></div>`;
    return h;
  });
}

// the tackle tree: three branches; owned steps shrink to chips, the next step is a card
// (or two cards with "or" for a fork), and the two after it are shown dimmed
const UP = id => UPGRADES.find(u => u.id === id);
function nodeCard(u, S) {
  const blocked = u.needFn && !u.needFn(S);
  const other = G.forkTaken(u);
  let btn;
  if (other) btn = `<button class="swap" data-a="swap" data-v="${u.id}"${EN(() => G.S.c >= u.cost * 0.5)}>⇄ switch · ${fmt(u.cost * 0.5)}</button>`;
  else if (blocked) btn = `<span class="needs">Needs: ${esc(u.needText)}</span>`;
  else btn = `<button data-a="up" data-v="${u.id}"${EN(() => G.S.c >= u.cost)}>${fmt(u.cost)}</button>`;
  return `<div class="node ${u.fork ? 'fork' : ''} ${other ? 'other' : ''}"><div class="nh"><span class="ic">${u.icon}</span><b>${esc(u.name)}</b></div>
    <div class="d">${esc(u.desc)}</div>${u.flavor ? `<div class="flav">${esc(u.flavor)}</div>` : ''}${btn}</div>`;
}
function tackleTree(S) {
  let h = '<div class="tree">';
  for (const br of BRANCHES) {
    const rows = TREE[br.id];
    const owned = rows.flat().filter(id => S.u[id]);
    const front = rows.findIndex(r => !r.some(id => S.u[id]));
    h += `<div class="branch"><div class="bh">${br.icon} ${br.name} <span>${owned.length}/${rows.length}</span></div>`;
    if (owned.length) h += `<div class="chips">${owned.map(id => { const u = UP(id); return `<span class="chip2 ${u.fork ? 'choice' : ''}" title="${esc(u.name + ': ' + u.desc)}">${u.icon}</span>`; }).join('')}</div>`;
    // fork choices already made can be switched
    for (const r of rows) if (r.length > 1 && r.some(id => S.u[id])) {
      const mine = UP(r.find(id => S.u[id])), alt = UP(r.find(id => !S.u[id]));
      h += `<div class="chosen">Your choice: <b>${mine.icon} ${esc(mine.name)}</b>${nodeCard(alt, S)}</div>`;
    }
    if (front < 0) { h += '<div class="doneall">All done! ✨</div></div>'; continue; }
    const r = rows[front];
    h += r.length > 1 ? `<div class="pick">Choose one</div><div class="forkrow">${nodeCard(UP(r[0]), S)}<span class="or">or</span>${nodeCard(UP(r[1]), S)}</div>` : nodeCard(UP(r[0]), S);
    for (const nx of rows.slice(front + 1, front + 3)) h += `<div class="node later"><div class="nh"><span class="ic">${nx.map(id => UP(id).icon).join(' / ')}</span><b>${nx.map(id => esc(UP(id).name)).join(' or ')}</b></div><div class="d">${esc(UP(nx[0]).desc)}${nx.length > 1 ? ' (a choice)' : ''}</div></div>`;
    h += '</div>';
  }
  return h + '</div>';
}

// ---------------------------------------------------------------- buildings
function shop() {
  const S = G.S;
  const states = BUILDINGS.map((b, i) => G.buildingState(i));
  panel('shop', states.join(',') + '|' + S.opt.buy, () => {
    let h = `<h3>Buildings <span class="r qty">${[1, 10, 100, 'max'].map(q => `<button data-a="qty" data-v="${q}"${CL(() => G.S.opt.buy === q, 'on')}>${q === 'max' ? 'Max' : '×' + q}</button>`).join('')}</span></h3>`;
    BUILDINGS.forEach((b, i) => {
      const st = states[i];
      if (st === 'none') return;
      if (st === 'hidden') {
        h += `<div class="bld no hid"><span class="ic">❔</span><div><div class="nm">???</div><div class="sub">Earn more coins to find out</div></div><div class="cost">${fmt(b.base)}</div></div>`;
        return;
      }
      h += `<div class="bld" data-a="buy" data-v="${b.id}" title="${esc(b.desc)}"${CL(() => G.S.c < G.buyPlan(b.id, M).cost, 'no')}>
        <span class="ic">${b.icon}</span>
        <div><div class="nm">${esc(b.name)}</div>
          <div class="sub">${V(() => {
            if (!G.S.b[b.id]) return `Each makes ${fmt(b.cps * M.b[b.id] * M.all)}/s`;
            const tot = G.buildingCps(b.id, M), all = G.baseCps(M) || 1;
            return `Each ${fmt(tot / G.S.b[b.id])}/s · all ${fmt(tot)}/s (${Math.round(tot / all * 100)}%)`;
          })}</div>
          <div class="cost"${CL(() => G.S.c >= G.buyPlan(b.id, M).cost, 'can')} style="text-align:left">${V(() => { const p = G.buyPlan(b.id, M); return (p.n > 1 ? `×${p.n} for ` : '') + fmt(p.cost); })}</div></div>
        <div class="own">${V(() => G.S.b[b.id] || '')}</div></div>`;
    });
    return h;
  });
}

// ---------------------------------------------------------------- tabs
export const seen = { chat: 0 };
function tabList(S) {
  const t = [['trophy', '🏆 Trophy wall'], ['stats', 'Stats'], ['ach', 'Achievements']];
  if (G.rebootGain() >= 1 || S.fw.reboots > 0) t.push(['reboot', 'New village']);
  t.push(['opt', 'Options']);
  return t;
}
function tabs() {
  const S = G.S, list = tabList(S);
  if (!list.find(t => t[0] === S.opt.tab)) S.opt.tab = 'trophy';
  panel('tabs', list.map(t => t[0]).join(','), () => list.map(([id, l]) =>
    `<button data-a="tab" data-v="${id}"${CL(() => G.S.opt.tab === id, 'on')}>${l}${id === 'reboot' ? `<span class="dot">${V(() => G.rebootGain() >= 1 ? ' +' + fmt(G.rebootGain()) : '')}</span>` : ''}</button>`).join(''));
  ({ trophy: tabTrophy, stats: tabStats, ach: tabAch, reboot: tabReboot, opt: tabOpt })[S.opt.tab](S);
}

const COLOURS = ['#c0703c', '#4f8cc9', '#8c6bc8', '#3e9a6e', '#c24f6b', '#b8962e', '#5a6b8c'];
function avatar(p) {
  const h = [...p].reduce((a, c) => a + c.charCodeAt(0), 0);
  const init = p === 'You' ? 'You' : p.split(/[\s(]/).filter(Boolean).slice(0, 1).map(w => w[0]).join('') + (p.match(/\((\w)/) || ['', ''])[1];
  return `<span class="av" style="background:${p === 'You' ? '#6b8a5a' : COLOURS[h % COLOURS.length]}">${esc(init)}</span>`;
}
function tabChat(S) {
  const top = S.chat[0];
  panel('tab', 'chat|' + S.chat.length + '|' + (top ? top.text : ''), () => {
    let h = '<h3>Village gossip <span class="r">what the neighbours are saying</span></h3>';
    if (!S.chat.length) h += '<p class="note2">Quiet on the shore. The neighbours will chat once the village gets going.</p>';
    for (const c of S.chat) h += `<div class="msg ${c.p === 'You' ? 'me' : ''}">${avatar(c.p)}<div><div class="who">${esc(c.p)}<span>${esc(c.t)}</span></div><div class="tx">${esc(c.text)}</div></div></div>`;
    return h;
  });
}

// the trophy wall: one mounted plaque per species; flick through normal / shiny / golden
const wallView = {};
export function flipWall(id, d) { wallView[id] = ((wallView[id] | 0) + d + VARIANTS.length) % VARIANTS.length; }
const hasVariant = (S, f, k) => k === 0 ? (S.caught[f.id] | 0) > 0 : ((S.vars[f.id] || {})[VARIANTS[k].id] | 0) > 0;
const vName = (vr, f) => vr.name + ' ' + f.name.replace(/^The /, '');
const oneIn = p => p > 0 ? '1 in ' + fmt(Math.round(1 / p)) : 'never';
function tabTrophy(S) {
  const sig = 'trophy|' + FISH.map(f => (S.rec[f.id] ? S.rec[f.id].kg.toFixed(3) : '-') + (wallView[f.id] | 0) + VARIANTS.map((v, k) => hasVariant(S, f, k) ? 1 : 0).join('')).join(',') + (M ? M.tier + '|' + M.shiny + '|' + M.golden : '');
  panel('tab', sig, () => {
    const have = FISH.filter(f => S.rec[f.id]).length;
    const sets = FISH.reduce((a, f) => a + VARIANTS.filter((v, k) => hasVariant(S, f, k)).length, 0);
    let h = `<h3>Trophy wall <span class="r">${have} / ${FISH.length} species · ${sets} / ${FISH.length * 3} versions · ${V(() => '+' + Math.round(G.wallBonus() * 100) + '% fish value')}</span></h3>
      <p class="note2">Your biggest of each kind is mounted here, and every trophy makes <b>all</b> your fish worth more (up to +${Math.round(5 * 1.3)}% for a monster). Any fish can also come up ✨ <b>shiny</b> (×5 value, very rare) or 👑 <b>golden</b> (×25, extremely rare): use the arrows on a plaque to flick through the versions you have and the ones still missing.</p><div class="wall">`;
    for (const f of FISH) {
      const k = wallView[f.id] | 0, vr = VARIANTS[k], got = hasVariant(S, f, k), known = (S.caught[f.id] | 0) > 0, r = S.rec[f.id];
      const biting = M && f.tier <= M.tier;
      const dots = VARIANTS.map((v, kk) => `<i class="vd ${hasVariant(S, f, kk) ? 'on' : ''} ${v.id}" title="${v.name}"></i>`).join('');
      let info;
      if (!known) info = `<b>???</b><small>${biting ? 'Biting now: keep fishing' : 'Needs better bait'}</small>`;
      else if (k === 0) {
        const pct = Math.min(1.3, r.kg / f.kg[1]);
        info = `<b>${esc(f.name)}</b><span class="kg">${G.fmtKg(r.kg)}${r.kg > f.kg[1] ? ' <em>MONSTER</em>' : ''}</span>
          <div class="size"><i style="width:${Math.min(100, pct / 1.3 * 100).toFixed(0)}%"></i></div>
          <small>Day ${r.day}${r.village ? ' · ' + esc(r.village) : ''} · caught ×${fmt(S.caught[f.id] | 0)}</small>
          <small class="bon">+${(5 * pct).toFixed(1)}% · ${fmt(f.v)} coins avg · biggest ${G.fmtKg(f.kg[1])}</small>`;
      } else if (got) info = `<b>${vr.icon} ${esc(vName(vr, f))}</b><small>Caught ×${fmt(S.vars[f.id][vr.id])} · worth ×${vr.mult}</small><small class="bon">Chance now: ${oneIn(G.variantChance(vr.id, M))}</small>`;
      else info = `<b>${vr.icon} ${esc(vName(vr, f))}</b><small>Not caught yet</small><small class="bon">Chance per fish: ${oneIn(G.variantChance(vr.id, M))}</small>`;
      h += `<div class="plaque ${f.legend ? 'legend' : ''} ${!known ? 'empty' : ''} v-${vr.id} ${got ? 'got' : 'missing'} ${k === 0 && r && r.kg > f.kg[1] ? 'monster' : ''}">
        <div class="mount"><button class="flip l" data-a="wv" data-v="${f.id}:-1" title="Previous version">‹</button>
          <img src="${fishArt(f.id, vr.id, !got)}" alt="${got ? esc(k === 0 ? f.name : vName(vr, f)) : 'Not caught yet'}">
          <button class="flip r" data-a="wv" data-v="${f.id}:1" title="Next version">›</button></div>
        <div class="vtag">${vr.icon} ${vr.name}</div><div class="dots">${dots}</div>${info}</div>`;
    }
    return h + '</div>';
  });
}

function tabStats(S) {
  panel('tab', 'stats', () => {
    const st = (k, f) => `<span class="k">${k}</span><span class="v">${V(f)}</span>`;
    return `<h3>Stats</h3><div class="kv">
      ${st('Coins earned in this village', () => fmt(G.S.st.earned))}
      ${st('Coins earned ever', () => fmt(G.S.st.earnedAll))}
      ${st('Best coins per second', () => fmt(G.S.st.cpsBest))}
      ${st('Buildings owned', () => BUILDINGS.reduce((a, b) => a + G.S.b[b.id], 0))}
      ${st('Upgrades bought', () => Object.keys(G.S.u).length + ' / ' + UPGRADES.length)}
      ${st('Casts (this village)', () => G.S.st.clicks)}
      ${st('Fish caught (this village)', () => fmt(G.S.st.fish) + ' (' + fmt(G.S.st.fishAll) + ' ever)')}
      ${st('Trips to the fishmonger', () => fmt(G.S.st.trips) + ' (' + fmt(G.S.st.tripsAll) + ' ever)')}
      ${st('Coins from selling your fish', () => fmt(G.S.st.clickEarned))}
      ${st('Golden fish caught', () => G.S.st.notes + ' (' + G.S.st.notesAll + ' ever)')}
      ${st('Days lived', () => G.S.st.days + ' (' + G.S.st.daysAll + ' ever)')}
      ${st('Time in this village', () => G.fmtTime(G.S.st.time))}
      ${st('Villages founded', () => G.S.fw.reboots)}
      ${st('Bonus from achievements', () => '+' + Object.keys(G.S.ach).length + '%')}
      ${st('Bonus from heritage', () => '+' + (2 * G.S.fw.pts) + '%')}
    </div>`;
  });
}

function tabAch(S) {
  const n = Object.keys(S.ach).length;
  panel('tab', 'ach|' + n, () => {
    let h = `<h3>Achievements <span class="r">${n} / ${ACHIEVEMENTS.length} · each one +1% coins</span></h3><div class="ach">`;
    for (const a of ACHIEVEMENTS) h += `<div class="${S.ach[a.id] ? 'got' : ''}"><b>${esc(S.ach[a.id] ? a.name : '???')}</b>${esc(a.desc)}</div>`;
    return h + '</div>';
  });
}

function tabReboot(S) {
  const sig = 'reboot|' + PERKS.map(p => S.fw.perk[p.id] | 0).join(',') + '|' + isArmed('reboot') + '|' + (G.rebootGain() >= 1);
  panel('tab', sig, () => {
    let h = `<h3>Found a new village</h3>
      <p class="note2">Hand this village over to your friends and start again with a fishing hut further down the valley. You lose your coins, buildings and upgrades, and earn <b>heritage</b>. You keep heritage, perks and achievements.</p>
      <div class="kv">
        <span class="k">Heritage you would get now</span><span class="v">${V(() => fmt(G.rebootGain()))}</span>
        <span class="k">Heritage to spend</span><span class="v">${V(() => fmt(G.S.fw.pts))}</span>
        <span class="k">Unspent heritage bonus</span><span class="v">${V(() => '+' + 2 * G.S.fw.pts + '% coins')}</span>
        <span class="k">Next village</span><span class="v">${V(() => G.companyName(G.S.fw.reboots + 1))}</span>
      </div>
      <p class="note2">You get more heritage the more you earned in this village. Each unspent point gives +2% coins; spend points on perks if they help more.</p>
      <div class="row"><button class="big" data-a="reboot"${EN(() => G.rebootGain() >= 1)}>${isArmed('reboot') ? 'Click again to move on' : V(() => G.rebootGain() >= 1 ? `Found a new village for ${fmt(G.rebootGain())} heritage` : 'Earn 1B coins to found a new village')}</button></div>
      <div class="sec"><h3>Heritage perks (permanent)</h3>`;
    for (const p of PERKS) {
      const l = S.fw.perk[p.id] | 0, max = l >= p.max;
      h += `<div class="pk"><div class="nm">${esc(p.name)} <span class="note2">${l}/${p.max}</span></div><div class="d">${esc(p.desc)}</div>
        ${max ? '<span class="note2">maxed</span>' : `<button data-a="perk" data-v="${p.id}"${EN(() => G.S.fw.pts >= p.cost(l))}>${p.cost(l)} heritage</button>`}</div>`;
    }
    return h + '</div>';
  });
}

let exportText = '';
export function setExport(t) { exportText = t; }
function tabOpt(S) {
  const theme = document.documentElement.dataset.theme || '';
  panel('tab', `opt|${theme}|${S.opt.title}|${isArmed('wipe')}|${exportText.length}`, () => `<h3>Options</h3>
    <div class="row">Theme:
      <button data-a="theme" data-v="night" class="${theme !== 'office' ? 'on' : ''}">Cosy (dark)</button>
      <button data-a="theme" data-v="office" class="${theme === 'office' ? 'on' : ''}">Office (light)</button></div>
    <p class="note2">Office is a plain light look for the page around the game, so it blends in with work tools.</p>
    <label class="row" data-a="title"><input type="checkbox" ${S.opt.title ? 'checked' : ''} tabindex="-1"> Always disguise the browser tab as a spreadsheet</label>
    <p class="note2">Boss key: press <kbd>Esc</kbd> or <kbd>\`</kbd> (or Hide) to cover the game with a budget spreadsheet. Press it again to come back. The village keeps earning underneath.</p>
    <div class="sec"><h3>Save</h3>
      <p class="note2">Saves itself every 10 seconds in this browser. To move between computers, export here and import on the other one.</p>
      <div class="row"><button data-a="save">Save now</button><button data-a="export">Export save</button><button data-a="import">Import save</button></div>
      <textarea id="saveText" placeholder="Paste a save code here and press Import" spellcheck="false">${esc(exportText)}</textarea>
      <p class="note2">While the tab is closed you keep earning at ${V(() => M.offline >= 1 ? 'full speed for up to 24 h' : 'half speed for up to 8 h')}.</p></div>
    <p class="note2">Version: ${VERSION}. If this looks out of date, refresh the page with Ctrl+F5.</p>
    <div class="sec"><h3>Danger</h3><button data-a="wipe" class="danger">${isArmed('wipe') ? 'Click again: this deletes EVERYTHING' : 'Wipe save and start over'}</button></div>`);
}

// ---------------------------------------------------------------- sticky note
function note() {
  const el = document.getElementById('gfish'), n = G.S.note;
  if (!n) { if (!el.hidden) el.hidden = true; return; }
  if (el.hidden || el.dataset.k !== String(n.x)) {
    el.dataset.k = String(n.x);
    el.style.left = (n.x * 100).toFixed(1) + '%';
    el.hidden = false;
  }
  el.style.opacity = n.t < 3 ? (0.3 + 0.7 * n.t / 3).toFixed(2) : '1';
}

// the big-bite panel: tension bar, timer, and a mystery fish
export function updateReel() {
  const el = document.getElementById('reel'), F = G.S.fight;
  if (!F) { if (!el.hidden) { el.hidden = true; el.dataset.id = ''; } return; }
  const fs = F.haul.map(h => FISH.find(x => x.id === h.id)), top = fs.reduce((a, f) => (FISH.indexOf(f) > FISH.indexOf(a) ? f : a)), idx = FISH.indexOf(top);
  const key = F.haul.map(h => h.id).join() + F.max;
  if (el.hidden || el.dataset.id !== key) {
    el.dataset.id = key;
    const stars = '★'.repeat(Math.min(5, 1 + Math.floor(F.need / 4))) + '☆'.repeat(Math.max(0, 4 - Math.floor(F.need / 4)));
    const hint = F.big ? (idx >= 12 ? 'Something ENORMOUS…' : idx >= 9 ? 'Something HUGE…' : idx >= 5 ? 'Something big…' : 'Something feisty…') + ' Tap fast to reel it in!'
      : (F.haul.length > 1 ? F.haul.length + ' fish in the net · ' : '') + 'Fight ' + stars;
    el.className = F.big ? 'big' : 'small';
    el.innerHTML = `<div class="rt">${F.big ? 'BIG BITE!' : 'Reel it in!'}</div><div class="rh">${hint}</div>
      <div class="rbar"><i></i><span class="rfish">🐟</span></div><div class="rtime"><i></i></div>`;
    el.hidden = false;
  }
  const p = Math.max(0, Math.min(1, F.prog / F.need));
  el.querySelector('.rbar i').style.width = (p * 100).toFixed(1) + '%';
  el.querySelector('.rfish').style.left = (p * 100).toFixed(1) + '%';
  el.querySelector('.rtime i').style.width = (F.t / F.max * 100).toFixed(1) + '%';
  el.classList.toggle('danger', F.t < Math.min(2.5, F.max * 0.3));
}

export function render() {
  M = G.mods();
  header(); bank(); upgrades(); shop(); tabs(); note();
}

// ---------------------------------------------------------------- bits
export function modal(html) {
  const el = document.getElementById('modal');
  if (!html) { el.hidden = true; el.innerHTML = ''; return; }
  el.innerHTML = `<div class="box">${html}<div class="row" style="margin-top:12px;justify-content:flex-end"><button data-a="closeModal">OK</button></div></div>`;
  el.hidden = false;
}
export function pop(x, y, text, cls = '') {
  const s = document.createElement('span');
  s.className = 'pop ' + cls; s.textContent = text;
  s.style.left = (x - 12 + Math.random() * 24) + 'px'; s.style.top = (y - 20) + 'px';
  document.body.appendChild(s);
  setTimeout(() => s.remove(), 900);
}
export function toast(html, cls = '') {
  const box = document.getElementById('toasts');
  const t = document.createElement('div');
  t.className = 'toast ' + cls; t.innerHTML = html;
  box.appendChild(t);
  while (box.children.length > 4) box.firstChild.remove();
  setTimeout(() => t.remove(), 4100);
}

export const HOW_TO = `<h2>Welcome to Lantern Lake</h2>
<p class="note2">You have taken over the old fishing hut on a quiet mountain lake. Grow it into the cosiest village in the valley.</p>
<ul>
<li><b>Click the lake</b> to cast. When something bites, <b>keep tapping to reel it in</b> before time runs out. Small fish come in fast; big, rare ones fight hard. Your catch goes in your basket, which only holds so many.</li>
<li>When it's full, press <b>Sell</b> (or click the fishmonger's stall): you walk over, sell your catch for coins and walk back.</li>
<li>Upgrades give you a <b>bigger basket</b>, <b>better bait</b> for rarer fish, <b>nets</b> to catch more at once, <b>boots</b> to walk faster and <b>better prices</b>.</li>
<li>Every fish has a size. Your biggest of each kind goes on the <b>Trophy wall</b>, and every trophy makes all your fish worth more.</li>
<li><b>Buy buildings</b> on the right: fishing friends, rowboats, a jetty, a bakery, an inn and more. They earn coins every second on their own, even while you're away, and appear in the village.</li>
<li><b>Buy upgrades</b> (top right) whenever you can: most of them make something ×2.</li>
<li>Now and then a <b>golden fish</b> jumps out of the water. Click it quickly for a bonus.</li>
<li><b>Days</b> are busy (×1.2) and <b>nights</b> are quiet (×0.8). Lanterns and a night market fix that.</li>
<li>Later, <b>found a new village</b> further down the valley and take your heritage with you to grow faster.</li>
<li>Press <kbd>Esc</kbd> to hide the game behind a spreadsheet.</li>
</ul>`;
