// Headless logic tests for Verdant Hollow's garden rules (Node, stdlib
// only). Run: node test-logic.mjs — exits non-zero on any failure.
import {
  applyTool, buySeeds, checkGoal, cropStage, endDay, goalProgress,
  levelFor, newGame, seasonOf,
} from './game/src/state.js';
import { CROPS } from './game/src/config.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
}

// Fresh garden: 12 plots, day 1 spring, 40 coins.
let s = newGame(7);
check('fresh game: 12 plots, spring day 1', s.plots.length === 12 && seasonOf(1).id === 'spring' && s.day === 1);
check('fresh game: 40 starting coins', s.coins === 40, `coins=${s.coins}`);

// Cannot plant untilled soil; hoe then plant then water.
let r = applyTool(s, 0, 'seed');
check('seed on untilled plot refused', !r.ok);
r = applyTool(s, 0, 'hoe');
check('hoe tills a plot', r.ok && s.plots[0].tilled);
r = applyTool(s, 0, 'seed');
check('seed plants lettuce', r.ok && s.plots[0].crop === 'lettuce' && s.seeds.lettuce === 5);
r = applyTool(s, 0, 'water');
check('watering works', r.ok && s.plots[0].watered === 1);
check('lettuce is stage 0 when planted', cropStage(s.plots[0]) === 0);

// Harvest before ripe is refused.
r = applyTool(s, 0, 'harvest');
check('harvest before ripe refused', !r.ok);

// Water daily: lettuce (2 days) ripens after two overnights.
endDay(s);
applyTool(s, 0, 'water');
endDay(s);
check('lettuce ripe after 2 watered days', s.plots[0].ready === true, `growth=${s.plots[0].growth}`);
const coinsBefore = s.coins;
r = applyTool(s, 0, 'harvest');
check('harvest pays double in season (spring lettuce)', r.ok && r.price === 18 && s.coins === coinsBefore + 18, `price=${r.price}`);
check('harvest gives XP and counts', s.harvested === 1 && s.xp === 10);
check('plot stays tilled after harvest', s.plots[0].tilled && !s.plots[0].crop);

// Seeds: buying costs coins and adds seeds; locked crops refuse.
const before = s.coins;
r = buySeeds(s, 'tomato', 2);
check('buy 2 tomato seeds', r.ok && s.seeds.tomato === 4 && s.coins === before - 20, `coins=${s.coins}`);
r = buySeeds(s, 'sunflower', 1);
check('level-4 sunflower locked at level 1', !r.ok);

// Compost feeds growth; shovel clears weeds.
s = newGame(11);
applyTool(s, 1, 'hoe');
applyTool(s, 1, 'seed');
applyTool(s, 1, 'compost');
check('compost grows the crop a day', s.plots[1].growth === 1 && s.coins === 35);
s.plots[2].tilled = true;
s.plots[2].weed = true;
r = applyTool(s, 2, 'shovel');
check('shovel clears weeds', r.ok && !s.plots[2].weed);

// Seasons turn every 7 days; day 8 is summer.
s = newGame(3);
for (let i = 0; i < 7; i += 1) endDay(s);
check('day 8 is summer', s.day === 8 && seasonOf(8).id === 'summer', `day=${s.day} season=${seasonOf(8).id}`);
check('day 29 wraps to spring', seasonOf(29).id === 'spring');

// Level math: 60 XP per level.
check('level 2 at 60 XP', levelFor(60) === 2 && levelFor(59) === 1);

// Season goal: 6 carrots in spring pays 30 coins.
s = newGame(5);
s.seasonHarvest.carrot = 6;
const goal = checkGoal(s);
check('spring carrot goal pays out', goal !== null && s.coins === 70, `coins=${s.coins}`);
check('goal progress reports counts', goalProgress(newGame(5)).got === 0);

// Determinism: two gardens from the same seed play identically.
function play(seed) {
  const g = newGame(seed);
  for (let i = 0; i < 12; i += 1) {
    applyTool(g, i, 'hoe');
    g.selectedCrop = CROPS[i % CROPS.length].id;
    if ((g.seeds[g.selectedCrop] ?? 0) <= 0) buySeeds(g, g.selectedCrop, 1);
    applyTool(g, i, 'seed');
    applyTool(g, i, 'water');
  }
  for (let d = 0; d < 5; d += 1) {
    for (let i = 0; i < 12; i += 1) if (g.plots[i].crop && !g.plots[i].ready) applyTool(g, i, 'water');
    endDay(g);
  }
  return JSON.stringify({ day: g.day, coins: g.coins, harvested: g.harvested, plots: g.plots.map((p) => [p.crop, p.growth, p.ready, p.weed, p.pest]) });
}
const a = play(42);
const b = play(42);
check('same seed plays byte-identically', a === b);

if (failures > 0) {
  console.log(`${failures} FAILURES`);
  process.exit(1);
}
console.log('all logic tests pass');
