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
  const G = fn => p.evaluate(`import('/js/game.js').then(G => (${fn})(G))`);
  await p.goto(URL); await p.waitForTimeout(300);
  ok('first visit shows How to play', (await p.textContent('#modal')).includes('How to play'));
  await p.click('button[data-a=closeModal]');
  for (let i = 0; i < 15; i++) await p.click('#scenewrap');
  ok('clicking the desk earns', await G(G => G.S.c >= 15 && G.S.st.clicks === 15));
  await p.click('.bld[data-v=mop]');
  ok('buy a building', await G(G => G.S.b.mop === 1));
  await G(G => { G.S.c = 1e4; });
  await p.waitForTimeout(200);
  await p.click('button[data-a=up][data-v=clk1]');
  ok('buy an upgrade', await G(G => G.S.u.clk1 === true && G.clickValue() >= 2));
  await p.click('button[data-a=qty][data-v="10"]'); await p.click('.bld[data-v=mop]');
  ok('buy ×10', await G(G => G.S.b.mop === 11));
  await p.click('button[data-a=qty][data-v="1"]');
  // sticky note
  await G(G => { G.S.note = { x: .5, y: .5, t: 10, pw: 'x' }; });
  await p.waitForTimeout(200);
  await p.click('#note', { force: true });
  ok('sticky note gives a bonus', await G(G => G.S.st.notes === 1 && G.S.note === null));
  // day / night
  ok('night multiplier', await G(G => { G.S.clock = 0; return G.isNight() && G.mods().time === 1.3; }));
  ok('day multiplier', await G(G => { G.S.clock = 300; return !G.isNight() && G.mods().time === 0.8; }));
  // export / wipe / import
  await p.click('button[data-a=tab][data-v=opt]'); await p.click('button[data-a=export]'); await p.waitForTimeout(100);
  const code = await p.inputValue('#saveText');
  ok('export gives a code', code.startsWith('NS1:'));
  await p.click('button[data-a=wipe]'); await p.click('button[data-a=wipe]');
  ok('wipe', await G(G => G.S.b.mop === 0 && G.S.st.clicks === 0));
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', code); await p.click('button[data-a=import]');
  ok('import restores', await G(G => G.S.b.mop === 11 && G.S.u.clk1 === true));
  await p.click('button[data-a=tab][data-v=opt]'); await p.fill('#saveText', 'nonsense'); await p.click('button[data-a=import]');
  ok('bad import shows a message', await p.isVisible('#modal .box'));
  await p.click('button[data-a=closeModal]');
  // reboot
  await G(G => { G.S.st.earned = 1e12; });
  await p.waitForTimeout(200);
  await p.click('button[data-a=tab][data-v=reboot]');
  await p.click('button[data-a=reboot]'); await p.waitForTimeout(100); await p.click('button[data-a=reboot]');
  ok('reboot gives firmware and a new company', await G(G => G.S.fw.pts === 9 && G.S.fw.reboots === 1 && G.S.b.mop === 0 && G.companyName() === 'Smith & Daughters'));
  await p.click('button[data-a=tab][data-v=reboot]');
  await p.click('button[data-a=perk][data-v=quick]');
  ok('buy a perk', await G(G => G.S.fw.perk.quick === 1 && G.S.fw.pts === 6));
  // boss key
  await p.keyboard.press('Escape'); ok('Esc shows the spreadsheet', await p.isVisible('#boss'));
  ok('tab title disguised', (await p.title()).startsWith('Q3'));
  await p.keyboard.press('Escape'); ok('Esc hides it', !(await p.isVisible('#boss')) && (await p.title()) === 'Night Shift');
  // offline (fresh context so the unload save does not overwrite the old timestamp)
  const saved = await G(G => { G.S.b.intern = 10; G.save(localStorage); const x = JSON.parse(localStorage.getItem(G.SAVE_KEY)); x.t -= 3600e3; return JSON.stringify(x); });
  await ctx.close();
  ctx = await b.newContext({ viewport: { width: 1300, height: 900 }, storageState: { cookies: [], origins: [{ origin: URL.replace(/\/$/, ''), localStorage: [{ name: 'night-shift-save-1', value: saved }] }] } });
  p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(500);
  ok('welcome back after an hour', (await p.textContent('#modal')).includes('Welcome back'));
  // damaged save
  const r = await G(G => { const s = G.sanitize(JSON.parse('{"c":"lots","b":{"mop":-3,"intern":2.5},"u":{"clk1":true,"fake":true,"__proto__":{"x":1}},"fw":{"perk":{"boost":99,"nope":1}},"buffs":[{"id":"over","t":1e9},{"id":"evil","t":5}],"opt":{"buy":7}}')); return { c: s.c, mop: s.b.mop, intern: s.b.intern, u: Object.keys(s.u), boost: s.fw.perk.boost, nope: 'nope' in s.fw.perk, buffs: s.buffs.length, t: s.buffs[0].t, buy: s.opt.buy, polluted: ({}).x }; });
  ok('damaged save repaired ' + JSON.stringify(r), r.c === 0 && r.mop === 0 && r.intern === 2 && r.u.join() === 'clk1' && r.boost === 20 && !r.nope && r.buffs === 1 && r.t === 600 && r.buy === 1 && r.polluted === undefined);
  console.log(errs.join('\n') || 'no page errors');
  await b.close();
  process.exit(fails || errs.length ? 1 : 0);
})();
