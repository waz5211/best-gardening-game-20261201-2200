// input.js — mouse and keyboard: picking a tool or a seed, clicking a plot
// or a panel button, and the keys that do the same without the mouse.

import { CROP_ORDER, LAYOUT } from './config.js';
import { plotAt } from './beds.js';

export const TOOLS = ['hand', 'can', 'trowel'];

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

// Row rects inside the sidebar panels, shared with render.js's drawing.
export function seedRowRect(i) {
  const panel = LAYOUT.seeds;
  return { x: panel.x + 8, y: panel.y + 30 + i * 27, w: panel.w - 16, h: 25 };
}

export function seedBuyRect(i) {
  const row = seedRowRect(i);
  return { x: row.x + row.w - 52, y: row.y + 1, w: 48, h: 23 };
}

export function harvestRowRect(i) {
  const panel = LAYOUT.harvest;
  return { x: panel.x + 8, y: panel.y + 30 + i * 17, w: panel.w - 16, h: 16 };
}

export function toolButtonRect(i) {
  const panel = LAYOUT.tools;
  return { x: panel.x + 8 + i * 112, y: panel.y + 30, w: 104, h: 40 };
}

export function sellAllRect() {
  const panel = LAYOUT.harvest;
  return { x: panel.x + panel.w - 92, y: panel.y + 6, w: 84, h: 20 };
}

/**
 * Wire the canvas up. `game` is the object main.js owns: it carries the
 * state and the action functions (plantAt, waterAt, harvestAt, clearAt,
 * endDay, refillCan, selectTool, selectSeed, buySeed, sellAll, dismissModal,
 * showHelp). Returns a function that reports the current hover plot.
 */
export function attachInput(canvas, game) {
  const hover = { x: -1, y: -1, plot: null };
  let lastMouse = { x: 0, y: 0 };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  function updateHover(point) {
    hover.x = point.x;
    hover.y = point.y;
    lastMouse = point;
    hover.plot = game.state.phase === 'play' ? plotAt(game.state.beds, point.x, point.y) : null;
  }

  canvas.addEventListener('mousemove', (event) => {
    updateHover(toLogical(event));
  });

  canvas.addEventListener('mouseleave', () => {
    hover.x = -1;
    hover.y = -1;
    hover.plot = null;
  });

  canvas.addEventListener('click', (event) => {
    const point = toLogical(event);
    updateHover(point);
    game.onFirstGesture();
    if (game.state.phase !== 'play') {
      game.dismissModal(point);
      return;
    }
    const { x, y } = point;
    // Top bar buttons.
    if (inside(LAYOUT.endDay, x, y)) { game.endDay(); return; }
    if (inside(LAYOUT.help, x, y)) { game.showHelp(); return; }
    // The well refills the watering can.
    if (inside(LAYOUT.well, x, y)) { game.refillCan(); return; }
    // Tool buttons.
    for (let i = 0; i < TOOLS.length; i++) {
      if (inside(toolButtonRect(i), x, y)) { game.selectTool(TOOLS[i]); return; }
    }
    // Seed rows: the Buy button buys, the rest of the row selects.
    for (let i = 0; i < CROP_ORDER.length; i++) {
      if (inside(seedBuyRect(i), x, y)) { game.buySeed(CROP_ORDER[i]); return; }
      if (inside(seedRowRect(i), x, y)) { game.selectSeed(CROP_ORDER[i]); return; }
    }
    // Harvest panel: sell everything.
    if (inside(sellAllRect(), x, y)) { game.sellAll(); return; }
    // The beds themselves.
    const plot = plotAt(game.state.beds, x, y);
    if (plot) game.applyTool(plot);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    game.onFirstGesture();
    if (game.state.phase !== 'play') {
      if (key === ' ' || key === 'enter') { event.preventDefault(); game.dismissModal(); }
      if (key === 'escape') game.dismissModal();
      return;
    }
    if (key >= '1' && key <= '5') {
      game.selectSeed(CROP_ORDER[Number(key) - 1]);
    } else if (key === 'h') game.selectTool('hand');
    else if (key === 'w') game.selectTool('can');
    else if (key === 't') game.selectTool('trowel');
    else if (key === 'r') game.refillCan();
    else if (key === ' ') { event.preventDefault(); game.endDay(); }
    else if (key === '?' || key === 'escape') game.showHelp();
  });

  return { hover, lastMouse: () => lastMouse };
}
