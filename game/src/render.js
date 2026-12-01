// render.js — everything the player sees: the sky and beds, each crop at
// every stage of growth, the calendar, market, inventories and tools, the
// watering can held in the hand, and the day and season summaries.

import {
  CROP_ORDER, LAYOUT, PALETTE, SEASON_NAME, VIEW,
} from './config.js';
import { cropById, describePlot, isRipe, sellPrice, stageName } from './crops.js';
import { plotRect } from './beds.js';
import { calendarDays, weatherForDay, weatherLabel } from './calendar.js';
import {
  harvestCount, harvestValue, seedCount, totalHarvestCount,
} from './inventory.js';
import {
  harvestRowRect, seedBuyRect, seedRowRect, sellAllRect, toolButtonRect,
} from './input.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, rect, title) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, rect.x + 12, rect.y + 20);
  }
}

function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

/** Deterministic jitter so a plant sways the same way every frame. */
function jitter(seed, n) {
  const v = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

function drawPlant(ctx, plot, cx, baseY, size, time) {
  const crop = plot.crop;
  const sway = Math.sin(time / 900 + plot.bed * 2 + plot.col) * 2;
  const grown = plot.grown;
  const j = jitter(plot.bed * 5 + plot.col, 1);

  if (plot.wilted) {
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 8, baseY);
    ctx.lineTo(cx - 4 + sway, baseY - 18);
    ctx.moveTo(cx + 6, baseY);
    ctx.lineTo(cx + 2 + sway, baseY - 14);
    ctx.stroke();
    text(ctx, '✕', cx, baseY - 22, 'bold 16px system-ui, sans-serif', '#8a7a5a', 'center');
    return;
  }
  if (!crop) return;

  // Stage 0: a sprout. Stage 1: leaves. Stage 2: a bud. Stage 3: ripe fruit.
  const stemH = 12 + grown * 12;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - stemH * 0.6, cx + sway, baseY - stemH);
  ctx.stroke();

  const leaf = (dx, dy, s) => {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(cx + dx + sway * 0.5, baseY - dy, 9 * s, 5 * s, dx > 0 ? 0.6 : -0.6, 0, Math.PI * 2);
    ctx.fill();
  };
  if (grown >= 0) leaf(-8, 8, 0.8);
  if (grown >= 1) { leaf(9, 16, 1); leaf(-9, 20, 1); }
  if (grown >= 2) { leaf(10, 28, 1.1); leaf(-10, 32, 1.1); }

  const topY = baseY - stemH;
  if (grown === 0) {
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 5 + sway, topY, 6, 3.5, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 5 + sway, topY, 6, 3.5, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (grown === 1) {
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.arc(cx + sway, topY - 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (grown === 2) {
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(cx + sway, topY - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(cx + sway - 2, topY - 6, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ripe: the crop's own fruit or flower, big and unmistakable.
    const fruit = crop.fruit;
    ctx.fillStyle = fruit;
    if (crop.id === 'sunpetal' || crop.id === 'starleek') {
      for (let p = 0; p < 6; p++) {
        const a = (p / 6) * Math.PI * 2 + j;
        ctx.beginPath();
        ctx.ellipse(cx + sway + Math.cos(a) * 11, topY - 6 + Math.sin(a) * 11, 8, 5, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath();
      ctx.arc(cx + sway, topY - 6, 7, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'moonberry' || crop.id === 'dewturnip') {
      for (let p = 0; p < 3; p++) {
        ctx.beginPath();
        ctx.arc(cx + sway - 9 + p * 9, topY - 8 - (p % 2) * 5, 6.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(cx + sway - 11, topY - 12, 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(cx + sway, topY - 8, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a3c10';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + sway, topY - 17);
      ctx.quadraticCurveTo(cx + sway + 4, topY - 22, cx + sway + 8, topY - 20);
      ctx.stroke();
    }
    // Sparkle so ripe crops catch the eye.
    const tw = 0.5 + 0.5 * Math.sin(time / 300 + plot.col * 1.7);
    ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * tw})`;
    ctx.beginPath();
    ctx.arc(cx + 16, topY - 22, 2.5, 0, Math.PI * 2);
    ctx.arc(cx - 15, topY - 16, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBeds(ctx, state, time) {
  for (const bed of LAYOUT.beds) {
    ctx.fillStyle = PALETTE.bedWood;
    roundRect(ctx, bed.x, bed.y, bed.w, bed.h, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.bedWoodDark;
    roundRect(ctx, bed.x + 4, bed.y + 4, bed.w - 8, bed.h - 8, 9);
    ctx.fill();
  }
  for (const plot of state.beds) {
    const r = plotRect(plot);
    ctx.fillStyle = plot.water > 0 ? PALETTE.soilWet : PALETTE.soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 3; f++) {
      const fy = r.y + (r.h / 4) * f;
      ctx.beginPath();
      ctx.moveTo(r.x + 10, fy);
      ctx.lineTo(r.x + r.w - 10, fy);
      ctx.stroke();
    }
    // Water sheen on damp soil.
    if (plot.water > 0) {
      ctx.fillStyle = `rgba(63,167,232,${plot.water === 2 ? 0.28 : 0.14})`;
      roundRect(ctx, r.x + 4, r.y + r.h - 22, r.w - 8, 16, 8);
      ctx.fill();
    }
    drawPlant(ctx, plot, r.x + r.w / 2, r.y + r.h - 18, r.w, time);
    if (isRipe(plot)) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
      ctx.stroke();
    }
    // Water drops: 0 dry, 1 one drop, 2 two drops.
    ctx.fillStyle = PALETTE.water;
    for (let d = 0; d < plot.water; d++) {
      const dx = r.x + r.w - 18 - d * 16;
      ctx.beginPath();
      ctx.arc(dx, r.y + 14, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(dx - 5, r.y + 13);
      ctx.lineTo(dx, r.y + 4);
      ctx.lineTo(dx + 5, r.y + 13);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawWell(ctx, state) {
  const rect = LAYOUT.well;
  ctx.fillStyle = '#7fa8c9';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = '#5d84a5';
  ctx.lineWidth = 2;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.stroke();
  ctx.fillStyle = '#3f6d8f';
  ctx.beginPath();
  ctx.ellipse(rect.x + 52, rect.y + 32, 34, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fd4f2';
  ctx.beginPath();
  ctx.ellipse(rect.x + 52, rect.y + 30, 26, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '💧 The Well', rect.x + 100, rect.y + 26, 'bold 15px system-ui, sans-serif', '#12324a');
  text(ctx, `Refill the can (${state.can}/10 💧)`, rect.x + 100, rect.y + 46, '12px system-ui, sans-serif', '#12324a');
}

function drawTopBar(ctx, state) {
  const bar = LAYOUT.topBar;
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
  text(ctx, '🌻 Sunpetal Hollow', 24, 40, 'bold 24px system-ui, sans-serif', '#ffe9a8');
  text(ctx, SEASON_NAME, 300, 40, '15px system-ui, sans-serif', '#d8ecc8');
  const weather = weatherLabel(weatherForDay(state.calendar.day));
  text(ctx, `Day ${state.calendar.day} / ${state.calendar.days}`, 470, 40, 'bold 17px system-ui, sans-serif', '#ffffff');
  text(ctx, `${weather.icon} ${weather.word}`, 580, 40, '15px system-ui, sans-serif', '#d8ecc8');
  text(ctx, `🪙 ${state.inventory.coins} coins`, 700, 40, 'bold 17px system-ui, sans-serif', '#ffd23e');
  text(ctx, `🌱 ${state.plantedCount} planted · 🍓 ${totalHarvestCount(state.inventory)} in basket`, 830, 40, '14px system-ui, sans-serif', '#d8ecc8');
  // End Day button.
  ctx.fillStyle = '#e8a91c';
  roundRect(ctx, LAYOUT.endDay.x, LAYOUT.endDay.y, LAYOUT.endDay.w, LAYOUT.endDay.h, 8);
  ctx.fill();
  text(ctx, 'End Day ⏾', LAYOUT.endDay.x + 80, LAYOUT.endDay.y + 27, 'bold 16px system-ui, sans-serif', '#3a2c1c', 'center');
  ctx.fillStyle = '#4a6b35';
  roundRect(ctx, LAYOUT.help.x, LAYOUT.help.y, LAYOUT.help.w, LAYOUT.help.h, 8);
  ctx.fill();
  text(ctx, '?', LAYOUT.help.x + 22, LAYOUT.help.y + 28, 'bold 20px system-ui, sans-serif', '#ffffff', 'center');
}

function drawCalendarPanel(ctx, state) {
  const rect = LAYOUT.calendar;
  panel(ctx, rect, '📅 Season calendar');
  const days = calendarDays(state.calendar);
  const cw = 62;
  const ch = 46;
  days.forEach((d, i) => {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const x = rect.x + 12 + col * cw;
    const y = rect.y + 30 + row * (ch + 8);
    ctx.fillStyle = d.current ? '#ffe9a8' : d.past ? '#e8dfc8' : '#ffffff';
    ctx.strokeStyle = d.current ? '#e8a91c' : PALETTE.panelEdge;
    ctx.lineWidth = d.current ? 3 : 1;
    roundRect(ctx, x, y, cw - 6, ch, 7);
    ctx.fill();
    ctx.stroke();
    const w = weatherLabel(d.weather);
    const crop = cropById(d.demand);
    text(ctx, `${d.day}`, x + 6, y + 16, 'bold 13px system-ui, sans-serif', PALETTE.ink);
    text(ctx, w.icon, x + cw - 22, y + 16, '13px system-ui, sans-serif', PALETTE.ink);
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(x + 12, y + 32, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, x + 22, y + 36, '10px system-ui, sans-serif', PALETTE.inkSoft);
  });
  text(ctx, '● = the crop the market wants that day (+50%)', rect.x + 12, rect.y + rect.h - 8, '11px system-ui, sans-serif', PALETTE.inkSoft);
}

function drawMarketPanel(ctx, state) {
  const rect = LAYOUT.market;
  panel(ctx, rect, '🏪 Market today');
  const crop = cropById(state.demandCrop);
  ctx.fillStyle = crop.bloom;
  ctx.beginPath();
  ctx.arc(rect.x + 28, rect.y + 52, 14, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${crop.name} wanted!`, rect.x + 52, rect.y + 48, 'bold 16px system-ui, sans-serif', PALETTE.ink);
  text(ctx, `Sells for ${Math.round(crop.sell * 1.5)} coins today (usually ${crop.sell}).`, rect.x + 52, rect.y + 68, '13px system-ui, sans-serif', PALETTE.inkSoft);
}

function drawSeedPanel(ctx, state) {
  const rect = LAYOUT.seeds;
  panel(ctx, rect, '🌰 Seed pouch  (click a row to pick it, + to buy)');
  CROP_ORDER.forEach((id, i) => {
    const crop = cropById(id);
    const row = seedRowRect(i);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#ffffff';
    ctx.strokeStyle = selected ? '#e8a91c' : '#e8dfc8';
    ctx.lineWidth = selected ? 2 : 1;
    roundRect(ctx, row.x, row.y, row.w, row.h, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = crop.bloom;
    ctx.beginPath();
    ctx.arc(row.x + 12, row.y + 12, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, row.x + 26, row.y + 17, '13px system-ui, sans-serif', PALETTE.ink);
    text(ctx, `×${seedCount(state.inventory, id)}`, row.x + 130, row.y + 17, 'bold 13px system-ui, sans-serif', PALETTE.ink);
    text(ctx, `${crop.days}d · sells ${crop.sell}`, row.x + 168, row.y + 17, '12px system-ui, sans-serif', PALETTE.inkSoft);
    const buy = seedBuyRect(i);
    const afford = state.inventory.coins >= crop.seedCost;
    ctx.fillStyle = afford ? '#4da33a' : '#b8b0a0';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 5);
    ctx.fill();
    text(ctx, `+ ${crop.seedCost}🪙`, buy.x + 24, buy.y + 16, 'bold 11px system-ui, sans-serif', '#ffffff', 'center');
  });
}

function drawHarvestPanel(ctx, state) {
  const rect = LAYOUT.harvest;
  panel(ctx, rect, '🧺 Harvest basket');
  const sell = sellAllRect();
  const value = harvestValue(state.inventory, state.calendar.day);
  ctx.fillStyle = value > 0 ? '#e8a91c' : '#b8b0a0';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 5);
  ctx.fill();
  text(ctx, `Sell all ${value}🪙`, sell.x + 42, sell.y + 14, 'bold 11px system-ui, sans-serif', '#ffffff', 'center');
  let any = false;
  CROP_ORDER.forEach((id, i) => {
    const count = harvestCount(state.inventory, id);
    if (count <= 0) return;
    any = true;
    const row = harvestRowRect(i);
    const crop = cropById(id);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(row.x + 8, row.y + 8, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${crop.name} ×${count}`, row.x + 20, row.y + 13, '13px system-ui, sans-serif', PALETTE.ink);
    text(ctx, `${count * sellPrice(crop, state.calendar.day)}🪙`, row.x + row.w - 8, row.y + 13, '13px system-ui, sans-serif', PALETTE.inkSoft, 'right');
  });
  if (!any) {
    text(ctx, 'Nothing picked yet — ripe crops glow gold.', rect.x + 12, rect.y + 58, '13px system-ui, sans-serif', PALETTE.inkSoft);
  }
}

function drawToolPanel(ctx, state) {
  const rect = LAYOUT.tools;
  panel(ctx, rect, '🧰 Tools  (H hand · W can · T trowel)');
  const tools = [
    { id: 'hand', label: '✋ Hand', sub: 'plant · pick' },
    { id: 'can', label: '🚿 Can', sub: `water ${state.can}💧` },
    { id: 'trowel', label: '⛏ Trowel', sub: 'clear plot' },
  ];
  tools.forEach((tool, i) => {
    const b = toolButtonRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#4da33a' : '#ffffff';
    ctx.strokeStyle = selected ? '#2e6b22' : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 1;
    roundRect(ctx, b.x, b.y, b.w, b.h, 8);
    ctx.fill();
    ctx.stroke();
    text(ctx, tool.label, b.x + b.w / 2, b.y + 17, 'bold 14px system-ui, sans-serif', selected ? '#ffffff' : PALETTE.ink, 'center');
    text(ctx, tool.sub, b.x + b.w / 2, b.y + 33, '11px system-ui, sans-serif', selected ? '#e8f4e0' : PALETTE.inkSoft, 'center');
  });
  text(ctx, 'Watering can: click a plot to water it. Refill at the well (R).', rect.x + 12, rect.y + rect.h - 8, '11px system-ui, sans-serif', PALETTE.inkSoft);
}

function drawWateringCanCursor(ctx, state, hover, time) {
  if (state.tool !== 'can' || hover.x < 0) return;
  const x = hover.x;
  const y = hover.y;
  const bob = Math.sin(time / 300) * 2;
  ctx.save();
  ctx.translate(x + 18, y - 34 + bob);
  ctx.rotate(0.15);
  // Can body.
  ctx.fillStyle = '#5b8fb8';
  roundRect(ctx, -22, -14, 44, 28, 8);
  ctx.fill();
  ctx.strokeStyle = '#3f6d8f';
  ctx.lineWidth = 2;
  roundRect(ctx, -22, -14, 44, 28, 8);
  ctx.stroke();
  // Spout and rose.
  ctx.strokeStyle = '#3f6d8f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(20, -6);
  ctx.lineTo(38, -14);
  ctx.stroke();
  ctx.fillStyle = '#7fb8d8';
  ctx.beginPath();
  ctx.arc(40, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#3f6d8f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-22, 0, 9, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  // Water level inside the can.
  const level = state.can / 10;
  ctx.fillStyle = '#3fa7e8';
  roundRect(ctx, -18, 10 - 20 * level, 36, 20 * level, 4);
  ctx.fill();
  ctx.restore();
  // Hand: a small glove circle gripping the handle.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x - 6, y - 30 + bob, 8, 0, Math.PI * 2);
  ctx.fill();
}

function drawTooltip(ctx, state, hover) {
  if (!hover.plot) return;
  const lines = describePlot(hover.plot, state.calendar.day).split('. ');
  const w = 300;
  const h = 22 + lines.length * 16;
  let x = hover.x + 20;
  let y = hover.y + 20;
  if (x + w > VIEW.width) x = hover.x - w - 20;
  if (y + h > VIEW.height) y = hover.y - h - 20;
  ctx.fillStyle = 'rgba(30,25,15,0.92)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  lines.forEach((line, i) => {
    text(ctx, line, x + 12, y + 22 + i * 16, '13px system-ui, sans-serif', '#fff8e7');
  });
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(63,167,232,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,210,62,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(120,200,90,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHintBar(ctx, state) {
  const note = LAYOUT.compostNote;
  ctx.fillStyle = 'rgba(255,248,231,0.9)';
  roundRect(ctx, note.x, note.y, note.w, note.h, 10);
  ctx.fill();
  const tip = state.tool === 'can'
    ? 'Watering can in hand — click a plot to water it. Water soaks in and lasts into tomorrow.'
    : state.tool === 'trowel'
      ? 'Trowel in hand — click a plot to clear it (wilted crops must go).'
      : 'Hand tool — click a plot to plant the picked seed, or pick a ripe crop.';
  text(ctx, `💡 ${tip}`, note.x + 14, note.y + 26, '13px system-ui, sans-serif', PALETTE.ink);
  text(ctx, 'Keys: 1–5 pick a seed · H/W/T tools · R refill · Space end day · ? help', note.x + 14, note.y + 46, '12px system-ui, sans-serif', PALETTE.inkSoft);
}

function drawModal(ctx, state) {
  if (!state.modal) return;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 560;
  const h = state.modal.kind === 'season' ? 420 : 380;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.stroke();
  const m = state.modal;
  text(ctx, m.title, x + w / 2, y + 48, 'bold 26px system-ui, sans-serif', PALETTE.ink, 'center');
  let lineY = y + 92;
  for (const line of m.lines) {
    text(ctx, line, x + w / 2, lineY, '16px system-ui, sans-serif', PALETTE.ink, 'center');
    lineY += 28;
  }
  if (m.kind === 'season') {
    text(ctx, m.rating, x + w / 2, lineY + 10, 'bold 20px system-ui, sans-serif', '#e8a91c', 'center');
    lineY += 40;
  }
  ctx.fillStyle = '#4da33a';
  roundRect(ctx, x + w / 2 - 110, y + h - 64, 220, 44, 10);
  ctx.fill();
  text(ctx, m.button, x + w / 2, y + h - 34, 'bold 17px system-ui, sans-serif', '#ffffff', 'center');
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 460;
  const x = (VIEW.width - w) / 2;
  const y = (VIEW.height - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  text(ctx, 'How to play Sunpetal Hollow', x + w / 2, y + 46, 'bold 24px system-ui, sans-serif', PALETTE.ink, 'center');
  const lines = [
    'Grow a garden through a 10-day season and earn as many coins as you can.',
    '',
    '• Pick a seed (click a row, or keys 1–5), then click an empty plot to plant it.',
    '• Water with the can (W). Watered soil grows overnight — and water',
    '  carries: a soaked plot stays damp tomorrow. Rain waters everything.',
    '• Dry crops stall; two dry nights in a row and they wilt. Dew Turnips',
    '  are hardy and grow even when dry.',
    '• Ripe crops glow gold. Click them with the hand tool (H) to pick them,',
    '  then sell from the harvest basket. The market pays +50% for the crop',
    '  the calendar names each day — time slow crops to ripen on their day.',
    '• Fast Sunpetals fund slow Starleeks. End the day (Space) when done.',
    '• Refill the can at the well (R). Clear wilted plants with the trowel (T).',
    '',
    'Click anywhere or press Esc to close.',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, x + 36, y + 88 + i * 26, '15px system-ui, sans-serif', PALETTE.ink);
  });
}

export function drawGame(ctx, state, hover, time) {
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyBottom);
  sky.addColorStop(0.56, PALETTE.grass);
  sky.addColorStop(1, PALETTE.grassDark);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Garden lawn.
  ctx.fillStyle = PALETTE.grass;
  roundRect(ctx, LAYOUT.garden.x - 8, LAYOUT.garden.y - 8, LAYOUT.garden.w + 16, LAYOUT.garden.h + 16, 14);
  ctx.fill();

  drawBeds(ctx, state, time);
  drawWell(ctx, state);
  drawHintBar(ctx, state);
  drawTopBar(ctx, state);
  drawCalendarPanel(ctx, state);
  drawMarketPanel(ctx, state);
  drawSeedPanel(ctx, state);
  drawHarvestPanel(ctx, state);
  drawToolPanel(ctx, state);
  drawParticles(ctx, state.particles);
  drawWateringCanCursor(ctx, state, hover, time);
  drawTooltip(ctx, state, hover);

  // Toast message.
  if (state.toast && time < state.toast.until) {
    ctx.fillStyle = 'rgba(30,25,15,0.9)';
    const tw = ctx.measureText(state.toast.text).width + 28;
    roundRect(ctx, (VIEW.width - tw) / 2, 76, tw, 30, 8);
    ctx.fill();
    text(ctx, state.toast.text, VIEW.width / 2, 96, '14px system-ui, sans-serif', '#fff8e7', 'center');
  }

  if (state.showHelp) drawHelp(ctx);
  drawModal(ctx, state);
}
