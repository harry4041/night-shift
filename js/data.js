// All game content and numbers. game.js reads these; nothing here touches the DOM.
// (Some code ids are older names kept for structure: "note" = the golden fish,
// "reboot"/"fw" = founding a new village / heritage, "company" = village name.)

// ---------------------------------------------------------------- buildings
// base: first cost, cps: coins per second each. Cost rises ×1.15 per one owned.
export const COST_GROWTH = 1.15;
export const BUILDINGS = [
  { id: 'rod', name: 'Fishing friend', plural: 'Fishing friends', icon: '🎣', base: 12, cps: 0.1, desc: 'A friend fishes from the bank and sells their own catch.' },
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

// ---------------------------------------------------------------- fish
// v: coins each, w: how often it bites, tier: which bait it needs.
// Rarer fish (higher index) get more likely with Patience upgrades.
export const FISH = [
  { id: 'minnow', name: 'Minnow', v: 1, w: 100, tier: 0, col: '#c9d4dc', kg: [0.02, 0.08], shape: 2.4, tough: 1, pull: 0.2 },
  { id: 'perch', name: 'Perch', v: 2, w: 45, tier: 0, col: '#9fd05a', kg: [0.2, 1.5], shape: 2.1, tough: 2, pull: 0.4 },
  { id: 'roach', name: 'Roach', v: 4, w: 30, tier: 1, col: '#e8b0a0', kg: [0.2, 1.2], shape: 2.3, tough: 2, pull: 0.5 },
  { id: 'trout', name: 'Trout', v: 7, w: 14, tier: 1, col: '#f2a8c8', kg: [0.5, 4], shape: 2.6, tough: 3, pull: 0.7 },
  { id: 'carp', name: 'Carp', v: 12, w: 7, tier: 2, col: '#e0b050', kg: [2, 20], shape: 2.0, tough: 4, pull: 0.9 },
  { id: 'pike', name: 'Pike', v: 20, w: 3.5, tier: 2, col: '#7fbf6a', kg: [2, 15], shape: 3.4, tough: 5, pull: 1.2 },
  { id: 'eel', name: 'Eel', v: 35, w: 1.8, tier: 3, col: '#8a8f6a', kg: [0.5, 4], shape: 5.0, tough: 6, pull: 1.4 },
  { id: 'salmon', name: 'Salmon', v: 60, w: 0.9, tier: 3, col: '#ff9a7a', kg: [3, 20], shape: 2.8, tough: 7, pull: 1.7 },
  { id: 'char', name: 'Arctic char', v: 100, w: 0.45, tier: 4, col: '#ff7a5a', kg: [1, 8], shape: 2.6, tough: 8, pull: 1.9 },
  { id: 'sturgeon', name: 'Sturgeon', v: 170, w: 0.22, tier: 4, col: '#b0b8c8', kg: [20, 150], shape: 3.6, tough: 10, pull: 2.3 },
  { id: 'gtrout', name: 'Golden trout', v: 300, w: 0.09, tier: 5, col: '#ffd24a', kg: [0.5, 5], shape: 2.6, tough: 11, pull: 2.5 },
  { id: 'ghost', name: 'Ghost carp', v: 500, w: 0.035, tier: 5, col: '#e8f4ff', kg: [5, 30], shape: 2.0, tough: 12, pull: 2.7 },
  { id: 'whiskers', name: 'Old Whiskers', v: 1000, w: 0.012, tier: 6, col: '#c9a070', kg: [40, 120], shape: 2.6, legend: true, tough: 15, pull: 3.1 },
  { id: 'serpent', name: 'The Lake Serpent', v: 2500, w: 0.004, tier: 6, col: '#5fd0b0', kg: [200, 900], shape: 5.5, legend: true, tough: 19, pull: 3.7 },
];
export const BASKET_START = 10;
// variants: any fish can come up shiny or golden; worth more, collected on the trophy wall
export const VARIANTS = [
  { id: 'normal', name: 'Normal', icon: '🐟', mult: 1, chance: 0 },
  { id: 'shiny', name: 'Shiny', icon: '✨', mult: 5, chance: 1 / 2000, col: '#9fe8ff' },
  { id: 'golden', name: 'Golden', icon: '👑', mult: 25, chance: 1 / 25000, col: '#ffd24a' },
];
export const FIGHT_VARIANT_BOOST = 3; // big bites are 3x as likely to be shiny or golden
// every catch is reeled in: a fish needs `tough` taps and drags back `pull` taps a second.
// A haul of several fish needs +HAUL_EXTRA taps per extra fish. Time to land = REEL_BASE_TIME + need x REEL_TIME_PER_TAP.
// Big bites (BIG_BITE per cast) are twice as tough, pull x1.4, get x1.5 time and are worth x2.
export const BIG_BITE = 0.03, FIGHT_TIME = 10, REEL_TAP = 0.09;
export const HAUL_EXTRA = 0.5, REEL_BASE_TIME = 3, REEL_TIME_PER_TAP = 0.6;
// sizes: kg = min + (max-min)·r² (big ones are rare), 2% chance of a monster (+30%).
// A fish's price scales with its weight against the average one, so the average is unchanged.
export const MONSTER = 0.02;
for (const f of FISH) f.mean = f.kg[0] + (f.kg[1] - f.kg[0]) / 3;
// the trophy wall: each species' record adds up to TROPHY_BONUS to all fish value (record / biggest normal size, max 1.3)
export const TROPHY_BONUS = 0.05;
export const WALK_TIME = 3.5; // seconds each way to the fishmonger, before upgrades

// ---------------------------------------------------------------- upgrades
// fx(m) changes the modifier object built in game.js (mods()).
// req(S) decides when the upgrade appears in the shop.
export const UPGRADES = [];
const U = (id, name, desc, cost, req, fx, kind = 'misc', icon = '') => UPGRADES.push({ id, name, desc, cost, req, fx, kind, icon });

// every building gets 9 upgrades, each doubles it, unlocked at these counts
export const MK_AT = [1, 5, 25, 50, 100, 150, 200, 250, 300];
const MK_COST = [10, 50, 500, 5e4, 5e6, 5e8, 5e10, 5e12, 5e14];
const TIERS = ['Fresh paint', 'Local favourite', 'Busy season', 'Famous', 'Talk of the valley', 'Legendary', 'Storybook', 'Timeless', 'Eternal'];
for (const b of BUILDINGS) {
  MK_AT.forEach((at, k) => U(`${b.id}${k}`, `${b.plural}: ${TIERS[k]}`, `${b.plural} earn ×2 coins.`, b.base * MK_COST[k],
    S => S.b[b.id] >= at, m => { m.b[b.id] *= 2; }, b.id));
}

// ---- your own fishing: the TACKLE TREE (kind 'click'; the Old tackle box perk keeps it, forks excepted)
// Three branches. Each node needs the one before it in its branch. A fork is a pair of
// nodes: you can own only one of them (switching costs half its price).
export const BRANCHES = [
  { id: 'catch', name: 'Catching', icon: '🎣' },
  { id: 'carry', name: 'Carrying', icon: '🎒' },
  { id: 'sell', name: 'Selling', icon: '💰' },
  { id: 'reel', name: 'Reeling', icon: '🎯' },
  { id: 'shine', name: 'Treasures', icon: '✨' },
];
const hooks = n => m => { m.hooks = Math.max(m.hooks, n); };
const cap = n => m => { m.cap = Math.max(m.cap, n); };
const bait = t => m => { m.tier = Math.max(m.tier, t); };
const luck = m => { m.luck *= 1.35; };
const val = x => m => { m.fishVal *= x; };
const walk = x => m => { m.walk *= x; };
const instinct = m => { m.clickPct += 0.01; };
const fishOf = t => FISH.filter(f => f.tier === t).map(f => f.name).join(' and ');
// [id, name, icon, desc, cost, fx, extra requirement, what the extra requirement says, flavour]
const N = (id, name, icon, desc, cost, fx, need, needText, flavor) => ({ id, name, icon, desc, cost, fx, need, needText, flavor });
const TREE_DEF = {
  catch: [
    N('bait1', 'Maggots', '🪱', `Rarer fish start biting: ${fishOf(1)}.`, 120, bait(1), S => S.st.fishAll >= 15, 'Catch 15 fish', 'Wriggly. Fish love them.'),
    N('hook1', 'Double hook', '🪝', 'Catch 2 fish with every cast.', 300, hooks(2), null, '', 'Twice the hooks, twice the fish.'),
    N('luckr0', 'Patience I', '🍀', 'Rare fish bite more often.', 2e3, luck, null, '', 'Good things come to those who wait.'),
    N('bait2', 'Sweetcorn', '🌽', `Rarer fish start biting: ${fishOf(2)}.`, 4e3, bait(2), null, '', 'Carp go mad for it.'),
    N('hook2', 'Treble hook', '🪝', 'Catch 3 fish with every cast.', 8e3, hooks(3), null, '', ''),
    [N('fork_fly', 'Fly fishing', '🪰', 'Rare fish are ×2 as likely, but each cast catches half as many fish.', 3e4, m => { m.luck *= 2; m.hookMult *= 0.5; }, null, '', 'Quality over quantity.'),
     N('fork_net', 'Net fishing', '🥅', 'Each cast catches ×2 as many fish, but rare fish are a little less likely.', 3e4, m => { m.hookMult *= 2; m.luck *= 0.8; }, null, '', 'Quantity over quality.')],
    N('luckr1', 'Patience II', '🍀', 'Rare fish bite more often.', 8e4, luck, null, '', ''),
    N('bait3', 'Spinner lure', '✨', `Rarer fish start biting: ${fishOf(3)}.`, 1.5e5, bait(3), null, '', 'Shiny, spinny, irresistible.'),
    N('hook3', 'Hand net', '🥅', 'Catch 4 fish with every cast.', 3e5, hooks(4), null, '', ''),
    N('luckr2', 'Patience III', '🍀', 'Rare fish bite more often.', 3.2e6, luck, null, '', ''),
    N('bait4', 'Deep line', '🧵', `Rarer fish start biting: ${fishOf(4)}.`, 1e7, bait(4), S => S.b.boat >= 1, 'Own a Rowboat', 'Out where the water goes dark.'),
    N('hook4', 'Cast net', '🥅', 'Catch 5 fish with every cast.', 3e7, hooks(5), null, '', ''),
    [N('fork_trophy', 'Trophy hunter', '🏆', 'The two rarest kinds you can catch bite ×2 as often.', 1e8, m => { m.trophy *= 2; }, null, '', 'Mount it on the wall.'),
     N('fork_steady', 'Steady hands', '🤲', 'Every cast catches +30% fish.', 1e8, m => { m.hookMult *= 1.3; }, null, '', 'Not a single one slips away.')],
    N('luckr3', 'Patience IV', '🍀', 'Rare fish bite more often.', 1.3e8, luck, null, '', ''),
    N('bait5', 'Glow bait', '💡', `Rarer fish start biting: ${fishOf(5)}.`, 3e9, bait(5), null, '', 'It glows. Nobody knows why.'),
    N('luckr4', 'Patience V', '🍀', 'Rare fish bite more often.', 5e9, luck, null, '', ''),
    N('hook5', 'Long line', '🪝', 'Catch 7 fish with every cast.', 5e9, hooks(7), null, '', ''),
    N('luckr5', 'Patience VI', '🍀', 'Rare fish bite more often.', 2e11, luck, null, '', ''),
    N('bait6', 'Legendary lure', '🐉', `The legends start biting: ${fishOf(6)}.`, 1e12, bait(6), null, '', 'Grandad swore they were real.'),
    N('hook6', 'Enchanted net', '🌟', 'Catch 10 fish with every cast.', 5e12, hooks(10), null, '', 'It hums softly in the water.'),
  ],
  carry: [
    N('bag1', 'Wicker creel', '🧺', 'Carry up to 20 fish.', 40, cap(20), S => S.st.trips >= 1, 'Sell once', 'Room for more.'),
    N('walk1', 'Good boots', '🥾', 'Walk to the fishmonger ×1.5 faster.', 150, walk(1.5), null, '', 'No more soggy socks.'),
    N('bag2', 'Backpack', '🎒', 'Carry up to 35 fish.', 1.5e3, cap(35), null, '', ''),
    N('walk2', 'Bicycle', '🚲', 'Ride to the fishmonger ×2 faster.', 1e4, walk(2), null, '', 'Bell included.'),
    N('bag3', 'Big backpack', '🎒', 'Carry up to 60 fish.', 5e4, cap(60), null, '', ''),
    [N('fork_short', 'Shortcut through the woods', '🌲', 'Walk to the fishmonger ×3 faster.', 2e5, walk(3), null, '', 'Mind the brambles.'),
     N('fork_van', "Fishmonger's van", '🚐', 'The van collects your catch, so you keep fishing while it drives. Sells at 85%.', 2e5, m => { m.van = true; }, null, '', 'Toot toot.')],
    N('auto1', 'Delivery boy', '🧒', 'Whenever your basket is full it is sold straight away, at 90% of the price.', 3e5, m => { m.autoSell = true; }, S => S.st.trips >= 15, 'Sell 15 times', 'Works for pocket money.'),
    N('walk3', 'Pony', '🐴', 'Ride to the fishmonger ×2 faster.', 1e6, walk(2), null, '', 'Her name is Clover.'),
    N('bag4', 'Handcart', '🛒', 'Carry up to 100 fish.', 2e6, cap(100), null, '', ''),
    N('bag5', 'Pony cart', '🐴', 'Carry up to 160 fish.', 1e8, cap(160), null, '', 'Clover pulls it.'),
    N('bag6', 'Wagon', '🛞', 'Carry up to 250 fish.', 1e10, cap(250), null, '', ''),
    N('bag7', 'Cargo boat', '⛵', 'Carry up to 400 fish.', 1e12, cap(400), null, '', ''),
    N('bag8', 'Bottomless creel', '🌀', 'Carry up to 600 fish.', 1e15, cap(600), null, '', 'Bigger on the inside.'),
    N('walk4', 'Railway pass', '🚂', 'Get to the fishmonger ×3 faster.', 1e16, walk(3), S => S.b.rail >= 1, 'Own a Railway', ''),
  ],
  sell: [
    N('val1', 'Gut and clean', '🔪', 'Every fish you sell is worth ×1.5.', 250, val(1.5), S => S.st.trips >= 2, 'Sell twice', 'Messy, but worth it.'),
    N('val2', 'Ice box', '🧊', 'Every fish you sell is worth ×1.5.', 8e3, val(1.5), null, '', 'Fresh as the morning.'),
    [N('fork_haggle', 'Haggler', '🗣️', 'Every fish is worth ×2, but each sale takes 3 s longer.', 5e4, m => { m.fishVal *= 2; m.sellTime += 3; }, null, '', '"Call that a price?"'),
     N('fork_regular', 'Regulars', '🤝', 'Fish are worth +1% more for every sale in this village, up to ×2.', 5e4, m => { m.regular = true; }, null, '', 'The usual, is it?')],
    N('cmac0', "Angler's instinct I", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e4, instinct, S => S.st.fishAll >= 50, 'Catch 50 fish', ''),
    N('val3', 'Smoked fish', '🔥', 'Every fish you sell is worth ×2.', 2e5, val(2), S => S.b.smoke >= 1, 'Own a Smokehouse', 'Oak smoke, slow and low.'),
    N('cmac1', "Angler's instinct II", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e6, instinct, null, '', ''),
    N('val4', "Fishmonger's friend", '💐', 'Every fish you sell is worth ×2.', 2e7, val(2), null, '', 'She saves you the best spot.'),
    N('cmac2', "Angler's instinct III", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e8, instinct, null, '', ''),
    [N('fork_darling', "Fishmonger's darling", '💛', 'The golden fish turns up ×2 as often.', 1e9, m => { m.noteFreq *= 2; }, null, '', 'She tips you off.'),
     N('fork_night', 'Moonlight angler', '🌙', 'Fish you catch at night are worth ×2.', 1e9, m => { m.nightFish = 2; }, null, '', 'The big ones come out after dark.')],
    N('val5', 'Famous fish', '📰', 'Every fish you sell is worth ×2.', 5e9, val(2), S => S.b.inn >= 10, 'Own 10 Inns', 'In all the papers.'),
    N('cmac3', "Angler's instinct IV", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e10, instinct, null, '', ''),
    N('val6', 'Fish pie recipe', '🥧', 'Every fish you sell is worth ×2.', 1e12, val(2), S => S.b.bakery >= 50, 'Own 50 Bakeries', ''),
    N('cmac4', "Angler's instinct V", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e12, instinct, null, '', ''),
    N('cmac5', "Angler's instinct VI", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e14, instinct, null, '', ''),
    N('val7', 'Royal warrant', '👑', 'Every fish you sell is worth ×3.', 1e16, val(3), S => S.b.castle >= 1, 'Own a Castle', 'By appointment to Her Majesty.'),
    N('cmac6', "Angler's instinct VII", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e16, instinct, null, '', ''),
    N('cmac7', "Angler's instinct VIII", '✨', 'Every cast also catches 1% of your coins per second in extra value.', 5e18, instinct, null, '', ''),
  ],
  reel: [
    N('reel1', 'Smooth reel', '🎣', 'Every tap reels ×1.5 as far.', 120, m => { m.reelPow *= 1.5; }, S => S.st.fishAll >= 5, 'Catch 5 fish', 'Click, whirr, click.'),
    N('reel2', 'Strong line', '🧶', 'Fish pull 25% weaker.', 1.5e3, m => { m.pullMult *= 0.75; }, null, '', 'Won\'t snap. Probably.'),
    N('reel3', 'Lucky float', '🔴', 'Big bites happen ×2 as often.', 2e4, m => { m.bigBite *= 2; }, null, '', 'Red and white, bobbing bright.'),
    [N('fork_gentle', 'Gentle drag', '🪶', 'Fish pull 40% weaker: easier fights.', 1e5, m => { m.pullMult *= 0.6; }, null, '', 'Let them tire themselves out.'),
     N('fork_brawl', 'Brawler', '💪', 'Fish pull 30% harder, but every fish you reel in is worth ×1.5.', 1e5, m => { m.pullMult *= 1.3; m.fightMult *= 2; m.brawl = 1.5; }, null, '', 'You versus the lake.')],
    N('reel4', 'Fighting chair', '🪑', 'Every tap reels ×1.5 as far.', 5e5, m => { m.reelPow *= 1.5; }, null, '', 'Strapped in for the big one.'),
    N('reel5', 'Auto-reel', '⚙️', 'The reel winds itself in: 1.5 taps a second on its own.', 5e6, m => { m.autoReel += 1.5; }, null, '', 'Clockwork and patience.'),
    N('reel9', 'Patient hands', '🤲', 'You have ×1.5 as long to land each fish.', 2e7, m => { m.fightTime *= 1.5; }, null, '', 'No rush.'),
    N('reel6', 'Sixth sense', '👁️', 'Big bites happen ×2 as often.', 5e8, m => { m.bigBite *= 2; }, null, '', 'You just know.'),
    N('reel10', 'Braided line', '🪢', 'Every tap reels ×2 as far.', 3e9, m => { m.reelPow *= 2; }, null, '', 'Three strands, no breaks.'),
    N('reel7', 'Trophy net', '🥅', 'Big-bite fish are even bigger, and monsters ×2 as likely.', 1e10, m => { m.fightSize = 1; }, null, '', 'Room for a whale.'),
    N('reel8', 'Clockwork reel', '🕰️', 'The reel winds itself in 4 more taps a second.', 1e12, m => { m.autoReel += 4; }, null, '', 'Tick, tick, fish.'),
  ],
  shine: [
    N('shine1', 'Magpie eye', '👀', 'Shiny fish turn up ×1.5 as often.', 5e3, m => { m.shiny *= 1.5; }, S => S.st.fishAll >= 100, 'Catch 100 fish', 'Ooh, sparkly.'),
    N('shine2', 'Gold dust bait', '🪙', 'Golden fish turn up ×1.5 as often.', 5e4, m => { m.golden *= 1.5; }, null, '', 'Expensive to make, but worth it.'),
    N('shine3', 'Rainbow lure', '🌈', 'Shiny fish turn up ×1.5 as often.', 1e6, m => { m.shiny *= 1.5; }, null, '', 'Every colour at once.'),
    [N('fork_glitter', 'Glitter', '💎', 'Shiny fish turn up ×2 as often.', 5e7, m => { m.shiny *= 2; }, null, '', 'Pretty things come in threes.'),
     N('fork_treasure', 'Treasure hunter', '🗝️', 'Golden fish turn up ×2 as often.', 5e7, m => { m.golden *= 2; }, null, '', 'X marks the spot.')],
    N('shine4', 'Prism', '🔷', 'Shiny fish turn up ×1.5 as often.', 1e9, m => { m.shiny *= 1.5; }, null, '', ''),
    N('shine5', 'Midas touch', '👑', 'Golden fish turn up ×1.5 as often.', 1e11, m => { m.golden *= 1.5; }, null, '', 'Careful what you wish for.'),
    N('shine6', "Collector's eye", '🧐', 'Shiny and golden fish both turn up ×1.25 as often.', 1e13, m => { m.shiny *= 1.25; m.golden *= 1.25; }, null, '', 'You know exactly what to look for.'),
  ],
};
// flatten into UPGRADES: each node needs any node of the step before it in its branch
export const TREE = {};
for (const br of BRANCHES) {
  let prev = [];
  TREE[br.id] = TREE_DEF[br.id].map((step, row) => {
    const nodes = Array.isArray(step) ? step : [step];
    const fork = Array.isArray(step) ? nodes.map(n => n.id).join('|') : null;
    const before = prev;
    for (const n of nodes) {
      U(n.id, n.name, n.desc, n.cost, S => (!before.length || before.some(id => S.u[id])) && (!n.need || n.need(S)), n.fx, 'click', n.icon);
      Object.assign(UPGRADES[UPGRADES.length - 1], { tree: br.id, row, fork, prev: before, needText: n.needText, flavor: n.flavor, needFn: n.need });
    }
    prev = nodes.map(n => n.id);
    return nodes.map(n => n.id);
  });
}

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
  { id: 'admin', w: 2, name: 'Feeding frenzy', text: 'Fish you catch are worth ×10 for 20 s', dur: 20 },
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
  { id: 'grip', name: 'Steady hands', max: 5, cost: l => 2 + l * 3, desc: 'Every cast also catches +2% of your coins per second in extra value, per level.', fx: (m, l) => { m.clickPct += 0.02 * l; } },
  { id: 'eye', name: 'Keen eyes', max: 3, cost: l => 4 + l * 4, desc: 'The golden fish turns up 20% more often per level.', fx: (m, l) => { m.noteFreq *= 1.2 ** l; } },
  { id: 'legs', name: 'Long legs', max: 3, cost: l => 3 + l * 3, desc: 'Walk to the fishmonger ×1.5 faster per level.', fx: (m, l) => { m.walk *= 1.5 ** l; } },
  { id: 'deal', name: 'Old friends', max: 5, cost: l => 5 + l * 5, desc: 'Buildings cost 4% less per level.', fx: (m, l) => { m.costMult *= 0.96 ** l; } },
  { id: 'owl', name: 'Lantern makers', max: 1, cost: () => 10, desc: 'No night-time slowdown, ever.', fx: m => { m.night = Math.max(m.night, 1); } },
  { id: 'sleep', name: 'Trusty caretaker', max: 1, cost: () => 8, desc: 'While the game is closed you earn at full speed (not half) for up to 24 h (not 8 h).', fx: m => { m.offline = 1; m.offlineCap = 86400; } },
  { id: 'memory', name: 'Old tackle box', max: 1, cost: () => 25, desc: 'Each new village starts with all your fishing gear (hooks, baskets, bait, boots...).' },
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
[['Keen', 100], ['Good catch', 1000], ['Master angler', 10000], ['Fish for days', 100000]].forEach(([n, x], k) => A(`clk${k}`, n, `Catch ${x.toLocaleString('en-GB')} fish yourself.`, S => S.st.fishAll >= x));
[['Market day', 1], ['Regular', 25], ['Known by name', 250], ['Part of the furniture', 2500]].forEach(([n, x], k) => A(`trip${k}`, n, `Sell your catch ${x} time${x > 1 ? 's' : ''}.`, S => S.st.tripsAll >= x));
[['Collector', 4], ['Naturalist', 8], ['Every fish in the lake', 14]].forEach(([n, x], k) => A(`spec${k}`, n, `Catch ${x} different kinds of fish.`, S => Object.keys(S.caught).length >= x));
A('var1', 'Shiny!', 'Catch a shiny fish.', S => Object.values(S.vars || {}).some(v => v.shiny > 0));
A('var2', 'Pure gold', 'Catch a golden fish.', S => Object.values(S.vars || {}).some(v => v.golden > 0));
A('var3', 'Full set', 'Catch the normal, shiny and golden version of one kind of fish.', S => Object.entries(S.vars || {}).some(([k, v]) => v.shiny > 0 && v.golden > 0 && (S.caught[k] | 0) > 0));
A('var4', 'Shiny collection', 'Catch a shiny version of every kind of fish.', S => FISH.every(f => (S.vars?.[f.id]?.shiny | 0) > 0));
A('var5', 'The complete wall', 'Catch every kind of fish in all three versions.', S => FISH.every(f => (S.vars?.[f.id]?.shiny | 0) > 0 && (S.vars?.[f.id]?.golden | 0) > 0));
A('legend1', 'Old Whiskers', 'Catch the legendary catfish.', S => (S.caught.whiskers | 0) > 0);
A('legend2', 'Here be serpents', 'Catch the Lake Serpent.', S => (S.caught.serpent | 0) > 0);
[['Fish on!', 1], ['Wrestler', 25], ['Old man and the lake', 100]].forEach(([n, x], k) => A(`fight${k}`, n, `Reel in ${x} big bite${x > 1 ? 's' : ''}.`, S => S.st.fightsWonAll >= x));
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
