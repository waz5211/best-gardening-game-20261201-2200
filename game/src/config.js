// config.js — every tunable number, crop, colour and layout rect for Sunpetal Hollow.
// One file holds the tuning so the other modules never hard-code a value twice.

export const VIEW = { width: 1280, height: 800 };

export const GAME_NAME = 'Sunpetal Hollow';
export const SEASON_NAME = 'Sunpetal Season';
export const SEASON_DAYS = 10;
export const START_COINS = 30;
export const CAN_CAPACITY = 10;
export const DEMAND_BONUS = 0.5; // +50% sell price on a crop's demand day
export const WILT_AFTER_DRY_NIGHTS = 2;

// A crop pays off on its own schedule: fast cheap Sunpetals fund the slow,
// dear Starleeks. `hardy` crops still grow one stage on a dry night.
export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', days: 2, seedCost: 3, sell: 7,
    sprout: '#7ec850', leaf: '#4da33a', bloom: '#ffd23e', fruit: '#ffb62e',
    blurb: 'Quick gold. Ripe in 2 days.',
  },
  dewturnip: {
    id: 'dewturnip', name: 'Dew Turnip', days: 2, seedCost: 4, sell: 9,
    sprout: '#8fd0a0', leaf: '#3f8f5f', bloom: '#e8f4ff', fruit: '#cfe8ff',
    blurb: 'Hardy: grows even when dry.',
    hardy: true,
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', days: 3, seedCost: 6, sell: 15,
    sprout: '#9db8e8', leaf: '#5a7ec2', bloom: '#c9a7ff', fruit: '#8f6fe8',
    blurb: 'Sweet night berries.',
  },
  cindersquash: {
    id: 'cindersquash', name: 'Cinder Squash', days: 4, seedCost: 10, sell: 26,
    sprout: '#a8c86a', leaf: '#5d8a3c', bloom: '#ff9a3d', fruit: '#e86a1e',
    blurb: 'Big and slow. Worth the wait.',
  },
  starleek: {
    id: 'starleek', name: 'Starleek', days: 5, seedCost: 14, sell: 40,
    sprout: '#b8e88a', leaf: '#6fae4e', bloom: '#fff3a0', fruit: '#ffe14d',
    blurb: 'The season prize. Plant early.',
  },
};

export const CROP_ORDER = ['sunpetal', 'dewturnip', 'moonberry', 'cindersquash', 'starleek'];

// The market wants one crop each day, fixed for the whole season and printed
// on the calendar, so planting is a real choice: chase today's demand or
// time a slow crop to ripen on its big day.
export const DEMAND_SCHEDULE = [
  'moonberry', 'sunpetal', 'cindersquash', 'dewturnip', 'starleek',
  'moonberry', 'sunpetal', 'cindersquash', 'starleek', 'moonberry',
];

// Rain waters every bed for free; sun dries the soil an extra notch overnight.
export const WEATHER_SCHEDULE = [
  'sunny', 'cloudy', 'rain', 'sunny', 'rain',
  'cloudy', 'sunny', 'rain', 'sunny', 'cloudy',
];

export const PALETTE = {
  skyTop: '#bfe6ff', skyBottom: '#fdf3d0',
  grass: '#8fc46a', grassDark: '#79b356',
  soil: '#8a5a34', soilDark: '#6f4526', soilWet: '#5d3a20',
  bedWood: '#a9804f', bedWoodDark: '#8a6a3e',
  panel: '#fff8e7', panelEdge: '#d9c49a',
  ink: '#3a2c1c', inkSoft: '#7a6a52',
  gold: '#e8a91c', water: '#3fa7e8',
  accent: '#4da33a', danger: '#c0392b',
};

// Fixed layout in logical pixels; render.js draws it, input.js hit-tests it.
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 64 },
  garden: { x: 24, y: 84, w: 856, h: 596 },
  beds: [
    { x: 24, y: 96, w: 856, h: 176 },
    { x: 24, y: 292, w: 856, h: 176 },
    { x: 24, y: 488, w: 856, h: 176 },
  ],
  plot: { w: 158, h: 158, gap: 10, inset: 8 },
  well: { x: 24, y: 688, w: 220, h: 64 },
  compostNote: { x: 260, y: 688, w: 620, h: 64 },
  sidebar: { x: 904, y: 84, w: 352, h: 676 },
  calendar: { x: 904, y: 84, w: 352, h: 148 },
  market: { x: 904, y: 244, w: 352, h: 84 },
  seeds: { x: 904, y: 340, w: 352, h: 176 },
  harvest: { x: 904, y: 528, w: 352, h: 118 },
  tools: { x: 904, y: 658, w: 352, h: 102 },
  endDay: { x: 1096, y: 12, w: 160, h: 40 },
  help: { x: 1040, y: 12, w: 44, h: 40 },
};

export const START_SEEDS = { sunpetal: 3, moonberry: 2, dewturnip: 2, cindersquash: 0, starleek: 0 };
