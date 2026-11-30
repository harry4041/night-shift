// All game content and numbers. game.js reads these; nothing here touches the DOM.
// (Some code ids are older names kept for structure: "note" = the golden fish,
// "reboot"/"fw" = founding a new village / heritage, "company" = village name.)

// ---------------------------------------------------------------- buildings
// base: first cost, cps: coins per second each. Cost rises ×1.15 per one owned.
export const COST_GROWTH = 1.15;
export const BUILDINGS = [
  { id: 'rod', name: 'Fishing rod', plural: 'Fishing rods', icon: '🎣', base: 12, cps: 0.1, desc: 'A friend sits on the bank and fishes for you.' },
  { id: 'boat', name: 'Rowboat', plural: 'Rowboats', icon: '🛶', base: 110, cps: 0.9, desc: 'Out to the deep water where the big ones are.' },
  { id: 'jetty', name: 'Jetty', plural: 'Jetties', icon: '🪵', base: 1.2e3, cps: 7, desc: 'Somewhere to tie up the boats and dangle your feet.' },
  { id: 'smoke', name: 'Smokehouse', plural: 'Smokehouses', icon: '🐟', base: 1.4e4, cps: 45, desc: 'Smoked trout sells for three times the price.' },
  { id: 'garden', name: 'Allotment', plural: 'Allotments', icon: '🥕', base: 1.6e5, cps: 240, desc: 'Carrots, leeks and the biggest marrow in the valley.' },
  { id: 'bakery', name: 'Bakery', plural: 'Bakeries', icon: '🥖', base: 1.9e6, cps: 1300, desc: 'The whole shore smells of fresh bread by six.' },
  { id: 'inn', name: 'Inn', plural: 'Inns', icon: '🍺', base: 2.4e7, cps: 7000, desc: 'Warm fire, cold drinks, tall fishing stories.' },
  { id: 'market', name: 'Market', plural: 'Markets', icon: '🧺', base: 3.2e8, cps: 4e4, desc: 'Stalls under striped awnings every morning.' },
  { id: 'mill', name: 'Watermill', plural: 'Watermills', icon: '⚙️', base: 4.6e9, cps: 2.3e5, desc: 'The stream turns the wheel, the wheel grinds the flour.' },
  { id: 'light', name: 'Lighthouse', plural: 'Lighthouses', icon: '🗼', base: 7e10, cps: 1.4e6, desc: 'Brings the boats home safe, even in fog.' },
  { id: 'ferry', name: 'Ferry', plural: 'Ferries', icon: '⛴️', base: 1.1e12, cps: 9e6, desc: 'Visitors from across the lake, every hour.' },
  { id: 'fest', name: 'Lantern festival', plural: 'Lantern festivals', icon: '🏮', base: 1.6e13, cps: 6e7, desc: 'Paper lanterns floating on the water. People come from miles.' },
  { id: 'hall', name: 'Town hall', plural: 'Town halls', icon: '🕰️', base: 2.5e14, cps: 4e8, desc: 'A clock tower, a mayor, and very long meetings.' },
  { id: 'rail', name: 'Railway', plural: 'Railways', icon: '🚂', base: 4e15, cps: 2.7e9, desc: 'A steam train over the viaduct brings the whole country.' },
  { id: 'castle', name: 'Castle', plural: 'Castles', icon: '🏰', base: 7e16, cps: 1.9e10, desc: 'The old castle on the hill, restored. Your village is famous.' },
];

// ---------------------------------------------------------------- upgrades
// fx(m) changes the modifier object built in game.js (mods()).
// req(S) decides when the upgrade appears in the shop.
export const UPGRADES = [];
const U = (id, name, desc, cost, req, fx, kind = 'misc') => UPGRADES.push({ id, name, desc, cost, req, fx, kind });

// every building gets 9 upgrades, each doubles it, unlocked at these counts
export const MK_AT = [1, 5, 25, 50, 100, 150, 200, 250, 300];
const MK_COST = [10, 50, 500, 5e4, 5e6, 5e8, 5e10, 5e12, 5e14];
const TIERS = ['Fresh paint', 'Local favourite', 'Busy season', 'Famous', 'Talk of the valley', 'Legendary', 'Storybook', 'Timeless', 'Eternal'];
for (const b of BUILDINGS) {
  MK_AT.forEach((at, k) => U(`${b.id}${k}`, `${b.plural}: ${TIERS[k]}`, `${b.plural} earn ×2 coins.`, b.base * MK_COST[k],
    S => S.b[b.id] >= at, m => { m.b[b.id] *= 2; }, b.id));
}

// casting (clicking)
U('clk1', 'Better bait', 'Each cast gives ×2 coins.', 100, S => S.b.rod >= 1, m => { m.click *= 2; }, 'click');
U('clk2', 'Lucky lure', 'Each cast gives ×2 coins.', 500, S => S.b.rod >= 1, m => { m.click *= 2; }, 'click');
U('clk3', 'Golden hook', 'Each cast gives ×2 coins.', 1e4, S => S.b.rod >= 10, m => { m.click *= 2; }, 'click');
['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'].forEach((r, k) => {
  const cost = 5e4 * 100 ** k;
  U(`cmac${k}`, `Angler's instinct ${r}`, 'Each cast also gives 1% of your coins per second.', cost, S => S.st.earned >= cost * 0.5 && S.st.clicks >= 50, m => { m.clickPct += 0.01; }, 'click');
});

// the whole village
['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].forEach((r, k) => {
  const cost = 2e4 * 60 ** k;
  U(`ot${k}`, `Village spirit ${r}`, 'Everything earns ×1.2 coins.', cost, S => S.st.earned >= cost * 0.6, m => { m.all *= 1.2; }, 'all');
});

// day and night: busy days, quiet nights
U('blind1', 'Street lanterns', 'Nights are less quiet: ×0.9 instead of ×0.8.', 2e5, S => S.st.days >= 1, m => { m.night = Math.max(m.night, 0.9); }, 'time');
U('blind2', 'Night market', 'No night-time slowdown at all.', 5e8, S => S.u.blind1, m => { m.night = Math.max(m.night, 1); }, 'time');
U('owl1', 'Early risers', 'Daytime bonus is ×1.5 instead of ×1.2.', 3e7, S => S.st.days >= 2, m => { m.day = Math.max(m.day, 1.5); }, 'time');
U('owl2', 'Market days', 'Daytime bonus is ×2.', 3e11, S => S.u.owl1, m => { m.day = 2; }, 'time');

// the golden fish
U('luck1', 'Shiny lure', 'The golden fish turns up 25% more often.', 5e5, S => S.st.notes >= 3, m => { m.noteFreq *= 1.25; }, 'note');
U('luck2', 'Patient angler', 'The golden fish stays twice as long.', 5e8, S => S.st.notes >= 10, m => { m.noteLife *= 2; }, 'note');
U('luck3', 'Fish whisperer', 'Golden fish bonuses last ×1.5 longer.', 5e11, S => S.st.notes >= 25, m => { m.noteDur *= 1.5; }, 'note');
U('luck4', 'Golden waters', 'The golden fish turns up 25% more often.', 5e14, S => S.st.notes >= 60, m => { m.noteFreq *= 1.25; }, 'note');

// the fishing club: rods get better the bigger the village
U('syn1', 'Fishing club', 'Fishing rods earn +5% for every other building you own.', 5e6, S => S.b.rod >= 25 && S.b.bakery >= 1, m => { m.rodSyn += 0.05; }, 'rod');
U('syn2', 'Angling contest', 'Fishing rods earn another +5% for every other building you own.', 5e10, S => S.b.rod >= 100 && S.b.light >= 1, m => { m.rodSyn += 0.05; }, 'rod');

// ---------------------------------------------------------------- golden fish (random bonuses)
export const NOTE_EFFECTS = [
  { id: 'cash', w: 5, name: 'Golden fish', text: 'Free coins' },
  { id: 'over', w: 4, name: 'Village fair', text: 'Everything ×5 for 60 s', dur: 60 },
  { id: 'admin', w: 2, name: 'Big catch', text: 'Casts ×100 for 12 s', dur: 12 },
  { id: 'sale', w: 2, name: 'Travelling merchant', text: 'Buildings 40% off for 20 s', dur: 20 },
];
export const NOTE_PASSWORDS = ['trout', 'carp', 'perch', 'pike', 'salmon', 'char'];

// ---------------------------------------------------------------- day and night
export const DAY_LEN = 600; // real seconds for one 24 h day
export const START_HOUR = 6;

// ---------------------------------------------------------------- heritage perks (prestige)
export const PERKS = [
  { id: 'boost', name: 'Family recipe', max: 20, cost: l => 2 + l * 2, desc: 'Everything ×1.1 per level.', fx: (m, l) => { m.all *= 1.1 ** l; } },
  { id: 'quick', name: 'Good neighbours', max: 1, cost: () => 3, desc: 'Each new village starts with 10 Fishing rods and 5 Rowboats.' },
  { id: 'grip', name: 'Steady hands', max: 5, cost: l => 2 + l * 3, desc: 'Each cast also gives +2% of your coins per second, per level.', fx: (m, l) => { m.clickPct += 0.02 * l; } },
  { id: 'eye', name: 'Keen eyes', max: 3, cost: l => 4 + l * 4, desc: 'The golden fish turns up 20% more often per level.', fx: (m, l) => { m.noteFreq *= 1.2 ** l; } },
  { id: 'deal', name: 'Old friends', max: 5, cost: l => 5 + l * 5, desc: 'Buildings cost 4% less per level.', fx: (m, l) => { m.costMult *= 0.96 ** l; } },
  { id: 'owl', name: 'Lantern makers', max: 1, cost: () => 10, desc: 'No night-time slowdown, ever.', fx: m => { m.night = Math.max(m.night, 1); } },
  { id: 'sleep', name: 'Trusty caretaker', max: 1, cost: () => 8, desc: 'While the game is closed you earn at full speed (not half) for up to 24 h (not 8 h).', fx: m => { m.offline = 1; m.offlineCap = 86400; } },
  { id: 'memory', name: 'Old tackle box', max: 1, cost: () => 25, desc: 'Each new village starts with every casting upgrade already bought.' },
];

// each new village you found
export const COMPANIES = ['Lantern Lake', 'Willowmere', 'Pebble Cove', 'Hollybrook', 'Foxglove Bay', 'Mistwater', 'Kingfisher Reach', 'Amberdale', 'Starfall Tarn', 'Moonharbour'];

// ---------------------------------------------------------------- achievements (+1% each)
export const ACHIEVEMENTS = [];
const A = (id, name, desc, test) => ACHIEVEMENTS.push({ id, name, desc, test });
const OWN_AT = [1, 50, 100, 150, 200];
const OWN_NAMES = ['First {n}', 'A few {p}', 'Lots of {p}', 'So many {p}', '{P} everywhere'];
for (const b of BUILDINGS) OWN_AT.forEach((at, k) => A(`own_${b.id}_${at}`,
  OWN_NAMES[k].replace('{n}', b.name.toLowerCase()).replace('{p}', b.plural.toLowerCase()).replace('{P}', b.plural),
  `Own ${at} ${at === 1 ? b.name : b.plural}.`, S => S.b[b.id] >= at));
[['Pocket money', 1e3], ['Piggy bank', 1e6], ['Treasure chest', 1e9], ['Village fortune', 1e12], ['Valley riches', 1e15], ['King\'s ransom', 1e18], ['Dragon hoard', 1e21], ['Sunken treasure', 1e24], ['All the gold in the lake', 1e27]]
  .forEach(([n, x], k) => A(`earn${k}`, n, `Earn ${fmtShort(x)} coins in one village.`, S => S.st.earned >= x));
[['A nibble', 10], ['Bustling', 1e3], ['Thriving', 1e5], ['Boom town', 1e7], ['Golden age', 1e9], ['Famous far and wide', 1e11], ['Legend of the lake', 1e13]]
  .forEach(([n, x], k) => A(`cps${k}`, n, `Earn ${fmtShort(x)} coins per second.`, S => S.st.cpsBest >= x));
[['Keen', 100], ['Good catch', 1000], ['Master angler', 10000]].forEach(([n, x], k) => A(`clk${k}`, n, `Cast ${x.toLocaleString('en-GB')} times.`, S => S.st.clicksAll >= x));
[['Something shiny', 1], ['Gold rush', 10], ['Fish whisperer', 50], ['King of the lake', 200]].forEach(([n, x], k) => A(`note${k}`, n, `Catch ${x} golden fish.`, S => S.st.notesAll >= x));
[['First sunset', 1], ['Settled in', 10], ['Old-timer', 100]].forEach(([n, x], k) => A(`day${k}`, n, `Live through ${x} day${x > 1 ? 's' : ''}.`, S => S.st.daysAll >= x));
[['New beginnings', 1], ['Village founder', 5], ['Dynasty', 10]].forEach(([n, x], k) => A(`reb${k}`, n, `Found ${x} new village${x > 1 ? 's' : ''}.`, S => S.fw.reboots >= x));

function fmtShort(x) {
  const e = Math.round(Math.log10(x));
  return { 3: '1K', 6: '1M', 9: '1B', 12: '1T', 15: '1Qa', 18: '1Qi', 21: '1Sx', 24: '1Sp', 27: '1Oc', 1: '10', 5: '100K', 7: '10M', 11: '100B', 13: '10T' }[e] || String(x);
}

// ---------------------------------------------------------------- village gossip
export const PEOPLE = ['Old Maggie (baker)', 'Tom (fisherman)', 'Mayor Pip', 'Little Wren', 'Captain Rhodes', 'Bram (innkeeper)', 'Granny Fern'];
export const CHAT = [
  { when: S => true, p: 6, t: 'Lovely to see a light on in the old fishing hut again, dear.' },
  { when: S => S.b.rod >= 1, p: 1, t: 'Pull up a stool, there is room on the bank for two.' },
  { when: S => S.b.boat >= 1, p: 4, t: 'That rowboat leaks a bit. Bail as you go and you will be fine.' },
  { when: S => S.b.boat >= 10, p: 3, t: 'I counted ten boats on the lake this morning! TEN!' },
  { when: S => S.b.jetty >= 1, p: 3, t: 'The new jetty is the best place for jumping in. Do not tell Mum.' },
  { when: S => S.b.smoke >= 1, p: 1, t: 'Smell that? Oak-smoked trout. Best thing on this shore.' },
  { when: S => S.b.garden >= 1, p: 6, t: 'My marrow is bigger than yours. I measured it twice.' },
  { when: S => S.b.bakery >= 1, p: 0, t: 'First loaves out of the oven at six. Come early, they go fast.' },
  { when: S => S.b.bakery >= 10, p: 0, t: 'I have started a waiting list for my cinnamon buns. It is three pages long.' },
  { when: S => S.b.inn >= 1, p: 5, t: 'The Lantern Inn is open! Fire is lit, first round is on me.' },
  { when: S => S.b.inn >= 5, p: 1, t: 'Caught a pike as long as the bar last night. Ask anyone. Ask Bram.' },
  { when: S => S.b.market >= 1, p: 2, t: 'Market day! Stalls by the water from eight o\'clock sharp.' },
  { when: S => S.b.mill >= 1, p: 0, t: 'Flour from our own mill. My bread has never been so good.' },
  { when: S => S.b.light >= 1, p: 4, t: 'With that lighthouse lit, no boat of ours gets lost in the fog again.' },
  { when: S => S.b.ferry >= 1, p: 4, t: 'Ferry runs on the hour. Visitors from three villages over!' },
  { when: S => S.b.fest >= 1, p: 3, t: 'Did you see the lanterns on the water last night? I want to live in that forever.' },
  { when: S => S.b.hall >= 1, p: 2, t: 'As your mayor I declare the bakery a site of special importance.' },
  { when: S => S.b.rail >= 1, p: 2, t: 'The steam train! People are coming from the city just to see the lake.' },
  { when: S => S.b.castle >= 1, p: 6, t: 'They have fixed up the old castle. I danced there when I was a girl, you know.' },
  { when: S => S.st.notes >= 1, p: 1, t: 'A GOLDEN fish? Forty years on this lake and I have never seen one.' },
  { when: S => S.st.notes >= 10, p: 3, t: 'I saw the golden fish jump! I am going to catch it one day.' },
  { when: S => S.st.days >= 1, p: 5, t: 'Long day? Sit by the fire, the stew is nearly ready.' },
  { when: S => S.st.days >= 3, p: 6, t: 'Fog on the water this morning. Wrap up warm, love.' },
  { when: S => S.st.earned >= 1e9, p: 2, t: 'The village has never had so much in the coffers. Fireworks this weekend!' },
  { when: S => S.st.earned >= 1e12, p: 4, t: 'They are talking about Lantern Lake in the city papers now.' },
  { when: S => S.fw.reboots >= 1, p: 6, t: 'You remind me of someone who set up a village like this, years ago.' },
  { when: S => true, p: 3, t: 'There is a heron on the jetty again. He thinks he owns it.' },
  { when: S => true, p: 0, t: 'Rain tomorrow, they say. Good for the gardens.' },
  { when: S => true, p: 5, t: 'Somebody left a perfectly good boot in the lake. Anyone?' },
];
