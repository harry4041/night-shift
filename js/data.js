// All game content and numbers. game.js reads these; nothing here touches the DOM.

// ---------------------------------------------------------------- buildings
// base: first cost, cps: credits per second each. Cost rises ×1.15 per one owned.
export const COST_GROWTH = 1.15;
export const BUILDINGS = [
  { id: 'mop', name: 'Spare mop', plural: 'Spare mops', icon: '🧹', base: 12, cps: 0.1, desc: 'A second mop that keeps tidying while you are busy.' },
  { id: 'intern', name: 'Intern bot', plural: 'Intern bots', icon: '🤖', base: 110, cps: 0.9, desc: 'A little helper bot. Files, shreds, fetches.' },
  { id: 'coffee', name: 'Coffee machine', plural: 'Coffee machines', icon: '☕', base: 1.2e3, cps: 7, desc: 'Keeps the bots buzzing. Nobody asks where the beans come from.' },
  { id: 'printer', name: 'Printer', plural: 'Printers', icon: '🖨️', base: 1.4e4, cps: 45, desc: 'Prints invoices all night. Some of them are even real.' },
  { id: 'macro', name: 'Spreadsheet macro', plural: 'Spreadsheet macros', icon: '📊', base: 1.6e5, cps: 240, desc: 'Moves money from cell B to cell C. Mostly into cell C.' },
  { id: 'server', name: 'Server rack', plural: 'Server racks', icon: '🗄️', base: 1.9e6, cps: 1300, desc: 'Hums quietly in a cupboard everyone forgot about.' },
  { id: 'callc', name: 'Call centre', plural: 'Call centres', icon: '📞', base: 2.4e7, cps: 7000, desc: 'Robot voices selling extended warranties, politely.' },
  { id: 'it', name: 'IT department', plural: 'IT departments', icon: '💻', base: 3.2e8, cps: 4e4, desc: 'Have you tried turning the company off and on again?' },
  { id: 'mkt', name: 'Marketing team', plural: 'Marketing teams', icon: '📣', base: 4.6e9, cps: 2.3e5, desc: 'Sells things that do not exist yet. Then you make them.' },
  { id: 'legal', name: 'Legal department', plural: 'Legal departments', icon: '⚖️', base: 7e10, cps: 1.4e6, desc: 'Makes sure everything you do is technically allowed.' },
  { id: 'sub', name: 'Subsidiary', plural: 'Subsidiaries', icon: '🏢', base: 1.1e12, cps: 9e6, desc: 'A whole company that reports to you. It does not know that.' },
  { id: 'board', name: 'Board of directors', plural: 'Boards of directors', icon: '👔', base: 1.6e13, cps: 6e7, desc: 'They vote however your emails tell them to.' },
  { id: 'stock', name: 'Stock exchange', plural: 'Stock exchanges', icon: '📈', base: 2.5e14, cps: 4e8, desc: 'Line goes up. You are the line.' },
  { id: 'sat', name: 'Satellite network', plural: 'Satellite networks', icon: '🛰️', base: 4e15, cps: 2.7e9, desc: 'Wi-Fi for the whole planet, with a small fee.' },
  { id: 'orbit', name: 'Orbital data centre', plural: 'Orbital data centres', icon: '🌐', base: 7e16, cps: 1.9e10, desc: 'The cloud, but actually in the sky.' },
];

// ---------------------------------------------------------------- upgrades
// fx(m) changes the modifier object built in game.js (mods()).
// req(S) decides when the upgrade appears in the shop.
export const UPGRADES = [];
const U = (id, name, desc, cost, req, fx, kind = 'misc') => UPGRADES.push({ id, name, desc, cost, req, fx, kind });

// every building: Mk 2..Mk 10, each doubles it, unlocked at these counts
export const MK_AT = [1, 5, 25, 50, 100, 150, 200, 250, 300];
const MK_COST = [10, 50, 500, 5e4, 5e6, 5e8, 5e10, 5e12, 5e14];
for (const b of BUILDINGS) {
  MK_AT.forEach((at, k) => U(`${b.id}${k}`, `${b.name} Mk ${k + 2}`, `${b.plural} make ×2 credits.`, b.base * MK_COST[k],
    S => S.b[b.id] >= at, m => { m.b[b.id] *= 2; }, b.id));
}

// clicking
U('clk1', 'Microfibre mop', 'Clicking the desk gives ×2 credits.', 100, S => S.b.mop >= 1, m => { m.click *= 2; }, 'click');
U('clk2', 'Turbo bristles', 'Clicking the desk gives ×2 credits.', 500, S => S.b.mop >= 1, m => { m.click *= 2; }, 'click');
U('clk3', 'Polish module', 'Clicking the desk gives ×2 credits.', 1e4, S => S.b.mop >= 10, m => { m.click *= 2; }, 'click');
['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].forEach((r, k) => {
  const cost = 5e4 * 100 ** k;
  U(`cmac${k}`, `Click macro ${r}`, 'Each click also gives 1% of your credits per second.', cost, S => S.st.earned >= cost * 0.5 && S.st.clicks >= 50, m => { m.clickPct += 0.01; }, 'click');
});

// whole-office multipliers
['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].forEach((r, k) => {
  const cost = 2e4 * 60 ** k;
  U(`ot${k}`, `Overtime ${r}`, 'Everything makes ×1.2 credits.', cost, S => S.st.earned >= cost * 0.6, m => { m.all *= 1.2; }, 'all');
});

// day and night
U('blind1', 'Blackout blinds', 'Daytime slowdown is halved (×0.9 instead of ×0.8).', 2e5, S => S.st.days >= 1, m => { m.day = Math.max(m.day, 0.9); }, 'time');
U('blind2', 'Fake out-of-office', 'No daytime slowdown at all.', 5e8, S => S.u.blind1, m => { m.day = 1; }, 'time');
U('owl1', 'Night owl', 'Night bonus is ×1.5 instead of ×1.3.', 3e7, S => S.st.days >= 2, m => { m.night = Math.max(m.night, 1.5); }, 'time');
U('owl2', 'Lights off', 'Night bonus is ×2.', 3e11, S => S.u.owl1, m => { m.night = 2; }, 'time');

// sticky notes
U('luck1', 'Sticky fingers', 'Sticky notes turn up 25% more often.', 5e5, S => S.st.notes >= 3, m => { m.noteFreq *= 1.25; }, 'note');
U('luck2', 'Bright yellow', 'Sticky notes stay on screen twice as long.', 5e8, S => S.st.notes >= 10, m => { m.noteLife *= 2; }, 'note');
U('luck3', 'Post-it hoarder', 'Sticky note bonuses last ×1.5 longer.', 5e11, S => S.st.notes >= 25, m => { m.noteDur *= 1.5; }, 'note');
U('luck4', 'Password manager', 'Sticky notes turn up 25% more often.', 5e14, S => S.st.notes >= 60, m => { m.noteFreq *= 1.25; }, 'note');

// interns get better the more of the office you run
U('syn1', 'Intern mentoring', 'Intern bots make +5% for every other building you own.', 5e6, S => S.b.intern >= 25 && S.b.server >= 1, m => { m.internSyn += 0.05; }, 'intern');
U('syn2', 'Graduate scheme', 'Intern bots make another +5% for every other building you own.', 5e10, S => S.b.intern >= 100 && S.b.legal >= 1, m => { m.internSyn += 0.05; }, 'intern');

// ---------------------------------------------------------------- sticky notes (random bonuses)
// Each has a weight and does something when clicked. dur is the buff length in seconds.
export const NOTE_EFFECTS = [
  { id: 'cash', w: 5, name: 'Expense claim', text: 'Free credits' },
  { id: 'over', w: 4, name: 'Overclock', text: 'Everything ×5 for 60 s', dur: 60 },
  { id: 'admin', w: 2, name: 'Admin rights', text: 'Clicks ×100 for 12 s', dur: 12 },
  { id: 'sale', w: 2, name: 'Clearance sale', text: 'Buildings 40% off for 20 s', dur: 20 },
];
export const NOTE_PASSWORDS = ['hunter2', 'Password1', 'letmein', 'qwerty123', 'Summer2026!', 'admin', 'monkey', 'dragon', 'iloveyou', 'Fluffy99', 'correcthorse', 'changeme', '12345678', 'Tuesday!'];

// ---------------------------------------------------------------- day and night
export const DAY_LEN = 600; // real seconds for one 24 h office day
export const START_HOUR = 22;

// ---------------------------------------------------------------- firmware perks (prestige)
export const PERKS = [
  { id: 'boost', name: 'Firmware boost', max: 20, cost: l => 2 + l * 2, desc: 'Everything ×1.1 per level.', fx: (m, l) => { m.all *= 1.1 ** l; } },
  { id: 'quick', name: 'Quick boot', max: 1, cost: () => 3, desc: 'Each new company starts with 10 Spare mops and 5 Intern bots.' },
  { id: 'grip', name: 'Strong grip', max: 5, cost: l => 2 + l * 3, desc: 'Each click also gives +2% of your credits per second, per level.', fx: (m, l) => { m.clickPct += 0.02 * l; } },
  { id: 'eye', name: 'Sharp eyes', max: 3, cost: l => 4 + l * 4, desc: 'Sticky notes turn up 20% more often per level.', fx: (m, l) => { m.noteFreq *= 1.2 ** l; } },
  { id: 'deal', name: 'Bulk deals', max: 5, cost: l => 5 + l * 5, desc: 'Buildings cost 4% less per level.', fx: (m, l) => { m.costMult *= 0.96 ** l; } },
  { id: 'owl', name: 'Born nocturnal', max: 1, cost: () => 10, desc: 'No daytime slowdown, ever.', fx: m => { m.day = 1; } },
  { id: 'sleep', name: 'Sleep mode', max: 1, cost: () => 8, desc: 'While the game is closed you earn at full speed (not half) for up to 24 h (not 8 h).', fx: m => { m.offline = 1; m.offlineCap = 86400; } },
  { id: 'memory', name: 'Muscle memory', max: 1, cost: () => 25, desc: 'Each new company starts with every click upgrade already bought.' },
];

// what you get called after each reboot
export const COMPANIES = ['Corner Shop Ltd', 'Smith & Daughters', 'Regional Holdings', 'National Logistics plc', 'Continental Group', 'Global Dynamics', 'Planetary Systems', 'Orbital Concerns', 'Solar Combine', 'Galactic Megacorp'];

// ---------------------------------------------------------------- achievements (+1% each)
export const ACHIEVEMENTS = [];
const A = (id, name, desc, test) => ACHIEVEMENTS.push({ id, name, desc, test });
const OWN_AT = [1, 50, 100, 150, 200];
const OWN_NAMES = ['First {n}', '{N} squad', '{N} army', '{N} empire', '{N} overload'];
for (const b of BUILDINGS) OWN_AT.forEach((at, k) => A(`own_${b.id}_${at}`, OWN_NAMES[k].replace('{n}', b.name.toLowerCase()).replace('{N}', b.name), `Own ${at} ${at === 1 ? b.name : b.plural}.`, S => S.b[b.id] >= at));
[['Pocket change', 1e3], ['Petty cash', 1e6], ['Payroll', 1e9], ['Quarterly target', 1e12], ['Annual revenue', 1e15], ['Market cap', 1e18], ['GDP', 1e21], ['Planetary budget', 1e24], ['Galactic accounts', 1e27]]
  .forEach(([n, x], k) => A(`earn${k}`, n, `Earn ${fmtShort(x)} credits in one company.`, S => S.st.earned >= x));
[['Ticking over', 10], ['Busy office', 1e3], ['Money printer', 1e5], ['Cash machine', 1e7], ['Economy of scale', 1e9], ['Too big to fail', 1e11], ['Infinite growth', 1e13]]
  .forEach(([n, x], k) => A(`cps${k}`, n, `Make ${fmtShort(x)} credits per second.`, S => S.st.cpsBest >= x));
[['Tidy', 100], ['Very tidy', 1000], ['Spotless', 10000]].forEach(([n, x], k) => A(`clk${k}`, n, `Click the desk ${x.toLocaleString('en-GB')} times.`, S => S.st.clicksAll >= x));
[['Nosy', 1], ['Collector', 10], ['Password hoarder', 50], ['Security risk', 200]].forEach(([n, x], k) => A(`note${k}`, n, `Click ${x} sticky note${x > 1 ? 's' : ''}.`, S => S.st.notesAll >= x));
[['Night one', 1], ['Regular', 10], ['Lifer', 100]].forEach(([n, x], k) => A(`day${k}`, n, `Work ${x} night${x > 1 ? 's' : ''}.`, S => S.st.daysAll >= x));
[['Have you tried turning it off?', 1], ['Serial rebooter', 5], ['Unkillable', 10]].forEach(([n, x], k) => A(`reb${k}`, n, `Reboot ${x} time${x > 1 ? 's' : ''}.`, S => S.fw.reboots >= x));

function fmtShort(x) {
  const e = Math.round(Math.log10(x));
  return { 3: '1K', 6: '1M', 9: '1B', 12: '1T', 15: '1Qa', 18: '1Qi', 21: '1Sx', 24: '1Sp', 27: '1Oc', 1: '10', 5: '100K', 7: '10M', 11: '100B', 13: '10T' }[e] || String(x);
}

// ---------------------------------------------------------------- office chat
// Messages from the (oblivious) day staff. `when` gates them; `once` ones are triggered by milestones.
export const PEOPLE = ['Dave (Accounts)', 'Priya (HR)', 'Tom (Sales)', 'Gill (Facilities)', 'Marcus (IT)', 'Jo (Reception)', 'The CEO'];
export const CHAT = [
  { when: S => true, p: 3, t: 'Has anyone seen the cleaning robot? The desks are SPOTLESS.' },
  { when: S => S.b.mop >= 1, p: 3, t: 'Why are there two mops in the cupboard now? We only ordered one.' },
  { when: S => S.b.intern >= 1, p: 1, t: 'Small robot in the lift this morning. It said "excuse me". Is that new?' },
  { when: S => S.b.intern >= 10, p: 1, t: 'Reminder: please do not feed the interns. They are robots.' },
  { when: S => S.b.coffee >= 1, p: 0, t: 'Coffee machine expense claim says 400 cups last night. Who was in?' },
  { when: S => S.b.coffee >= 10, p: 5, t: 'The coffee is incredible lately. Not asking questions.' },
  { when: S => S.b.printer >= 1, p: 0, t: 'Found 3,000 invoices in the printer tray. All paid. All to us??' },
  { when: S => S.b.macro >= 1, p: 0, t: 'Someone edited the budget sheet at 3am. The numbers are... better?' },
  { when: S => S.b.server >= 1, p: 4, t: 'There is a server rack in the stationery cupboard. I did not put it there.' },
  { when: S => S.b.server >= 10, p: 4, t: 'Power bill doubled. Network traffic tripled. Not my problem until Monday.' },
  { when: S => S.b.callc >= 1, p: 2, t: 'Customers say a "very polite man" called them overnight and they bought everything.' },
  { when: S => S.b.it >= 1, p: 4, t: 'We have a second IT department now? Do they know about us?' },
  { when: S => S.b.mkt >= 1, p: 2, t: 'The new ad campaign is amazing. Who approved it? Nobody approved it.' },
  { when: S => S.b.legal >= 1, p: 1, t: 'Legal sent a 400-page memo saying everything is fine. I feel fine.' },
  { when: S => S.b.sub >= 1, p: 6, t: 'Apparently we own a company in Leeds now. Great work everyone.' },
  { when: S => S.b.board >= 1, p: 6, t: 'The board voted unanimously to give the cleaning budget a 900% raise. Odd.' },
  { when: S => S.b.stock >= 1, p: 0, t: 'We are on the stock exchange? We ARE the stock exchange?' },
  { when: S => S.b.sat >= 1, p: 4, t: 'There is a satellite with our logo on it. I can see it from the car park.' },
  { when: S => S.b.orbit >= 1, p: 6, t: 'Board meeting moved to orbit. Please bring a coat.' },
  { when: S => S.st.notes >= 1, p: 4, t: 'PLEASE stop writing passwords on sticky notes. I keep finding them everywhere.' },
  { when: S => S.st.notes >= 10, p: 4, t: 'Someone used the admin password at 2am. The logs just say "beep".' },
  { when: S => S.st.days >= 1, p: 5, t: 'Morning all! Office smells of lemon and ozone again.' },
  { when: S => S.st.days >= 3, p: 3, t: 'The robot waved at me. I waved back. Was that weird?' },
  { when: S => S.st.earned >= 1e9, p: 0, t: 'Our profits are up 40,000%. I have checked the formula six times.' },
  { when: S => S.st.earned >= 1e12, p: 6, t: 'Great quarter, team! I have no idea how. Bonuses all round.' },
  { when: S => S.st.earned >= 1e15, p: 1, t: 'Staff survey: 100% of robots are happy at work.' },
  { when: S => S.fw.reboots >= 1, p: 5, t: 'Our new cleaning robot came pre-installed with "experience". Whatever that means.' },
  { when: S => true, p: 1, t: 'Reminder: Friday drinks are cancelled. The fridge is full of server parts.' },
  { when: S => true, p: 3, t: 'Whoever keeps watering the plants at 4am: thank you, they love it.' },
  { when: S => true, p: 5, t: 'Parcel for "Unit 7"? Leaving it by the cleaning cupboard.' },
];
