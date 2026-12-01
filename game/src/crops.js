// crops.js — what a crop is and how it grows: stages, ripeness, wilting,
// and what it sells for on a given day of the season.

import { CROPS, DEMAND_BONUS, DEMAND_SCHEDULE } from './config.js';

export function cropById(id) {
  return CROPS[id] ?? null;
}

/** Growth stages a crop passes through: 0 sprout, 1 leaves, 2 budding, 3 ripe. */
export function stageCount(crop) {
  return crop.days + 1;
}

export function isRipe(plot) {
  return plot.crop !== null && plot.grown >= plot.crop.days;
}

export function stageName(plot) {
  if (plot.wilted) return 'wilted';
  if (!plot.crop) return 'empty';
  if (isRipe(plot)) return 'ripe';
  if (plot.grown === 0) return 'sprout';
  if (plot.grown === 1) return 'leaves';
  return 'budding';
}

/** The crop the market pays a bonus for on this day (1-based). */
export function demandCropForDay(day) {
  return DEMAND_SCHEDULE[(day - 1) % DEMAND_SCHEDULE.length];
}

/** Sell price of one unit, with the demand-day bonus applied. */
export function sellPrice(crop, day) {
  const bonus = demandCropForDay(day) === crop.id ? DEMAND_BONUS : 0;
  return Math.round(crop.sell * (1 + bonus));
}

/** One-line description of a plot for the hover tooltip. */
export function describePlot(plot, day) {
  if (plot.wilted) return 'Wilted — clear it with the trowel.';
  if (!plot.crop) return 'Empty soil — pick a seed and plant.';
  const crop = plot.crop;
  if (isRipe(plot)) return `${crop.name} is ripe! Harvest it (worth ${sellPrice(crop, day)} coins).`;
  const left = crop.days - plot.grown;
  const water = plot.water > 0 ? 'Watered — will grow tonight.' : 'Dry — water it or it stalls.';
  return `${crop.name}: ${stageName(plot)}, ripe in ${left} day${left === 1 ? '' : 's'}. ${water}`;
}
