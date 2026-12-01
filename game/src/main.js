// main.js — Sunpetal Hollow: the game state, the day loop, and every action
// the tools perform. Wires input, rendering, sound and scenes together.

import { CAN_CAPACITY, CROP_ORDER, VIEW } from './config.js';
import {
  advanceNight, clearPlot, countPlanted, countRipe, createBeds,
  harvestPlot, plantPlot, plotRect, soakAllBeds, waterPlot,
} from './beds.js';
import { advanceDay, isLastDay, weatherForDay } from './calendar.js';
import { cropById, demandCropForDay, isRipe, sellPrice } from './crops.js';
import {
  addHarvest, buySeed as buySeedFrom, createInventory, sellAllHarvest,
  useSeed,
} from './inventory.js';
import { attachInput } from './input.js';
import { drawGame } from './render.js';
import { loadScene } from './scenes.js';
import { sfx, unlockAudio } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newState() {
  return {
    phase: 'play', // play | modal (a summary is showing)
    calendar: { day: 1, days: 10 },
    beds: createBeds(),
    inventory: createInventory(),
    tool: 'hand',
    selectedSeed: 'sunpetal',
    can: CAN_CAPACITY,
    demandCrop: demandCropForDay(1),
    particles: [],
    toast: null,
    modal: null,
    showHelp: false,
    plantedCount: 0,
    harvestedTotal: 0,
  };
}

const state = newState();

function showToast(text, ms = 2200) {
  state.toast = { text, until: performance.now() + ms };
}

function refreshCounts() {
  state.plantedCount = countPlanted(state.beds);
}

function spawnParticles(plot, kind, n) {
  const r = plotRect(plot);
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: r.x + 20 + Math.random() * (r.w - 40),
      y: r.y + 20 + Math.random() * (r.h - 50),
      vx: (Math.random() - 0.5) * 30,
      vy: -20 - Math.random() * 40,
      life: 700,
      maxLife: 700,
      kind,
    });
  }
}

const game = {
  state,
  onFirstGesture() {
    unlockAudio();
  },

  selectTool(tool) {
    state.tool = tool;
    showToast(tool === 'can' ? 'Watering can in hand — click a plot to water it.' : tool === 'trowel' ? 'Trowel in hand — click a plot to clear it.' : 'Hand tool — plant seeds or pick ripe crops.');
  },

  selectSeed(cropId) {
    state.selectedSeed = cropId;
    state.tool = 'hand';
    const crop = cropById(cropId);
    showToast(`${crop.name} picked — click an empty plot to plant it.`);
  },

  buySeed(cropId) {
    const crop = cropById(cropId);
    if (buySeedFrom(state.inventory, cropId)) {
      sfx.coin();
      showToast(`Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
    } else {
      sfx.error();
      showToast(`Not enough coins for a ${crop.name} seed (needs ${crop.seedCost}).`);
    }
  },

  refillCan() {
    if (state.can >= CAN_CAPACITY) {
      showToast('The can is already full.');
      return;
    }
    state.can = CAN_CAPACITY;
    sfx.refill();
    showToast('Can refilled at the well. 💧');
  },

  applyTool(plot) {
    if (state.tool === 'can') {
      if (state.can <= 0) {
        sfx.error();
        showToast('The can is empty — refill it at the well (R).');
        return;
      }
      if (plot.wilted) {
        sfx.error();
        showToast('That plant has wilted — clear it with the trowel first.');
        return;
      }
      if (waterPlot(plot)) {
        state.can -= 1;
        sfx.water();
        spawnParticles(plot, 'drop', 8);
      }
      return;
    }
    if (state.tool === 'trowel') {
      if (!plot.crop && !plot.wilted) {
        showToast('Nothing to clear here.');
        return;
      }
      clearPlot(plot);
      sfx.plant();
      refreshCounts();
      showToast('Plot cleared.');
      return;
    }
    // Hand tool: pick a ripe crop, or plant the picked seed.
    if (plot.crop && isRipe(plot)) {
      const crop = harvestPlot(plot);
      addHarvest(state.inventory, crop.id);
      state.harvestedTotal += 1;
      sfx.harvest();
      spawnParticles(plot, 'spark', 10);
      refreshCounts();
      showToast(`${crop.name} picked! Worth ${sellPrice(crop, state.calendar.day)} coins at the market.`);
      return;
    }
    if (plot.crop) {
      showToast('That crop is still growing — water it and wait for tonight.');
      return;
    }
    if (plot.wilted) {
      showToast('Wilted — clear it with the trowel (T).');
      return;
    }
    const crop = cropById(state.selectedSeed);
    if (!crop) return;
    if (!useSeed(state.inventory, crop.id)) {
      sfx.error();
      showToast(`No ${crop.name} seeds left — buy one from the seed pouch.`);
      return;
    }
    plantPlot(plot, crop);
    sfx.plant();
    spawnParticles(plot, 'leaf', 6);
    refreshCounts();
    showToast(`${crop.name} planted — water it so it grows tonight.`);
  },

  sellAll() {
    const value = sellAllHarvest(state.inventory, state.calendar.day);
    if (value <= 0) {
      showToast('The harvest basket is empty — pick something ripe first.');
      return;
    }
    sfx.coin();
    showToast(`Sold the whole harvest for ${value} coins!`);
  },

  endDay() {
    if (state.modal) return;
    const day = state.calendar.day;
    const tomorrow = Math.min(day + 1, state.calendar.days);
    const tomorrowWeather = weatherForDay(tomorrow);
    const night = advanceNight(state.beds, tomorrowWeather);
    if (tomorrowWeather === 'rain') soakAllBeds(state.beds);
    state.can = Math.min(CAN_CAPACITY, state.can + 2); // a night's rest tops the can up a little
    refreshCounts();
    sfx.day();
    if (isLastDay(state.calendar)) {
      const rating = state.inventory.earned >= 200 ? '🏆 Master Gardener!'
        : state.inventory.earned >= 120 ? '🌟 Fine Gardener!'
          : state.inventory.earned >= 60 ? '🌱 Growing Gardener'
            : '🌿 A Quiet Season';
      state.modal = {
        kind: 'season',
        title: '🌻 Season Complete!',
        lines: [
          'The Sunpetal Season is over. The garden rests.',
          '',
          `Coins earned from selling: ${state.inventory.earned}`,
          `Seeds bought: ${state.inventory.spent} coins · Final purse: ${state.inventory.coins} coins`,
          `Harvests picked: ${state.harvestedTotal} · Crops still growing: ${state.plantedCount}`,
        ],
        rating,
        button: 'Play Again',
      };
      state.phase = 'modal';
      return;
    }
    advanceDay(state.calendar);
    state.demandCrop = demandCropForDay(state.calendar.day);
    const weather = weatherForDay(state.calendar.day);
    const rainNote = weather === 'rain' ? ' Rain soaked every bed!' : '';
    const wiltNote = night.wilted > 0 ? ` ${night.wilted} crop${night.wilted === 1 ? '' : 's'} wilted from thirst.` : '';
    state.modal = {
      kind: 'day',
      title: `☀ Day ${state.calendar.day} begins`,
      lines: [
        `${night.grew} crop${night.grew === 1 ? '' : 's'} grew overnight.${rainNote}${wiltNote}`,
        '',
        `Today's weather: ${weather}. Market wants: ${cropById(state.demandCrop).name} (+50%).`,
        `Ripe and ready to pick: ${countRipe(state.beds)} crop${countRipe(state.beds) === 1 ? '' : 's'}.`,
        '',
        'Water, plant, pick — then end the day when you are done.',
      ],
      button: `Begin Day ${state.calendar.day}`,
    };
    state.phase = 'modal';
  },

  dismissModal(point) {
    if (state.showHelp) {
      state.showHelp = false;
      return;
    }
    if (!state.modal) return;
    // The Play Again button restarts the season; any other modal just closes.
    if (state.modal.kind === 'season') {
      const fresh = newState();
      Object.assign(state, fresh);
      state.phase = 'play';
      showToast('A new Sunpetal Season begins!');
      return;
    }
    state.modal = null;
    state.phase = 'play';
  },

  showHelp() {
    state.showHelp = true;
  },
};

const { hover } = attachInput(canvas, game);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// A screenshot scene (?scene=cover|sprout|harvest|finale) builds a real game
// state so the shot shows the game as a player would reach it.
const scene = new URLSearchParams(window.location.search).get('scene');
if (scene) loadScene(state, scene);
refreshCounts();

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  for (const p of state.particles) {
    p.x += (p.vx * dt) / 1000;
    p.y += (p.vy * dt) / 1000;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  drawGame(ctx, state, hover, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
