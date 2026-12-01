// beds.js — the garden beds: plot state, planting, watering, harvesting,
// and the overnight step where water and soil carry from one day to the next.

import { LAYOUT } from './config.js';
import { isRipe } from './crops.js';

export const BED_COUNT = 3;
export const PLOTS_PER_BED = 5;

export function createBeds() {
  const beds = [];
  for (let bed = 0; bed < BED_COUNT; bed++) {
    for (let col = 0; col < PLOTS_PER_BED; col++) {
      beds.push({
        bed, col,
        crop: null, grown: 0,
        water: 0, // 0 dry, 1 damp, 2 soaked — water carries between days
        dryNights: 0,
        wilted: false,
      });
    }
  }
  return beds;
}

/** Pixel rect of a plot, matching render.js exactly. */
export function plotRect(plot) {
  const bed = LAYOUT.beds[plot.bed];
  const p = LAYOUT.plot;
  return {
    x: bed.x + p.inset + plot.col * (p.w + p.gap),
    y: bed.y + p.inset,
    w: p.w,
    h: p.h,
  };
}

/** Which plot, if any, sits under a point in garden coordinates. */
export function plotAt(beds, x, y) {
  for (const plot of beds) {
    const r = plotRect(plot);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return plot;
  }
  return null;
}

export function plantPlot(plot, crop) {
  if (plot.crop || plot.wilted) return false;
  plot.crop = crop;
  plot.grown = 0;
  plot.dryNights = 0;
  return true;
}

export function waterPlot(plot) {
  if (plot.wilted) return false;
  plot.water = 2; // soaked; dries one notch a night, so water lasts two days
  plot.dryNights = 0;
  return true;
}

export function clearPlot(plot) {
  plot.crop = null;
  plot.grown = 0;
  plot.water = 0;
  plot.dryNights = 0;
  plot.wilted = false;
  return true;
}

export function harvestPlot(plot) {
  if (!isRipe(plot)) return null;
  const crop = plot.crop;
  clearPlot(plot);
  return crop;
}

/**
 * Overnight step. A watered crop grows one stage; a dry one stalls and, after
 * two dry nights, wilts. Hardy crops grow even dry. Soil dries one notch, and
 * one extra notch before a sunny day; rain soaks every bed at dawn instead.
 */
export function advanceNight(beds, tomorrowWeather) {
  let grew = 0;
  let wilted = 0;
  for (const plot of beds) {
    if (!plot.crop || plot.wilted) continue;
    if (plot.water > 0) {
      plot.grown = Math.min(plot.grown + 1, plot.crop.days);
      plot.dryNights = 0;
      grew++;
    } else if (plot.crop.hardy) {
      plot.grown = Math.min(plot.grown + 1, plot.crop.days);
      plot.dryNights = 0;
      grew++;
    } else {
      plot.dryNights++;
      if (plot.dryNights >= 2) {
        plot.wilted = true;
        wilted++;
      }
    }
    plot.water = Math.max(0, plot.water - 1);
    if (tomorrowWeather === 'sunny') plot.water = Math.max(0, plot.water - 1);
  }
  return { grew, wilted };
}

export function soakAllBeds(beds) {
  for (const plot of beds) {
    if (!plot.wilted) plot.water = Math.min(2, plot.water + 1);
  }
}

export function countRipe(beds) {
  return beds.filter((p) => isRipe(p)).length;
}

export function countPlanted(beds) {
  return beds.filter((p) => p.crop && !p.wilted).length;
}
