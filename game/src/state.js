// Verdant Hollow — garden state: plots, days, seasons, coins, XP and the
// rules that move a crop from seed to harvest. Pure logic, no drawing.
import {
  CROPS, DAYS_PER_SEASON, DAYS_PER_YEAR, PLOT_COUNT, START_COINS,
  COMPOST_COST, WEED_CHANCE, PEST_CHANCE, SEASONS, SEASON_GOALS,
  WEATHER, XP_PER_HARVEST, XP_LEVEL_STEP,
} from './config.js';
import { mulberry32, pick, chance } from './random.js';

export function cropById(id) {
  return CROPS.find((c) => c.id === id);
}

export function seasonOf(day) {
  const index = Math.floor(((day - 1) % DAYS_PER_YEAR) / DAYS_PER_SEASON);
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function weatherFor(day, rng) {
  // Rain is rarer in summer, common in winter; seeded so a day's weather
  // is fixed for that day number.
  const season = seasonOf(day);
  const table = season.id === 'winter'
    ? ['rain', 'rain', 'cloudy', 'sunny', 'storm']
    : season.id === 'summer'
      ? ['sunny', 'sunny', 'sunny', 'cloudy', 'rain']
      : ['sunny', 'sunny', 'cloudy', 'cloudy', 'rain'];
  const id = pick(rng, table);
  return WEATHER.find((w) => w.id === id);
}

export function newPlot() {
  return { tilled: false, crop: null, growth: 0, watered: 0, fed: false, weed: false, pest: false, ready: false };
}

export function newGame(seed = 20261201) {
  const rng = mulberry32(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(newPlot());
  return {
    seed,
    day: 1,
    coins: START_COINS,
    xp: 0,
    level: 1,
    harvested: 0,
    earned: 0,
    seasonHarvest: {},
    goalDone: false,
    tool: 'water',
    selectedCrop: 'lettuce',
    seeds: { lettuce: 6, carrot: 4, tomato: 2 },
    basket: {},
    plots,
    weather: weatherFor(1, rng),
    log: ['Welcome to Verdant Hollow! Till a plot, plant a seed, water it.'],
    over: false,
    festival: null,
    rng,
  };
}

export function levelFor(xp) {
  return 1 + Math.floor(xp / XP_LEVEL_STEP);
}

export function unlockedCrops(state) {
  return CROPS.filter((c) => c.level <= state.level);
}

export function cropStage(plot) {
  if (!plot.crop) return -1;
  const crop = cropById(plot.crop);
  const stageCount = crop.stages.length;
  const ratio = Math.min(1, plot.growth / crop.days);
  return Math.min(stageCount - 1, Math.floor(ratio * stageCount));
}

export function canAfford(state, cost) {
  return state.coins >= cost;
}

export function buySeeds(state, cropId, count = 1) {
  const crop = cropById(cropId);
  if (!crop || crop.level > state.level) return { ok: false, why: 'Locked — reach level ' + crop.level };
  const cost = crop.seed * count;
  if (!canAfford(state, cost)) return { ok: false, why: 'Not enough coins' };
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  return { ok: true };
}

export function applyTool(state, plotIndex, tool) {
  const plot = state.plots[plotIndex];
  if (!plot) return { ok: false, why: 'No plot there' };
  if (tool === 'hoe') {
    if (plot.tilled) return { ok: false, why: 'Already tilled' };
    if (plot.crop) return { ok: false, why: 'A crop grows here' };
    plot.tilled = true;
    plot.weed = false;
    return { ok: true, sound: 'dig' };
  }
  if (tool === 'seed') {
    if (!plot.tilled) return { ok: false, why: 'Till the soil first (Hoe)' };
    if (plot.crop) return { ok: false, why: 'Already planted' };
    const have = state.seeds[state.selectedCrop] ?? 0;
    if (have <= 0) return { ok: false, why: 'Out of ' + cropById(state.selectedCrop).name + ' seeds — buy more' };
    state.seeds[state.selectedCrop] = have - 1;
    plot.crop = state.selectedCrop;
    plot.growth = 0;
    plot.watered = 0;
    plot.fed = false;
    plot.ready = false;
    return { ok: true, sound: 'plant' };
  }
  if (tool === 'water') {
    if (!plot.crop) return { ok: false, why: 'Nothing planted here' };
    if (plot.ready) return { ok: false, why: 'Already ripe — harvest it!' };
    plot.watered += 1;
    return { ok: true, sound: 'water' };
  }
  if (tool === 'harvest') {
    if (!plot.ready) return { ok: false, why: plot.crop ? 'Not ripe yet' : 'Nothing to pick' };
    return harvestPlot(state, plotIndex);
  }
  if (tool === 'compost') {
    if (!plot.crop) return { ok: false, why: 'Nothing growing here' };
    if (plot.fed) return { ok: false, why: 'Already fed this crop' };
    if (!canAfford(state, COMPOST_COST)) return { ok: false, why: 'Compost costs ' + COMPOST_COST + ' coins' };
    state.coins -= COMPOST_COST;
    plot.fed = true;
    plot.growth += 1;
    if (plot.growth >= cropById(plot.crop).days) plot.ready = true;
    return { ok: true, sound: 'feed' };
  }
  if (tool === 'shovel') {
    if (plot.weed) { plot.weed = false; return { ok: true, sound: 'clear' }; }
    if (plot.pest) { plot.pest = false; return { ok: true, sound: 'clear' }; }
    if (plot.crop && !plot.ready) { plot.crop = null; plot.growth = 0; plot.watered = 0; plot.fed = false; return { ok: true, sound: 'clear' }; }
    if (plot.tilled) { plot.tilled = false; return { ok: true, sound: 'clear' }; }
    return { ok: false, why: 'Nothing to clear' };
  }
  return { ok: false, why: 'Unknown tool' };
}

export function harvestPlot(state, plotIndex) {
  const plot = state.plots[plotIndex];
  const crop = cropById(plot.crop);
  const season = seasonOf(state.day);
  const inSeason = crop.season === season.id;
  const price = crop.sell * (inSeason ? 2 : 1);
  state.coins += price;
  state.earned += price;
  state.harvested += 1;
  state.xp += XP_PER_HARVEST;
  state.basket[crop.id] = (state.basket[crop.id] ?? 0) + 1;
  state.seasonHarvest[crop.id] = (state.seasonHarvest[crop.id] ?? 0) + 1;
  const newLevel = levelFor(state.xp);
  const leveled = newLevel > state.level;
  if (leveled) state.level = newLevel;
  const fresh = newPlot();
  fresh.tilled = true;
  state.plots[plotIndex] = fresh;
  state.log.unshift(`Harvested ${crop.name} for ${price} coins${inSeason ? ' — in season, double pay!' : ''}`);
  return { ok: true, sound: 'harvest', price, leveled, inSeason };
}

export function checkGoal(state) {
  const season = seasonOf(state.day);
  const goal = SEASON_GOALS[season.id];
  if (!goal || state.goalDone) return null;
  const got = state.seasonHarvest[goal.crop] ?? 0;
  if (got >= goal.count) {
    state.goalDone = true;
    state.coins += goal.reward;
    state.xp += 25;
    state.level = levelFor(state.xp);
    state.log.unshift(`Season goal done! +${goal.reward} coins, +25 XP`);
    return goal;
  }
  return null;
}

// Overnight: crops grow when watered (or rained on), weeds and pests may
// appear, the season may turn, and a new day begins with fresh weather.
export function endDay(state) {
  const rng = state.rng;
  const weather = state.weather;
  const season = seasonOf(state.day);
  let grew = 0;
  let withered = 0;
  for (const plot of state.plots) {
    if (!plot.crop) {
      if (plot.tilled && chance(rng, WEED_CHANCE * 0.5)) plot.weed = true;
      continue;
    }
    if (plot.pest) { withered += 1; plot.crop = null; plot.growth = 0; plot.pest = false; continue; }
    const crop = cropById(plot.crop);
    const watered = plot.watered + (weather.water ? 1 : 0);
    const inSeason = crop.season === season.id;
    const thirsty = plot.watered < crop.water && !weather.water;
    if (watered > 0) {
      plot.growth += inSeason ? 1.25 : 1;
      grew += 1;
    } else if (thirsty && chance(rng, 0.3)) {
      plot.growth = Math.max(0, plot.growth - 0.5);
    }
    plot.watered = 0;
    if (plot.growth >= crop.days) plot.ready = true;
    if (plot.tilled && chance(rng, WEED_CHANCE)) plot.weed = true;
    if (!plot.ready && chance(rng, PEST_CHANCE)) plot.pest = true;
  }
  const goal = checkGoal(state);
  const seasonEnds = dayInSeason(state.day) === DAYS_PER_SEASON;
  state.day += 1;
  const newSeason = seasonOf(state.day);
  state.weather = weatherFor(state.day, rng);
  state.goalDone = seasonEnds ? false : state.goalDone;
  if (seasonEnds) state.seasonHarvest = {};
  if (seasonEnds) {
    state.festival = {
      season: season.id,
      harvested: state.harvested,
      earned: state.earned,
    };
    state.log.unshift(`The ${season.name} festival! ${state.harvested} crops harvested so far.`);
  }
  const allRipe = state.plots.some((p) => p.crop) && state.plots.every((p) => !p.crop || p.ready);
  state.log.unshift(
    `Day ${state.day} — ${newSeason.name}. ${state.weather.name}.` +
    (allRipe ? ' Everything is ripe — harvest!' :
      grew ? ` ${grew} crop${grew > 1 ? 's' : ''} grew.` : ' Nothing grew — water your crops!') +
    (withered ? ` ${withered} crop${withered > 1 ? 's' : ''} withered to pests.` : ''),
  );
  return { grew, withered, goal, seasonEnds };
}

export function goalProgress(state) {
  const season = seasonOf(state.day);
  const goal = SEASON_GOALS[season.id];
  if (!goal) return null;
  return { ...goal, got: state.seasonHarvest[goal.crop] ?? 0, done: state.goalDone };
}
