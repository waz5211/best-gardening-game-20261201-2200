// scenes.js — preset gardens for screenshots: each one builds a real game
// state (the same state a player reaches by playing) so a screenshot is a
// true render of the game. ?scene=cover|sprout|harvest|finale

import { CROP_ORDER } from './config.js';
import { plantPlot, waterPlot } from './beds.js';
import { cropById, demandCropForDay } from './crops.js';

function plotAt(beds, bed, col) {
  return beds.find((p) => p.bed === bed && p.col === col);
}

function plant(beds, bed, col, cropId, grown, water) {
  const plot = plotAt(beds, bed, col);
  plantPlot(plot, cropById(cropId));
  plot.grown = grown;
  plot.water = water;
  return plot;
}

function setHarvest(inv, counts) {
  for (const [id, n] of Object.entries(counts)) inv.harvest[id] = n;
}

/** Day 4: beds at every stage, can in hand, full panels — the cover shot. */
function cover(state) {
  state.calendar.day = 4;
  state.tool = 'can';
  state.selectedSeed = 'moonberry';
  state.can = 7;
  state.inventory.coins = 48;
  state.inventory.seeds = { sunpetal: 4, dewturnip: 3, moonberry: 5, cindersquash: 2, starleek: 1 };
  setHarvest(state.inventory, { sunpetal: 3, moonberry: 2 });
  plant(state.beds, 0, 0, 'sunpetal', 2, 1); // ripe
  plant(state.beds, 0, 1, 'sunpetal', 1, 2);
  plant(state.beds, 0, 2, 'moonberry', 2, 2);
  plant(state.beds, 0, 3, 'moonberry', 1, 0);
  plant(state.beds, 0, 4, 'dewturnip', 2, 1); // ripe
  plant(state.beds, 1, 0, 'cindersquash', 3, 2);
  plant(state.beds, 1, 1, 'cindersquash', 2, 1);
  plant(state.beds, 1, 2, 'starleek', 3, 2);
  plant(state.beds, 1, 3, 'starleek', 1, 0);
  plant(state.beds, 1, 4, 'sunpetal', 0, 2);
  plant(state.beds, 2, 0, 'moonberry', 3, 1); // ripe
  plant(state.beds, 2, 1, 'dewturnip', 1, 2);
  plant(state.beds, 2, 2, 'sunpetal', 1, 1);
  plant(state.beds, 2, 3, 'cindersquash', 1, 2);
  plant(state.beds, 2, 4, 'starleek', 2, 1);
}

/** Day 1: the first morning — fresh sprouts, seeds in the pouch. */
function sprout(state) {
  state.calendar.day = 1;
  state.tool = 'hand';
  state.selectedSeed = 'sunpetal';
  state.can = 10;
  plant(state.beds, 0, 0, 'sunpetal', 0, 2);
  plant(state.beds, 0, 1, 'sunpetal', 0, 1);
  plant(state.beds, 0, 2, 'moonberry', 0, 2);
  plant(state.beds, 1, 0, 'dewturnip', 0, 1);
  plant(state.beds, 1, 1, 'dewturnip', 0, 0);
  plant(state.beds, 2, 3, 'sunpetal', 0, 2);
}

/** Day 7: a big harvest morning — ripe beds and a full basket. */
function harvest(state) {
  state.calendar.day = 7;
  state.tool = 'hand';
  state.selectedSeed = 'starleek';
  state.can = 4;
  state.inventory.coins = 96;
  state.inventory.seeds = { sunpetal: 2, dewturnip: 1, moonberry: 3, cindersquash: 2, starleek: 2 };
  setHarvest(state.inventory, { sunpetal: 5, moonberry: 4, cindersquash: 2, starleek: 1 });
  plant(state.beds, 0, 0, 'sunpetal', 2, 0);
  plant(state.beds, 0, 1, 'moonberry', 3, 1);
  plant(state.beds, 0, 2, 'cindersquash', 4, 1);
  plant(state.beds, 0, 3, 'starleek', 5, 0);
  plant(state.beds, 0, 4, 'dewturnip', 2, 1);
  plant(state.beds, 1, 0, 'moonberry', 3, 2);
  plant(state.beds, 1, 1, 'sunpetal', 2, 1);
  plant(state.beds, 1, 2, 'cindersquash', 3, 2);
  plant(state.beds, 1, 3, 'starleek', 4, 1);
  plant(state.beds, 1, 4, 'dewturnip', 1, 0);
  plant(state.beds, 2, 0, 'sunpetal', 2, 1);
  plant(state.beds, 2, 1, 'moonberry', 2, 2);
  plant(state.beds, 2, 2, 'cindersquash', 4, 0);
  plant(state.beds, 2, 3, 'starleek', 5, 1);
  plant(state.beds, 2, 4, 'dewturnip', 2, 2);
}

/** The season's end: the summary modal over a finished garden. */
function finale(state) {
  state.calendar.day = 10;
  state.tool = 'hand';
  state.inventory.coins = 187;
  state.inventory.earned = 214;
  state.inventory.spent = 57;
  state.inventory.seeds = { sunpetal: 1, dewturnip: 0, moonberry: 2, cindersquash: 1, starleek: 0 };
  setHarvest(state.inventory, { sunpetal: 2, moonberry: 1 });
  plant(state.beds, 0, 0, 'sunpetal', 2, 0);
  plant(state.beds, 0, 2, 'moonberry', 3, 0);
  plant(state.beds, 1, 1, 'cindersquash', 4, 0);
  plant(state.beds, 2, 3, 'starleek', 5, 0);
  state.modal = {
    kind: 'season',
    title: '🌻 Season Complete!',
    lines: [
      'The Sunpetal Season is over. The garden rests.',
      '',
      'Coins earned from selling: 214',
      'Seeds bought: 57 coins · Final purse: 187 coins',
      'Harvests picked: 23',
    ],
    rating: '🏆 Master Gardener!',
    button: 'Play Again',
  };
}

const SCENES = { cover, sprout, harvest, finale };

export function loadScene(state, name) {
  const build = SCENES[name];
  if (!build) return false;
  build(state);
  // A scene jumps to a later day, so the market must follow the calendar.
  state.demandCrop = demandCropForDay(state.calendar.day);
  state.plantedCount = state.beds.filter((p) => p.crop).length;
  return true;
}
