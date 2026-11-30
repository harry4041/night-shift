// State and rules. No DOM here, so tools/sim.mjs can run it in Node.
import {
  BUILDINGS, COST_GROWTH, UPGRADES, NOTE_EFFECTS, NOTE_PASSWORDS, DAY_LEN, START_HOUR,
  PERKS, COMPANIES, ACHIEVEMENTS, CHAT, PEOPLE, FISH, BASKET_START, WALK_TIME, MONSTER, TROPHY_BONUS, BIG_BITE, FIGHT_TIME, REEL_TAP, VARIANTS, FIGHT_VARIANT_BOOST,
} from './data.js?v=10';

export const SAVE_KEY = 'lantern-lake-save-1';
export let S = null;
export function setState(x) { S = x; }
export const rng = { r: () => Math.random() };

// ---------------------------------------------------------------- formatting
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc'];
export function fmt(x) {
  if (x === undefined || x === null || Number.isNaN(x)) return '0';
  if (!Number.isFinite(x)) return '∞';
  const a = Math.abs(x);
  if (a < 10) return Number.isInteger(x) ? String(x) : x.toFixed(1);
  if (a < 1000) return Math.floor(x).toString();
  const e = Math.floor(Math.log10(a) / 3);
  if (e >= SUF.length) return x.toExponential(2).replace('e+', 'e');
  const v = x / 1000 ** e;
  return (Math.abs(v) < 10 ? v.toFixed(2) : Math.abs(v) < 100 ? v.toFixed(1) : Math.floor(v).toString()) + SUF[e];
}
export function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  if (s >= 86400 * 365) return '∞';
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, mi = Math.floor(s / 60) % 60, se = s % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${mi}m` : mi ? `${mi}m ${se}s` : `${se}s`;
}

// ---------------------------------------------------------------- new state
export function fresh(carry) {
  const x = {
    v: 1, t: Date.now(),
    c: 0,
    b: Object.fromEntries(BUILDINGS.map(b => [b.id, 0])),
    u: {}, buffs: [], note: null, noteT: 75,
    bag: { n: 0, v: 0 }, trip: null, caught: {}, lastCatch: null, rec: {}, fight: null, vars: {},
    clock: 0,
    st: { earned: 0, clicks: 0, clickEarned: 0, notes: 0, days: 0, cpsBest: 0, time: 0, clicksAll: 0, notesAll: 0, daysAll: 0, earnedAll: 0, fish: 0, fishAll: 0, trips: 0, tripsAll: 0, bestFish: 0, fights: 0, fightsWon: 0, fightsWonAll: 0 },
    ach: {},
    chat: [], chatSeen: {}, chatT: 8,
    fw: { pts: 0, total: 0, reboots: 0, perk: {} },
    opt: { buy: 1, tab: 'trophy', title: false, showAllUp: false, upTab: 'tree' },
  };
  if (carry) {
    x.fw = carry.fw; x.ach = carry.ach; x.opt = carry.opt; x.caught = carry.caught || {}; x.rec = carry.rec || {}; x.vars = carry.vars || {};
    for (const k of ['clicksAll', 'notesAll', 'daysAll', 'earnedAll', 'fishAll', 'tripsAll', 'bestFish', 'fightsWonAll']) x.st[k] = carry.st[k] || 0;
  }
  const pk = x.fw.perk;
  if (pk.quick) { x.b.rod = 10; x.b.boat = 5; }
  if (pk.memory) for (const u of UPGRADES) if (u.kind === 'click' && !u.fork) x.u[u.id] = true;
  return x;
}

// ---------------------------------------------------------------- time of day
export function hour() { return (START_HOUR + S.clock / DAY_LEN * 24) % 24; }
export function isNight() { const h = hour(); return h >= 22 || h < 6; }
export function clockText() {
  const h = hour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

// ---------------------------------------------------------------- modifiers
export function mods() {
  const m = {
    b: Object.fromEntries(BUILDINGS.map(b => [b.id, 1])),
    click: 1, clickPct: 0, all: 1, day: 1.2, night: 0.8,
    noteFreq: 1, noteLife: 1, noteDur: 1, costMult: 1, rodSyn: 0,
    offline: 0.5, offlineCap: 28800, buff: 1, clickBuff: 1,
    hooks: 1, cap: BASKET_START, tier: 0, luck: 1, fishVal: 1, walk: 1, autoSell: false,
    hookMult: 1, trophy: 1, sellTime: 0, regular: false, nightFish: 1, van: false,
    bigBite: 1, reelPow: 1, pullMult: 1, fightMult: 2, fightSize: 0, autoReel: 0, shiny: 1, golden: 1,
  };
  for (const u of UPGRADES) if (S.u[u.id]) u.fx(m);
  for (const p of PERKS) { const l = S.fw.perk[p.id] | 0; if (l && p.fx) p.fx(m, l); }
  m.all *= 1 + 0.01 * Object.keys(S.ach).length;
  m.all *= 1 + 0.02 * S.fw.pts;
  m.fishVal *= 1 + wallBonus();
  for (const b of S.buffs) {
    if (b.id === 'over') m.buff *= 5;
    if (b.id === 'admin') m.clickBuff *= 10;
    if (b.id === 'sale') m.costMult *= 0.6;
  }
  m.time = isNight() ? m.night : m.day;
  return m;
}

// credits per second of one building type (all copies), before time of day and buffs
export function buildingCps(id, m) {
  const b = BUILDINGS.find(x => x.id === id);
  let v = b.cps * S.b[id] * m.b[id] * m.all;
  if (id === 'rod' && m.rodSyn) {
    const others = BUILDINGS.reduce((a, x) => a + (x.id === 'rod' ? 0 : S.b[x.id]), 0);
    v *= 1 + m.rodSyn * others;
  }
  return v;
}
export function baseCps(m) { return BUILDINGS.reduce((a, b) => a + buildingCps(b.id, m), 0); }
export function cps(m = mods()) { return baseCps(m) * m.time * m.buff; }
// what one fish of a kind sells for when you catch it now
export function fishValue(f, m = mods()) {
  let v = f.v * m.fishVal * m.clickBuff;
  if (m.regular) v *= Math.min(3, 1 + 0.02 * S.st.trips);
  if (m.nightFish > 1 && isNight()) v *= m.nightFish;
  return v;
}
export function wallBonus() {
  let b = 0;
  for (const f of FISH) { const r = S.rec[f.id]; if (r) b += TROPHY_BONUS * Math.min(1.3, r.kg / f.kg[1]); }
  return b;
}
export function rollKg(f) {
  const r = rng.r();
  let kg = f.kg[0] + (f.kg[1] - f.kg[0]) * r * r;
  if (rng.r() < MONSTER) kg *= 1.3;
  return kg;
}
export const fmtKg = kg => kg < 1 ? Math.round(kg * 1000) + ' g' : kg < 10 ? kg.toFixed(2) + ' kg' : kg < 100 ? kg.toFixed(1) + ' kg' : Math.round(kg) + ' kg';
export const newRecords = [];
// shiny / golden: rolled for every fish, golden first
export const variantChance = (id, m = mods(), boost = 1) => Math.min(0.5, VARIANTS.find(v => v.id === id).chance * m[id] * boost);
export function rollVariant(m, boost = 1) {
  const r = rng.r();
  if (r < variantChance('golden', m, boost)) return VARIANTS[2];
  if (r < variantChance('golden', m, boost) + variantChance('shiny', m, boost)) return VARIANTS[1];
  return VARIANTS[0];
}
export const newVariants = [];
function noteVariant(f, vr) {
  if (vr.id === 'normal') return;
  const v = S.vars[f.id] || (S.vars[f.id] = { shiny: 0, golden: 0 });
  newVariants.push({ f, vr, first: !v[vr.id] });
  v[vr.id]++;
}

// ---------------------------------------------------------------- big bites (reeling mini-game)
export const bigBiteChance = (m = mods()) => Math.min(0.35, BIG_BITE * m.bigBite);
function startFight(m) {
  const pool = fishPool(m).slice(-4);
  // big bites are one of the four rarest kinds that can bite, leaning rare
  const ws = pool.map(p => p.w ** 0.35), tot = ws.reduce((a, w) => a + w, 0);
  let r = rng.r() * tot, i = 0;
  while (i < pool.length - 1 && (r -= ws[i]) >= 0) i++;
  const f = pool[i].f, idx = FISH.indexOf(f);
  const lo = m.fightSize ? 0.75 : 0.55, roll = lo + (1 - lo) * rng.r();
  let kg = f.kg[0] + (f.kg[1] - f.kg[0]) * roll;
  if (rng.r() < (m.fightSize ? 0.16 : 0.08)) kg *= 1 + 0.3 * rng.r();
  S.fight = { id: f.id, kg, vr: rollVariant(m, FIGHT_VARIANT_BOOST).id, prog: 0.35, t: FIGHT_TIME, max: FIGHT_TIME, pull: (0.1 + 0.24 * idx / (FISH.length - 1)) * m.pullMult, taps: 0 };
  S.st.fights++;
  S.st.clicks++; S.st.clicksAll++;
  return { fight: true, f };
}
// one tap while a fish is on the line
export function reel() {
  const F = S.fight;
  if (!F) return { none: true };
  F.prog = Math.min(1, F.prog + REEL_TAP * mods().reelPow);
  F.taps++;
  if (F.prog >= 1) return endFight(true);
  return { reeling: true, prog: F.prog };
}
function fightTick(dt) {
  const F = S.fight, m = mods();
  F.prog -= (F.pull - m.autoReel) * dt;
  F.t -= dt;
  if (F.prog >= 1) endFight(true);
  else if (F.prog <= 0 || F.t <= 0) endFight(false);
}
function endFight(win) {
  const F = S.fight, f = FISH.find(x => x.id === F.id);
  S.fight = null;
  if (!win) { events.push({ type: 'fight', win: false, f }); return { lost: true, f }; }
  const vr = VARIANTS.find(x => x.id === F.vr) || VARIANTS[0];
  const m = mods(), v = fishValue(f, m) * F.kg / f.mean * m.fightMult * vr.mult;
  noteVariant(f, vr);
  S.bag.n += 1; S.bag.v += v;
  S.caught[f.id] = (S.caught[f.id] | 0) + 1;
  if (FISH.indexOf(f) > S.st.bestFish) S.st.bestFish = FISH.indexOf(f);
  S.st.fish++; S.st.fishAll++; S.st.fightsWon++; S.st.fightsWonAll++;
  const old = S.rec[f.id];
  const record = !old || F.kg > old.kg;
  if (record) S.rec[f.id] = { kg: F.kg, day: S.st.daysAll + 1, village: companyName() };
  events.push({ type: 'fight', win: true, f, kg: F.kg, v, vr, record: record && !!old, first: !old, monster: F.kg > f.kg[1] });
  return { landed: true, f, kg: F.kg, v };
}
export const hooksOf = m => Math.max(1, Math.floor(m.hooks * m.hookMult));
// average value of one cast, for display
export function clickValue(m = mods()) {
  const pool = fishPool(m), tot = pool.reduce((a, p) => a + p.w, 0);
  return pool.reduce((a, p) => a + fishValue(p.f, m) * p.w / tot, 0) * hooksOf(m) + m.clickPct * cps(m);
}
// which fish can bite now, and how likely each is
export function fishPool(m = mods()) {
  const pool = FISH.map((f, i) => ({ f, w: f.tier <= m.tier ? f.w * m.luck ** i : 0 })).filter(p => p.w > 0);
  if (m.trophy > 1) for (const p of pool.slice(-2)) p.w *= m.trophy;
  return pool;
}
export const walkTime = (m = mods()) => WALK_TIME / m.walk;

// ---------------------------------------------------------------- costs
export function priceOf(id, m = mods(), n = 1, owned = S.b[id]) {
  const b = BUILDINGS.find(x => x.id === id);
  const p0 = b.base * m.costMult * COST_GROWTH ** owned;
  return n === 1 ? p0 : p0 * (COST_GROWTH ** n - 1) / (COST_GROWTH - 1);
}
export function maxAffordable(id, m = mods()) {
  const p0 = priceOf(id, m);
  if (S.c < p0) return 0;
  return Math.floor(Math.log(S.c * (COST_GROWTH - 1) / p0 + 1) / Math.log(COST_GROWTH));
}
// what the current buy setting would buy: { n, cost }
export function buyPlan(id, m = mods()) {
  if (S.opt.buy === 'max') { const n = Math.max(1, maxAffordable(id, m)); return { n, cost: priceOf(id, m, n) }; }
  return { n: S.opt.buy, cost: priceOf(id, m, S.opt.buy) };
}
export const forkTaken = u => u.fork ? u.fork.split('|').find(id => id !== u.id && S.u[id]) : null;
export const upgradeVisible = u => !S.u[u.id] && u.req(S) && !forkTaken(u);
// switch a fork choice for half the price of the other option
export function swapFork(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || S.u[id]) return false;
  const other = forkTaken(u);
  if (!other || S.c < u.cost * 0.5) return false;
  S.c -= u.cost * 0.5; delete S.u[other]; S.u[id] = true;
  return true;
}
// a building shows once you have earned a good part of its price (or own it); the next one shows as ???
export function buildingState(i) {
  const b = BUILDINGS[i];
  if (S.b[b.id] > 0 || S.st.earned >= b.base * 0.4 || S.c >= b.base * 0.4) return 'open';
  if (i === 0 || BUILDINGS.slice(0, i).every((x, j) => S.b[x.id] > 0 || S.st.earned >= x.base * 0.4)) return 'hidden';
  return 'none';
}

// ---------------------------------------------------------------- earning
function earn(x) { S.c += x; S.st.earned += x; S.st.earnedAll += x; }

export function log(p, text) {
  S.chat.unshift({ t: clockText(), p, text });
  if (S.chat.length > 40) S.chat.length = 40;
}

// ---------------------------------------------------------------- tick
let slow = 0;
export function tick(dt) {
  const m = mods();
  const c = cps(m);
  earn(c * dt);
  if (c > S.st.cpsBest) S.st.cpsBest = c;
  S.st.time += dt;

  // the clock: a "night" is counted each time 06:00 comes round
  const before = hour();
  S.clock = (S.clock + dt) % DAY_LEN;
  const after = hour();
  if (before < 6 && after >= 6) { S.st.days++; S.st.daysAll++; }

  if (S.trip) tripTick(dt);
  if (S.fight) fightTick(dt);

  // buffs
  for (const b of S.buffs) b.t -= dt;
  S.buffs = S.buffs.filter(b => b.t > 0);

  // sticky notes
  if (S.note) { S.note.t -= dt; if (S.note.t <= 0) S.note = null; }
  else {
    S.noteT -= dt * m.noteFreq * (isNight() ? 1.3 : 1);
    if (S.noteT <= 0) {
      S.noteT = 60 + rng.r() * 120;
      S.note = { x: 0.08 + rng.r() * 0.84, y: 0.15 + rng.r() * 0.7, t: 13 * m.noteLife, pw: NOTE_PASSWORDS[Math.floor(rng.r() * NOTE_PASSWORDS.length)] };
    }
  }

  // (village gossip was replaced by the trophy wall; old chat state is left alone)
  if (false) {
    S.chatT = 45 + rng.r() * 75;
    const ok = CHAT.map((c, i) => [c, i]).filter(([c]) => c.when(S));
    const fresh = ok.filter(([, i]) => !S.chatSeen[i]);
    const pool = fresh.length ? fresh : ok;
    if (pool.length) {
      const [msg, i] = pool[fresh.length ? fresh.length - 1 : Math.floor(rng.r() * pool.length)];
      S.chatSeen[i] = 1;
      log(PEOPLE[msg.p], msg.t);
    }
  }

  slow += dt;
  if (slow >= 1) { slow = 0; checkAch(); }
}

export const newAch = [];
function checkAch() {
  for (const a of ACHIEVEMENTS) if (!S.ach[a.id] && a.test(S)) { S.ach[a.id] = 1; newAch.push(a); }
}

// ---------------------------------------------------------------- actions
// clicking the lake: catch fish into your basket (nothing while you are at the market)
export const newFish = [];
export function click() {
  const m = mods();
  if (S.trip && !S.trip.van) return { busy: true };
  if (S.fight) return reel();
  const space = m.cap - S.bag.n;
  if (space <= 0) return { full: true };
  if (rng.r() < bigBiteChance(m)) return startFight(m);
  const pool = fishPool(m), tot = pool.reduce((a, p) => a + p.w, 0);
  const n = Math.min(hooksOf(m), space), got = [], kgs = [], vrs = [];
  let value = 0;
  for (let k = 0; k < n; k++) {
    let r = rng.r() * tot;
    const f = (pool.find(p => (r -= p.w) < 0) || pool[0]).f;
    const kg = rollKg(f), vr = rollVariant(m), v = fishValue(f, m) * kg / f.mean * vr.mult;
    noteVariant(f, vr);
    vrs.push(vr);
    value += v;
    const old = S.rec[f.id];
    if (!old || kg > old.kg) {
      S.rec[f.id] = { kg, day: S.st.daysAll + 1, village: companyName() };
      if (old) newRecords.push({ f, kg, old: old.kg, monster: kg > f.kg[1] });
    }
    if (!S.caught[f.id]) newFish.push(f);
    kgs.push(kg);
    S.caught[f.id] = (S.caught[f.id] | 0) + 1;
    if (FISH.indexOf(f) > S.st.bestFish) S.st.bestFish = FISH.indexOf(f);
    got.push(f);
  }
  value += m.clickPct * cps(m);
  S.bag.n += n; S.bag.v += value;
  S.st.clicks++; S.st.clicksAll++; S.st.fish += n; S.st.fishAll += n;
  let bi = 0;
  got.forEach((f, i) => { if (vrs[i].mult > vrs[bi].mult || (vrs[i].mult === vrs[bi].mult && (FISH.indexOf(f) > FISH.indexOf(got[bi]) || (f === got[bi] && kgs[i] > kgs[bi])))) bi = i; });
  const best = got[bi], bestKg = kgs[bi];
  S.lastCatch = { id: best.id, n, t: S.st.time };
  if (m.autoSell && S.bag.n >= m.cap) { const v = S.bag.v * 0.9; S.bag = { n: 0, v: 0 }; pay(v, 'auto'); }
  return { fish: got, best, bestKg, bestVar: vrs[bi], value, n };
}
// walk to the fishmonger: go, sell, come back
// with the Fishmonger's van the catch goes into the van straight away and you keep fishing
export function goSell() {
  if (S.trip || S.fight || S.bag.n <= 0) return false;
  const m = mods(), w = walkTime(m);
  S.trip = { phase: 'go', t: w, len: w, van: !!m.van, cargo: S.bag.v * (m.van ? 0.85 : 1) };
  S.bag = { n: 0, v: 0 };
  return true;
}
// sales are reported to the UI through `events` so it can show them off
export const events = [];
function pay(v, how = 'trip') {
  earn(v); S.st.clickEarned += v;
  S.st.trips++; S.st.tripsAll++;
  events.push({ type: 'sale', v, how });
  return v;
}
export let lastSale = 0;
function tripTick(dt) {
  const T = S.trip;
  T.t -= dt;
  if (T.t > 0) return;
  if (T.phase === 'go') { lastSale = pay(T.cargo || 0, T.van ? 'van' : 'trip'); T.cargo = 0; T.phase = 'sell'; T.t = 0.8 + mods().sellTime; T.len = T.t; T.sold = lastSale; }
  else if (T.phase === 'sell') { T.phase = 'back'; T.t = walkTime(); T.len = T.t; }
  else S.trip = null;
}

export function buyBuilding(id) {
  const m = mods();
  const { n, cost } = buyPlan(id, m);
  if (S.c < cost) return 0;
  const first = S.b[id] === 0;
  S.c -= cost; S.b[id] += n;
  if (first) { const b = BUILDINGS.find(x => x.id === id); log('You', `New: ${b.name}. ${b.desc}`); }
  return n;
}

export function buyUpgrade(id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || !upgradeVisible(u) || S.c < u.cost) return false;
  S.c -= u.cost; S.u[id] = true;
  return true;
}

export function buyPerk(id) {
  const p = PERKS.find(x => x.id === id);
  if (!p) return false;
  const l = S.fw.perk[id] | 0;
  if (l >= p.max || S.fw.pts < p.cost(l)) return false;
  S.fw.pts -= p.cost(l); S.fw.perk[id] = l + 1;
  return true;
}

export function clickNote() {
  if (!S.note) return null;
  S.note = null;
  S.st.notes++; S.st.notesAll++;
  const m = mods();
  let w = NOTE_EFFECTS.reduce((a, e) => a + e.w, 0) * rng.r();
  const e = NOTE_EFFECTS.find(x => (w -= x.w) < 0) || NOTE_EFFECTS[0];
  if (e.id === 'cash') {
    const g = Math.min(S.c * 0.2, cps(m) * 480) + 25;
    earn(g);
    return { e, text: `Golden fish! +${fmt(g)} coins` };
  }
  const dur = e.dur * m.noteDur;
  const old = S.buffs.find(b => b.id === e.id);
  if (old) old.t = Math.max(old.t, dur); else S.buffs.push({ id: e.id, t: dur, max: dur });
  return { e, text: `${e.name}: ${e.text.replace(/\d+ s$/, Math.round(dur) + ' s')}` };
}

// ---------------------------------------------------------------- reboot (prestige)
export function rebootGain() { return Math.floor((S.st.earned / 1e9) ** 0.33); }
export function companyName(n = S.fw.reboots) { return COMPANIES[Math.min(n, COMPANIES.length - 1)] + (n >= COMPANIES.length ? ` ${n - COMPANIES.length + 2}` : ''); }
export function reboot() {
  const g = rebootGain();
  if (g < 1) return 0;
  const carry = { fw: S.fw, ach: S.ach, opt: S.opt, st: S.st, caught: S.caught, rec: S.rec, vars: S.vars };
  carry.fw.pts += g; carry.fw.total += g; carry.fw.reboots++;
  S = fresh(carry);
  log('You', `You hand the old village to your friends and found ${companyName()} further down the valley. Heritage +${g}.`);
  return g;
}

// ---------------------------------------------------------------- offline
export function catchUp(seconds) {
  const m = mods();
  const s = Math.min(seconds, m.offlineCap);
  if (s < 10) return null;
  const g = baseCps(m) * s * m.offline;
  earn(g);
  const nights = Math.floor(s / DAY_LEN);
  S.st.days += nights; S.st.daysAll += nights;
  S.clock = (S.clock + s) % DAY_LEN;
  S.buffs = []; S.note = null; S.fight = null;
  if (S.trip) { if (S.trip.phase === 'go') pay(S.trip.cargo || 0, 'away'); S.trip = null; }
  return { away: seconds, counted: s, gain: g, rate: m.offline };
}

// ---------------------------------------------------------------- save / load
function merge(def, x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return def;
  for (const k of Object.keys(def)) {
    if (!Object.prototype.hasOwnProperty.call(x, k)) continue;
    const d = def[k], v = x[k];
    if (typeof d === 'number') { if (typeof v === 'number' && Number.isFinite(v)) def[k] = v; }
    else if (typeof d === 'boolean') { if (typeof v === 'boolean') def[k] = v; }
    else if (typeof d === 'string') { if (typeof v === 'string') def[k] = v; }
    else if (Array.isArray(d)) { if (Array.isArray(v)) def[k] = v; }
    else if (d === null) def[k] = v && typeof v === 'object' ? v : null;
    else if (d && typeof d === 'object' && v && typeof v === 'object' && !Array.isArray(v)) {
      if (Object.keys(d).length === 0) {
        for (const [kk, vv] of Object.entries(v)) if (!['__proto__', 'constructor', 'prototype'].includes(kk) && ['number', 'boolean'].includes(typeof vv)) d[kk] = vv;
      } else merge(d, v);
    }
  }
  return def;
}

export function sanitize(x) {
  const s = merge(fresh(), x);
  for (const k of Object.keys(s.b)) s.b[k] = Math.max(0, Math.floor(s.b[k]));
  for (const k of Object.keys(s.u)) if (!UPGRADES.find(u => u.id === k) || s.u[k] !== true) delete s.u[k];
  for (const k of Object.keys(s.fw.perk)) { const p = PERKS.find(q => q.id === k); if (!p) delete s.fw.perk[k]; else s.fw.perk[k] = Math.max(0, Math.min(p.max, Math.floor(s.fw.perk[k]) || 0)); }
  s.buffs = s.buffs.filter(b => b && ['over', 'admin', 'sale'].includes(b.id) && Number.isFinite(b.t)).map(b => ({ id: b.id, t: Math.min(b.t, 600), max: Number.isFinite(b.max) ? b.max : b.t }));
  s.note = null;
  s.bag = { n: Math.max(0, Math.floor(s.bag.n)), v: Math.max(0, s.bag.v) };
  if (s.trip && !['go', 'sell', 'back'].includes(s.trip.phase)) s.trip = null;
  if (s.trip) s.trip = { phase: s.trip.phase, t: Math.min(60, Math.max(0, +s.trip.t || 0)), len: Math.max(0.1, +s.trip.len || 1), sold: +s.trip.sold || 0, van: s.trip.van === true, cargo: Math.max(0, +s.trip.cargo || 0) };
  for (const u of UPGRADES) if (u.fork && s.u[u.id]) { const other = u.fork.split('|').find(id => id !== u.id); if (s.u[other]) delete s.u[other]; }
  for (const k of Object.keys(s.caught)) if (!FISH.find(f => f.id === k)) delete s.caught[k]; else s.caught[k] = Math.max(0, Math.floor(s.caught[k]));
  s.lastCatch = null;
  s.fight = null;
  s.vars = {};
  if (x && x.vars && typeof x.vars === 'object') for (const f of FISH) { const v = x.vars[f.id]; if (v && typeof v === 'object') s.vars[f.id] = { shiny: Math.max(0, Math.floor(+v.shiny || 0)), golden: Math.max(0, Math.floor(+v.golden || 0)) }; }
  s.rec = x && x.rec && typeof x.rec === 'object' && !Array.isArray(x.rec) ? Object.fromEntries(Object.entries(x.rec).filter(([k]) => FISH.some(f => f.id === k))) : {};
  for (const k of Object.keys(s.rec)) { const r = s.rec[k], f = FISH.find(x => x.id === k); if (!f || !r || typeof r !== 'object' || !(r.kg > 0) || r.kg > f.kg[1] * 1.31) delete s.rec[k]; else s.rec[k] = { kg: +r.kg, day: Math.max(1, Math.floor(+r.day || 1)), village: typeof r.village === 'string' ? r.village.slice(0, 40) : '' }; }
  s.chat = s.chat.filter(c => c && typeof c.text === 'string' && typeof c.p === 'string').slice(0, 40).map(c => ({ t: String(c.t || ''), p: c.p, text: c.text }));
  if (![1, 10, 100, 'max'].includes(s.opt.buy)) s.opt.buy = 1;
  s.clock = ((s.clock % DAY_LEN) + DAY_LEN) % DAY_LEN;
  s.c = Math.max(0, s.c);
  return s;
}

export function save(store) {
  S.t = Date.now();
  try { store.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch { return false; }
}
export function load(store) {
  try { const raw = store.getItem(SAVE_KEY); if (raw) { S = sanitize(JSON.parse(raw)); return true; } } catch { }
  S = fresh(); return false;
}
export function exportSave() {
  S.t = Date.now();
  return 'LL1:' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
}
export function importSave(str) {
  str = String(str).trim();
  if (str.startsWith('LL1:')) str = str.slice(4);
  S = sanitize(JSON.parse(decodeURIComponent(escape(atob(str)))));
}
