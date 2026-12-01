// Functional browser test. Serve the repo first: python3 -m http.server 8766, then: node tools/browser-test.cjs
const { chromium } = require('playwright');
const URL = process.env.URL || 'http://localhost:8766/';
(async () => {
  const b = await chromium.launch();
  let ctx = await b.newContext({ viewport: { width: 1300, height: 900 } });
  let p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let fails = 0;
  const ok = (name, cond) => { if (!cond) fails++; console.log((cond ? 'ok   ' : 'FAIL ') + name); };
  // the game loads its modules with a ?v= version; import the same address so we get the same module
  const G = fn => p.evaluate(`import('/js/game.js?' + document.querySelector('script[type=module]').src.split('?')[1]).then(G => (${fn})(G))`);
  await p.goto(URL); await p.waitForTimeout(300);
  ok('first visit shows the welcome', (await p.textContent('#modal')).includes('Welcome to Lantern Lake'));
  await p.click('button[data-a=closeModal]');
  // no surprise big bites in the ordinary checks (the random roll never goes below 3%)
  await G(G => { const r = Math.random; G.rng.r = () => 0.031 + r() * 0.969; });
  // every cast hooks a fish that has to be reeled in: keep tapping until the basket is full
  for (let i = 0; i < 80 && !(await G(G => G.S.bag.n >= 10)); i++) await p.click('#scenewrap', { position: { x: 600, y: 330 } });
  ok('reeling fills the basket up to its size', await G(G => G.S.bag.n === 10 && G.S.bag.v >= 10 && !G.S.fight && G.S.c === 0));
  ok('a full basket shows the sell button pulsing', await p.isVisible('#bank .sellwrap.pulse'));
  await p.click('#bank .sell', { force: true });
  ok('selling starts the walk', await G(G => G.S.trip && G.S.trip.phase === 'go'));
  await p.click('#scenewrap', { position: { x: 600, y: 330 } });
  ok('no fishing while at the fishmonger', await G(G => G.S.bag.n === 0 && !G.S.fight && G.S.trip.cargo >= 10));
  await p.waitForTimeout(8500);
  ok('walk there, sell, walk back', await G(G => !G.S.trip && G.S.bag.n === 0 && G.S.c >= 10 && G.S.st.trips === 1));
  await G(G => { G.S.c = 1e4; });
  await p.waitForTimeout(200);
  await p.click('.bld[data-v=rod]');
  ok('buy a building', await G(G => G.S.b.rod === 1));
  await p.click('button[data-a=up][data-v=bag1]');
  ok('basket upgrade', await G(G => G.S.u.bag1 === true && G.mods().cap === 20));
  // the tackle tree: forks are one-or-the-other, switching costs half
  const fork = await G(G => {
    for (const id of ['bait1', 'hook1', 'luckr0', 'bait2', 'hook2']) G.S.u[id] = true;
    G.S.c = 1e6;
    const a = G.buyUpgrade('fork_fly'), b = G.buyUpgrade('fork_net');
    const flyHooks = G.hooksOf(G.mods());
    const sw = G.swapFork('fork_net');
    return { a, b, flyHooks, sw, fly: !!G.S.u.fork_fly, net: !!G.S.u.fork_net, netHooks: G.hooksOf(G.mods()), c: G.S.c };
  });
  ok('fork: only one side ' + JSON.stringify(fork), fork.a && !fork.b && fork.flyHooks === 1 && fork.sw && !fork.fly && fork.net && fork.netHooks === 6 && fork.c === 1e6 - 3e4 - 1.5e4);
  await p.click('button[data-a=upTab][data-v=tree]');
  ok('tree shows the branches', (await p.textContent('#upgrades')).includes('Carrying') && (await p.textContent('#upgrades')).includes('Your choice'));
  const vanT = await G(G => { G.S.u.fork_van = true; G.S.bag = { n: 5, v: 50 }; G.goSell(); const r = G.click(); return { van: G.S.trip.van, cargo: G.S.trip.cargo, fished: !r.busy && !!(r.hooked || r.landed) }; });
  ok('van: keep fishing while it drives ' + JSON.stringify(vanT), vanT.van && vanT.cargo === 42.5 && vanT.fished);
  await G(G => { G.S.trip = null; G.S.fight = null; delete G.S.u.fork_van; for (const id of ['bait1', 'hook1', 'luckr0', 'bait2', 'hook2', 'fork_net']) delete G.S.u[id]; G.S.bag = { n: 0, v: 0 }; });
  // ordinary fish: a pike needs several taps; leaving it alone lets it get away
  const fishFight = await G(G => {
    G.S.bag = { n: 0, v: 0 }; G.S.fight = null;
    const st = G.fightStats([{ id: 'pike', kg: 5, vr: 'normal' }], false);
    G.S.fight = { haul: [{ id: 'pike', kg: 5, vr: 'normal' }], big: false, need: st.need, pull: st.pull, t: st.time, max: st.time, prog: 0, taps: 0 };
    let taps = 0; while (G.S.fight && taps < 50) { G.reel(); taps++; }
    const landed = G.S.bag.n === 1;
    G.S.fight = { haul: [{ id: 'pike', kg: 5, vr: 'normal' }], big: false, need: st.need, pull: st.pull, t: st.time, max: st.time, prog: 0, taps: 0 };
    G.tick(st.time + 1);
    return { need: st.need, taps, landed, escaped: !G.S.fight && G.S.bag.n === 1 };
  });
  ok('a pike takes several taps; ignoring it lets it escape ' + JSON.stringify(fishFight), fishFight.need === 5 && fishFight.taps === 5 && fishFight.landed && fishFight.escaped);
  const easy = await G(G => { G.S.u.reel1 = G.S.u.reel4 = true; const m = G.mods(); const r = m.reelPow; delete G.S.u.reel1; delete G.S.u.reel4; return r; });
  ok('reel upgrades make taps stronger', easy === 2.25);
  await G(G => { G.S.bag = { n: 0, v: 0 }; });
  // big bites: a roll of 0 starts a fight; tapping lands it; running out of time loses it
  await G(G => { G.S.bag = { n: 0, v: 0 }; G.S.trip = null; const r = G.rng.r; let first = true; G.rng.r = () => (first ? (first = false, 0) : r()); });
  await p.click('#scenewrap', { position: { x: 600, y: 330 } });
  ok('a big bite starts a fight', await G(G => !!G.S.fight) && await p.isVisible('#reel'));
  for (let i = 0; i < 30; i++) { await p.click('#scenewrap', { position: { x: 600, y: 330 } }); if (!(await G(G => !!G.S.fight))) break; }
  ok('tapping lands the fish', await G(G => !G.S.fight && G.S.st.fightsWon === 1 && G.S.bag.n === 1 && G.S.bag.v > 0));
  const lost = await G(G => { const r = G.rng.r; let first = true; G.rng.r = () => (first ? (first = false, 0) : r()); G.click(); const on = !!G.S.fight; G.tick(11); return { on, gone: !G.S.fight, won: G.S.st.fightsWon }; });
  ok('waiting too long loses it ' + JSON.stringify(lost), lost.on && lost.gone && lost.won === 1);
  await G(G => { G.S.bag = { n: 0, v: 0 }; });
  ok('fish log lists what was caught', (await G(G => Object.keys(G.S.caught).length)) >= 1);
  await p.click('button[data-a=tab][data-v=trophy]');
  ok('trophy wall tab shows plaques', (await p.textContent('#tab')).includes('Trophy wall') && (await p.locator('.plaque:not(.empty)').count()) >= 1);
  const tw = await G(G => {
    delete G.S.rec.pike; const before = G.wallBonus(); G.S.rec.pike = { kg: 15, day: 1, village: 'x' }; const after = G.wallBonus();
    // sizes keep the average price: 4000 minnows should sell for about 4000 coins before bonuses
    let sum = 0; const n = 4000, f = { v: 1, kg: [0.02, 0.08], mean: 0.02 + 0.06 / 3 };
    for (let i = 0; i < n; i++) sum += G.rollKg(f) / f.mean;
    return { add: after - before, avg: sum / n };
  });
  ok('records raise the wall bonus and sizes keep the average ' + JSON.stringify(tw), Math.abs(tw.add - 0.05) < 1e-9 && tw.avg > 0.95 && tw.avg < 1.08);
  await p.click('button[data-a=qty][data-v="10"]'); await p.click('.bld[data-v=rod]');
  ok('buy ×10', await G(G => G.S.b.rod === 11));
  await p.click('button[data-a=qty][data-v="1"]');
  // golden fish
  await G(G => { G.S.note = { x: .5, y: .5, t: 10, pw: 'x' }; });
  await p.waitForTimeout(200);
  await p.click('#gfish', { force: true });
  ok('golden fish gives a bonus', await G(G => G.S.st.notes === 1 && G.S.note === null));
  // day / night
  ok('day multiplier', await G(G => { G.S.clock = 0; return !G.isNight() && G.mods().time === 1.2; }));
  ok('night multiplier', await G(G => { G.S.clock = 450; return G.isNight() && G.mods().time === 0.8; }));
  // export / wipe / import
  await p.click('button[data-a=tab][data-v=opt]'); await p.click('button[data-a=export]'); await p.waitForTimeout(100);
  const code = await p.inputValue('#saveText');
  ok('export gives a code', code.startsWith('LL1:'));
  await p.click('button[data-a=wipe]'); await p.click('button[data-a=wipe]');
  ok('wipe', await G(G => G.S.b.rod === 0 && G.S.st.clicks === 0));
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', code); await p.click('button[data-a=import]');
  ok('import restores', await G(G => G.S.b.rod === 11 && G.S.u.bag1 === true));
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', 'nonsense'); await p.click('button[data-a=import]');
  ok('bad import shows a message', await p.isVisible('#modal .box'));
  await p.click('button[data-a=closeModal]');
  // reboot
  await G(G => { G.S.st.earned = 1e12; });
  await p.waitForTimeout(200);
  await p.click('button[data-a=tab][data-v=reboot]');
  await p.click('button[data-a=reboot]'); await p.waitForTimeout(100); await p.click('button[data-a=reboot]');
  // shiny / golden variants
  const vt = await G(G => {
    const m = G.mods(), r = G.rng.r;
    G.rng.r = () => 0; const a = G.rollVariant(m).id;
    G.rng.r = () => 0.0002; const b = G.rollVariant(m).id;
    G.rng.r = () => 0.5; const c = G.rollVariant(m).id;
    G.rng.r = r;
    G.S.caught.trout = (G.S.caught.trout | 0) + 1; G.S.rec.trout = G.S.rec.trout || { kg: 2, day: 1, village: 'x' };
    G.S.vars.trout = { shiny: 2, golden: 0 };
    const saved = G.sanitize(JSON.parse(JSON.stringify(G.S)));
    return { a, b, c, kept: saved.vars.trout.shiny === 2 };
  });
  ok('variant rolls: golden, shiny, normal; kept in saves ' + JSON.stringify(vt), vt.a === 'golden' && vt.b === 'shiny' && vt.c === 'normal' && vt.kept);
  await p.click('button[data-a=tab][data-v=trophy]');
  await p.waitForTimeout(150);
  const plaque = p.locator('.plaque', { has: p.locator('button[data-v="trout:1"]') });
  await plaque.locator('button[data-v="trout:1"]').click();
  await p.waitForTimeout(150);
  ok('flip to the shiny trout', (await plaque.locator('img').getAttribute('alt')) === 'Shiny Trout');
  await plaque.locator('button[data-v="trout:1"]').click();
  await p.waitForTimeout(150);
  ok('golden trout not caught yet shows a silhouette', (await plaque.locator('img').getAttribute('alt')) === 'Not caught yet' && (await plaque.textContent()).includes('Chance per fish'));
  ok('records stay in the new village', await G(G => !!G.S.rec.pike));
  ok('new village gives heritage', await G(G => G.S.fw.pts === 9 && G.S.fw.reboots === 1 && G.S.b.rod === 0 && G.companyName() === 'Willowmere'));
  await p.click('button[data-a=tab][data-v=reboot]');
  await p.click('button[data-a=perk][data-v=quick]');
  ok('buy a perk', await G(G => G.S.fw.perk.quick === 1 && G.S.fw.pts === 6));
  // boss key
  await p.keyboard.press('Escape'); ok('Esc shows the spreadsheet', await p.isVisible('#boss'));
  ok('tab title disguised', (await p.title()).startsWith('Q3'));
  await p.keyboard.press('Escape'); ok('Esc hides it', !(await p.isVisible('#boss')) && (await p.title()) === 'Lantern Lake');
  // offline (fresh context so the unload save does not overwrite the old timestamp)
  const saved = await G(G => { G.S.b.boat = 10; G.save(localStorage); const x = JSON.parse(localStorage.getItem(G.SAVE_KEY)); x.t -= 3600e3; return JSON.stringify(x); });
  await ctx.close();
  ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, storageState: { cookies: [], origins: [{ origin: URL.replace(/\/$/, ''), localStorage: [{ name: 'lantern-lake-save-1', value: saved }] }] } });
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  ok('welcome back after an hour', (await p.textContent('#modal')).includes('Welcome back'));
  // damaged save
  const r = await G(G => { const s = G.sanitize(JSON.parse('{"c":"lots","b":{"rod":-3,"boat":2.5},"bag":{"n":-4,"v":"x"},"trip":{"phase":"teleport"},"caught":{"trout":3,"shark":9},"u":{"bag1":true,"fake":true,"__proto__":{"x":1}},"fw":{"perk":{"boost":99,"nope":1}},"buffs":[{"id":"over","t":1e9},{"id":"evil","t":5}],"opt":{"buy":7}}')); return { c: s.c, mop: s.b.rod, intern: s.b.boat, bag: s.bag.n, trip: s.trip, caught: Object.keys(s.caught).join(), u: Object.keys(s.u), boost: s.fw.perk.boost, nope: 'nope' in s.fw.perk, buffs: s.buffs.length, t: s.buffs[0].t, buy: s.opt.buy, polluted: ({}).x }; });
  ok('damaged save repaired ' + JSON.stringify(r), r.c === 0 && r.mop === 0 && r.intern === 2 && r.u.join() === 'bag1' && r.bag === 0 && r.trip === null && r.caught === 'trout' && r.boost === 20 && !r.nope && r.buffs === 1 && r.t === 600 && r.buy === 1 && r.polluted === undefined);
  console.log(errs.join('\n') || 'no page errors');
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
