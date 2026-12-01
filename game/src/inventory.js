// inventory.js — coins, the seed pouch and the harvest basket: buying seeds,
// storing what is picked, and selling it at the market stall.

import { CROP_ORDER, START_COINS, START_SEEDS } from './config.js';
import { cropById, sellPrice } from './crops.js';

export function createInventory() {
  return {
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    earned: 0, // coins ever earned from selling — the season score
    spent: 0,
  };
}

export function seedCount(inv, cropId) {
  return inv.seeds[cropId] ?? 0;
}

export function buySeed(inv, cropId) {
  const crop = cropById(cropId);
  if (!crop || inv.coins < crop.seedCost) return false;
  inv.coins -= crop.seedCost;
  inv.spent += crop.seedCost;
  inv.seeds[cropId] = (inv.seeds[cropId] ?? 0) + 1;
  return true;
}

export function useSeed(inv, cropId) {
  if ((inv.seeds[cropId] ?? 0) <= 0) return false;
  inv.seeds[cropId] -= 1;
  return true;
}

export function addHarvest(inv, cropId) {
  inv.harvest[cropId] = (inv.harvest[cropId] ?? 0) + 1;
}

export function harvestCount(inv, cropId) {
  return inv.harvest[cropId] ?? 0;
}

export function sellHarvest(inv, cropId, day) {
  const count = harvestCount(inv, cropId);
  if (count <= 0) return 0;
  const crop = cropById(cropId);
  const value = count * sellPrice(crop, day);
  inv.harvest[cropId] = 0;
  inv.coins += value;
  inv.earned += value;
  return value;
}

export function sellAllHarvest(inv, day) {
  let total = 0;
  for (const id of CROP_ORDER) total += sellHarvest(inv, id, day);
  return total;
}

/** What the whole harvest basket is worth right now. */
export function harvestValue(inv, day) {
  let total = 0;
  for (const id of CROP_ORDER) {
    total += harvestCount(inv, id) * sellPrice(cropById(id), day);
  }
  return total;
}

export function totalHarvestCount(inv) {
  return CROP_ORDER.reduce((sum, id) => sum + harvestCount(inv, id), 0);
}
