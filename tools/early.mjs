// How fast does an ACTIVE player get strong? Clicks the lake N times a second the whole time,
// sells when full, buys the best value thing each second (same policy as sim.mjs).
// node tools/early.mjs [minutes=30] [clicksPerSecond=5]
import * as G from '../js/game.js?v=0';
import { BUILDINGS, UPGRADES } from '../js/data.js?v=0';
const mins = +(process.argv[2] || 30), cps = +(process.argv[3] || 5);
let seed = 11; G.rng.r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
G.setState(G.fresh());
function policy() {
  for (let guard = 0; guard < 200; guard++) {
    const S = G.S, m = G.mods(), base = G.cps(m) + G.clickValue(m) * cps * 0.6 || 0.1;
    let best = null;
    const consider = (kind, id, cost, gain) => { if (gain <= 0) return; const sc = cost / gain + Math.max(0, cost - S.c) / base; if (!best || sc < best.sc) best = { kind, id, cost, sc }; };
    BUILDINGS.forEach((b, i) => { if (G.buildingState(i) !== 'open') return; S.b[b.id]++; const after = G.cps(G.mods()); S.b[b.id]--; consider('b', b.id, G.priceOf(b.id, m), after - G.cps(m)); });
    for (const u of UPGRADES) { if (!G.upgradeVisible(u)) continue; S.u[u.id] = true; const mm = G.mods(); const after = G.cps(mm) + G.clickValue(mm) * cps * 0.6; delete S.u[u.id]; consider('u', u.id, u.cost, Math.max(after - base, base * 0.03)); }
    if (!best || best.cost > S.c) return;
    if (best.kind === 'b') { S.opt.buy = 1; G.buyBuilding(best.id); } else G.buyUpgrade(best.id);
  }
}
const step = 0.25; let acc = 0, next = 60;
const S = () => G.S;
while (S().st.time < mins * 60) {
  G.tick(step);
  acc += step * cps;
  while (acc >= 1) { acc--; const r = G.click(); if (r.full) G.goSell(); }
  if (Math.floor(S().st.time) !== Math.floor(S().st.time - step)) policy();
  if (S().st.time >= next) {
    next += [1, 2, 5].includes(next / 60) ? 60 : next < 600 ? 120 : 300;
    const m = G.mods(), tree = UPGRADES.filter(u => u.tree && S().u[u.id]).length;
    console.log(`${String(Math.round(S().st.time / 60)).padStart(3)} min | earned ${G.fmt(S().st.earned).padStart(7)} | idle ${G.fmt(G.cps(m)).padStart(6)}/s | per cast ${G.fmt(G.clickValue(m)).padStart(6)} | basket ${m.cap} | tree ${tree} | best fish ${S().st.bestFish} | ` +
      BUILDINGS.filter(b => S().b[b.id]).map(b => b.id + ' ' + S().b[b.id]).join(' '));
  }
}
