// A bot plays one company and prints when things happen.
// node tools/sim.mjs [hours=12] [clickMinutes=5] [noteChance=0.6] [perksJSON] [seed]
import * as G from '../js/game.js';
import { BUILDINGS, UPGRADES } from '../js/data.js';

const hours = +(process.argv[2] || 12), clickMin = +(process.argv[3] || 5), noteP = +(process.argv[4] || 0.6);
let seed = +(process.argv[6] || 1);
G.rng.r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
G.setState(G.fresh());
if (process.argv[5]) { const fw = { pts: 0, total: 0, reboots: 1, perk: JSON.parse(process.argv[5]) }; G.setState(G.fresh({ fw, ach: {}, opt: G.S.opt, st: G.S.st })); }

const marks = [];
const mark = (k) => { if (!marks.find(x => x.k === k)) marks.push({ k, t: G.S.st.time }); };

// best value purchase: lowest (cost / extra cps) + time to afford
function policy() {
  for (let guard = 0; guard < 200; guard++) {
    const S = G.S, m = G.mods(), base = G.cps(m) || 0.1;
    let best = null;
    const consider = (kind, id, cost, gain) => {
      if (gain <= 0) return;
      const score = cost / gain + Math.max(0, cost - S.c) / base;
      if (!best || score < best.score) best = { kind, id, cost, score };
    };
    BUILDINGS.forEach((b, i) => {
      if (G.buildingState(i) !== 'open') return;
      const cost = G.priceOf(b.id, m);
      S.b[b.id]++; const after = G.cps(G.mods()); S.b[b.id]--;
      consider('b', b.id, cost, after - base);
    });
    for (const u of UPGRADES) {
      if (!G.upgradeVisible(u)) continue;
      S.u[u.id] = true; const mm = G.mods(); const after = G.cps(mm) + (u.kind === 'click' && G.S.st.time < clickMin * 60 ? G.clickValue(mm) * 6 : 0); delete S.u[u.id];
      const gain = after - base - (u.kind === 'click' && G.S.st.time < clickMin * 60 ? G.clickValue(m) * 6 : 0);
      consider('u', u.id, u.cost, gain > 0 ? gain : base * 0.02); // utility upgrades still worth a little
    }
    if (!best || best.cost > S.c) return;
    if (best.kind === 'b') { S.opt.buy = 1; G.buyBuilding(best.id); } else G.buyUpgrade(best.id);
  }
}

const step = 0.25, end = hours * 3600;
let clickAcc = 0, last = 0;
while (G.S.st.time < end) {
  G.tick(step);
  const S = G.S;
  if (S.st.time < clickMin * 60) { clickAcc += step * 6; while (clickAcc >= 1) { clickAcc--; const r = G.click(); if (r.full) G.goSell(); } }
  else if (S.bag.n > 0 && !S.trip) G.goSell();
  if (S.note && S.note.t < 12 && !S.note.seen) { S.note.seen = 1; if (G.rng.r() < noteP) G.clickNote(); }
  if (Math.floor(S.st.time) !== Math.floor(S.st.time - step)) policy();
  BUILDINGS.forEach(b => { if (S.b[b.id] > 0) mark('first ' + b.name); });
  for (const e of [1e6, 1e9, 1e12, 1e15, 1e18]) if (S.st.earned >= e) mark('earned ' + G.fmt(e));
  if (S.st.time - last >= 3600) {
    last = S.st.time;
    console.log(`[${G.fmtTime(S.st.time)}] cps ${G.fmt(G.cps())} earned ${G.fmt(S.st.earned)} firmware ${G.rebootGain()} upgrades ${Object.keys(S.u).length} ach ${Object.keys(S.ach).length} | ` + BUILDINGS.filter(b => S.b[b.id]).map(b => b.id + ' ' + S.b[b.id]).join(', '));
  }
}
for (const x of marks) console.log(G.fmtTime(x.t).padStart(8), x.k);
console.log('fish caught', G.S.st.fish, 'trips', G.S.st.trips, 'best fish', G.S.st.bestFish, 'notes clicked', G.S.st.notes, 'days', G.S.st.days, 'firmware on reboot', G.rebootGain());
