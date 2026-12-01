// Verdant Hollow — crop, season and tuning data. Every number here is the
// game's economy: growth days, water needs, prices and season bonuses.

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', bonus: 'dew' },
  { id: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', bonus: 'sun' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', sky: '#ffd9b0', bonus: 'ember' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', sky: '#d6eaf8', bonus: 'frost' },
];
export const DAYS_PER_SEASON = 7;
export const DAYS_PER_YEAR = 28;

// A crop: id, display name, colour per growth stage, days to ripen, water
// needed (days it must be watered), seed price, harvest sell price, the
// season it loves (grows a day faster, sells for double) and the level
// that unlocks it in the seed shop.
export const CROPS = [
  { id: 'lettuce', name: 'Dew Lettuce', stages: ['#8fce6e', '#6db84f', '#4da337', '#3d8a2c'], days: 2, water: 1, seed: 4, sell: 9, season: 'spring', level: 1, icon: '🥬' },
  { id: 'carrot', name: 'Mooncarrot', stages: ['#9ed07a', '#e08a3c', '#d9731a', '#c25e0e'], days: 3, water: 2, seed: 6, sell: 14, season: 'spring', level: 1, icon: '🥕' },
  { id: 'tomato', name: 'Ember Tomato', stages: ['#7fb95a', '#a8c94a', '#e05a3c', '#c22e1a'], days: 4, water: 3, seed: 10, sell: 26, season: 'summer', level: 1, icon: '🍅' },
  { id: 'bean', name: 'Skybean', stages: ['#8fce6e', '#5aa844', '#3f8f3a', '#2f7a2e'], days: 3, water: 2, seed: 8, sell: 20, season: 'summer', level: 2, icon: '🫘' },
  { id: 'corn', name: 'Golden Corn', stages: ['#a8d878', '#d9c25a', '#e8b73c', '#d99a1a'], days: 5, water: 3, seed: 12, sell: 32, season: 'autumn', level: 2, icon: '🌽' },
  { id: 'pumpkin', name: 'Pumpkid', stages: ['#8fce6e', '#e09a3c', '#e07b1a', '#d95f0e'], days: 6, water: 4, seed: 16, sell: 48, season: 'autumn', level: 3, icon: '🎃' },
  { id: 'berry', name: 'Frostberry', stages: ['#9ec8e8', '#7fb3d5', '#c98ad5', '#a55fc0'], days: 4, water: 2, seed: 14, sell: 38, season: 'winter', level: 3, icon: '🫐' },
  { id: 'sunflower', name: 'Sunpetal', stages: ['#8fce6e', '#c9d94a', '#f2c705', '#e8a800'], days: 5, water: 3, seed: 18, sell: 55, season: 'summer', level: 4, icon: '🌻' },
];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till a plot' },
  { id: 'seed', name: 'Seeds', key: '2', hint: 'Plant the chosen seed' },
  { id: 'water', name: 'Watering Can', key: '3', hint: 'Water a plot' },
  { id: 'harvest', name: 'Harvest Basket', key: '4', hint: 'Pick ripe crops' },
  { id: 'compost', name: 'Compost', key: '5', hint: 'Feed the soil (+1 growth)' },
  { id: 'shovel', name: 'Shovel', key: '6', hint: 'Clear weeds & spent plants' },
];

export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const PLOT_COUNT = PLOT_COLS * PLOT_ROWS;
export const START_COINS = 40;
export const COMPOST_COST = 5;
export const WEED_CHANCE = 0.15;
export const PEST_CHANCE = 0.08;
export const XP_PER_HARVEST = 10;
export const XP_LEVEL_STEP = 60;

// Season goals: one per season, paid in coins and XP when the harvest
// count is reached before the season ends.
export const SEASON_GOALS = {
  spring: { crop: 'carrot', count: 6, reward: 30, text: 'Harvest 6 Mooncarrots' },
  summer: { crop: 'tomato', count: 6, reward: 40, text: 'Harvest 6 Ember Tomatoes' },
  autumn: { crop: 'pumpkin', count: 4, reward: 50, text: 'Harvest 4 Pumpkids' },
  winter: { crop: 'berry', count: 5, reward: 45, text: 'Harvest 5 Frostberries' },
};

export const WEATHER = [
  { id: 'sunny', name: 'Sunny', icon: '☀️', water: 0 },
  { id: 'cloudy', name: 'Cloudy', icon: '⛅', water: 0 },
  { id: 'rain', name: 'Rain', icon: '🌧️', water: 1 },
  { id: 'storm', name: 'Storm', icon: '⛈️', water: 1 },
];
