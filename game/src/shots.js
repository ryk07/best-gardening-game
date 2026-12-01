// Verdant Hollow — staged screenshot scenes behind ?shot=start|play|
// harvest|winter. Each one plays the real rules forward from a fresh
// garden, so the frame is what a real game looks like, and the same seed
// always gives the same frame.
import { CROPS } from './config.js';
import { applyTool, buySeeds, endDay, newGame } from './state.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// Plant a spread of crops at different stages: till, plant, water, then
// run whole days so the beds show sprouts, bushes and ripe crops at once.
function growGarden(state, days) {
  const plan = ['lettuce', 'carrot', 'tomato', 'bean', 'corn', 'pumpkin', 'berry', 'sunflower', 'lettuce', 'carrot', 'tomato', 'corn'];
  for (let i = 0; i < 12; i += 1) {
    state.selectedCrop = plan[i];
    if ((state.seeds[plan[i]] ?? 0) <= 0) buySeeds(state, plan[i], 1);
    applyTool(state, i, 'hoe');
    applyTool(state, i, 'seed');
    applyTool(state, i, 'water');
    if (i % 3 === 0) applyTool(state, i, 'compost');
  }
  for (let d = 0; d < days; d += 1) {
    for (let i = 0; i < 12; i += 1) {
      const plot = state.plots[i];
      // Tend the garden first: clear any weeds or pests, then water.
      if (plot.weed || plot.pest) applyTool(state, i, 'shovel');
      if (plot.crop && !plot.ready) applyTool(state, i, 'water');
    }
    endDay(state);
  }
  return state;
}

export function stageShot(name) {
  const state = newGame(20261201);
  // A mid-game garden: every crop unlocked, seeds in hand, coins to spend.
  state.level = 4;
  state.coins = 120;
  for (const crop of CROPS) state.seeds[crop.id] = 4;
  if (name === 'start') {
    growGarden(state, 2);
    return { state, screen: SCREEN_TITLE };
  }
  if (name === 'harvest') {
    growGarden(state, 6);
    // Pick a few ripe crops so the basket and the coin count show the payoff.
    for (let i = 0; i < 12; i += 1) {
      if (state.plots[i].ready && state.harvested < 3) applyTool(state, i, 'harvest');
    }
    state.tool = 'harvest';
    return { state, screen: SCREEN_PLAY };
  }
  if (name === 'winter') {
    growGarden(state, 6);
    // Fast-forward to winter (day 22) so the calendar shows the fourth
    // season and the frostberries ripen in their favourite season.
    while (state.day < 22) {
      for (let i = 0; i < 12; i += 1) {
        const plot = state.plots[i];
        if (plot.weed || plot.pest) applyTool(state, i, 'shovel');
        if (plot.crop && !plot.ready) applyTool(state, i, 'water');
      }
      endDay(state);
    }
    state.tool = 'water';
    return { state, screen: SCREEN_PLAY };
  }
  // play: a rich mid-game summer garden, watering can in hand.
  growGarden(state, 4);
  state.tool = 'water';
  return { state, screen: SCREEN_PLAY };
}

export function cropNames() {
  return CROPS.map((c) => c.name).join(', ');
}
