// Marigold Hollow — main loop.
// Owns the farmer, the UI state and the frame loop. The world rules live
// in world.js, the drawing in render.js, the rig in rig.js. A shot query
// (?shot=cover|field|market|season|rig) stages a deterministic scene
// instead of a fresh game, for the screenshots.

import { CANVAS_HEIGHT, CANVAS_WIDTH, CROP_ORDER, FIELD_X, FIELD_Y, GAP, GRID_COLS, GRID_ROWS, MOTION, PLOT, TOOL_ORDER } from './config.js';
import { attachInput, createInput, moveVector, on } from './input.js';
import { drawScene, plotAtPixel } from './render.js';
import { sfx, ensureAudio, isMuted, toggleMute } from './audio.js';
import { buySeed, buyUpgrade, countPlots, createWorld, makeJam, sleep, useTool } from './world.js';
import { spawnParticles, stepParticles } from './motion.js';
import { stageShot } from './shots.js';
import { drawFarmer } from './rig.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const staged = shotName ? stageShot(shotName) : null;

const world = staged ? staged.world : createWorld(7);
const farmer = staged
  ? staged.farmer
  : { x: FIELD_X + 2 * (PLOT + GAP) + PLOT / 2, y: FIELD_Y + 2 * (PLOT + GAP) + PLOT / 2, facing: 1, walkPhase: 0, moving: false, swing: null, harvestFlash: 0 };
const ui = staged
  ? staged.ui
  : { selectedTool: 'hoe', selectedCrop: 'sunpetal', hoverPlot: null, modal: null };

const input = createInput();
attachInput(input, canvas);
const particles = [];
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const state = { world, farmer, ui, particles, nowMs: 0, reducedMotion, hitZones: [] };
let lastNow = performance.now();
let shotReady = false;

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

/** The plot the farmer stands nearest to (for Space / keyboard use). */
function farmerPlot() {
  const col = Math.round((farmer.x - FIELD_X - PLOT / 2) / (PLOT + GAP));
  const row = Math.round((farmer.y - FIELD_Y - PLOT / 2) / (PLOT + GAP));
  return {
    col: Math.max(0, Math.min(GRID_COLS - 1, col)),
    row: Math.max(0, Math.min(GRID_ROWS - 1, row)),
  };
}

function playToolSound(tool) {
  if (tool === 'hoe') sfx.till();
  else if (tool === 'seed' || tool === 'fert') sfx.plant();
  else if (tool === 'can') sfx.water();
  else if (tool === 'sickle') sfx.harvest();
}

/** Apply the selected tool at (col, row): swing + particles + sound. */
function applyTool(col, row, nowMs) {
  const tool = ui.selectedTool;
  const before = countPlots(world);
  const changed = useTool(world, tool, col, row, ui.selectedCrop);
  if (!changed) {
    sfx.error();
    announce(world.message);
    return;
  }
  farmer.swing = { startMs: nowMs, tool };
  const r = { x: FIELD_X + col * (PLOT + GAP), y: FIELD_Y + row * (PLOT + GAP) };
  if (!reducedMotion) {
    const kind = tool === 'can' ? 'water' : tool === 'hoe' ? 'soil' : 'spark';
    spawnParticles(particles, r.x + PLOT / 2, r.y + PLOT / 2, kind, (col + 1) * 1000 + (row + 1) * 77 + nowMs);
  }
  playToolSound(tool);
  const after = countPlots(world);
  if (tool === 'sickle' && after.ripe < before.ripe) {
    farmer.harvestFlash = 1;
    sfx.coin();
  }
  announce(world.message);
}

function doSleep(nowMs) {
  if (ui.modal) return;
  ensureAudio();
  sfx.sleep();
  const sum = sleep(world);
  ui.modal = 'sleep';
  if (sum.festival) sfx.festival();
  announce(
    `Slept. Sold ${sum.sold} harvest for ${sum.soldCoins}c, ${sum.eggs} eggs for ${sum.eggCoins}c` +
      (sum.milk > 0 ? `, ${sum.milk} milk for ${sum.milkCoins}c` : '') +
      (sum.animalCoins > 0 ? `, other animals +${sum.animalCoins}c` : '') +
      (sum.soldJam > 0 ? `, jam +${sum.jamCoins}c` : '') +
      (sum.orderBonus > 0 ? `, orders +${sum.orderBonus}c` : '') +
      '.',
  );
}

function closeModal() {
  ui.modal = null;
}

function hitZoneAt(x, y) {
  for (let i = state.hitZones.length - 1; i >= 0; i -= 1) {
    const z = state.hitZones[i];
    if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) return z;
  }
  return null;
}

on(input, 'click', (x, y) => {
  ensureAudio();
  if (ui.modal) {
    closeModal();
    return;
  }
  const zone = hitZoneAt(x, y);
  if (zone) {
    if (zone.kind === 'selectTool') {
      ui.selectedTool = zone.id;
      announce(`${zone.id} selected.`);
    } else if (zone.kind === 'selectCrop') {
      ui.selectedCrop = zone.id;
      ui.selectedTool = 'seed';
    } else if (zone.kind === 'buySeed') {
      if (buySeed(world, zone.id)) sfx.coin();
      else sfx.error();
      ui.selectedCrop = zone.id;
    } else if (zone.kind === 'buyUpgrade') {
      if (buyUpgrade(world, zone.id)) sfx.coin();
      else sfx.error();
    } else if (zone.kind === 'makeJam') {
      if (makeJam(world)) sfx.coin();
      else sfx.error();
    } else if (zone.kind === 'sleep') {
      doSleep(performance.now());
    }
    announce(world.message);
    return;
  }
  const plot = plotAtPixel(x, y);
  if (plot) {
    // Walk the farmer to the plot, then use the tool there.
    farmer.targetPlot = plot;
    farmer.targetX = FIELD_X + plot.col * (PLOT + GAP) + PLOT / 2;
    farmer.targetY = FIELD_Y + plot.row * (PLOT + GAP) + PLOT / 2;
    farmer.pendingTool = true;
  }
});

on(input, 'hover', (x, y) => {
  ui.hoverPlot = plotAtPixel(x, y);
});

on(input, 'selectTool', (tool) => {
  ui.selectedTool = tool;
  announce(`${tool} selected.`);
});
on(input, 'cycleTool', () => {
  const next = TOOL_ORDER[(TOOL_ORDER.indexOf(ui.selectedTool) + 1) % TOOL_ORDER.length];
  ui.selectedTool = next;
});
on(input, 'useToolAtFarmer', () => {
  ensureAudio();
  if (ui.modal) {
    closeModal();
    return;
  }
  const p = farmerPlot();
  applyTool(p.col, p.row, performance.now());
});
on(input, 'sleep', () => doSleep(performance.now()));
on(input, 'confirm', () => {
  if (ui.modal) closeModal();
});
on(input, 'closeModal', () => closeModal());
on(input, 'buySeed', () => {
  if (buySeed(world, ui.selectedCrop)) sfx.coin();
  else sfx.error();
  announce(world.message);
});
on(input, 'mute', () => {
  const muted = toggleMute();
  announce(muted ? 'Sound off.' : 'Sound on.');
});

/** Move the farmer toward a click target; arrive, then use the tool. */
function stepFarmer(dtMs) {
  const speed = 260; // px per second
  if (farmer.targetX === undefined) {
    const v = moveVector(input);
    farmer.moving = v.x !== 0 || v.y !== 0;
    if (farmer.moving) {
      farmer.x += v.x * speed * (dtMs / 1000);
      farmer.y += v.y * speed * (dtMs / 1000);
      if (v.x !== 0) farmer.facing = v.x > 0 ? 1 : -1;
      farmer.walkPhase += (speed * (dtMs / 1000) / 26) * Math.PI;
    }
    farmer.x = Math.max(FIELD_X, Math.min(FIELD_X + GRID_COLS * (PLOT + GAP), farmer.x));
    farmer.y = Math.max(FIELD_Y, Math.min(FIELD_Y + GRID_ROWS * (PLOT + GAP), farmer.y));
    return;
  }
  const dx = farmer.targetX - farmer.x;
  const dy = farmer.targetY - farmer.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) {
    farmer.x = farmer.targetX;
    farmer.y = farmer.targetY;
    farmer.moving = false;
    if (farmer.pendingTool && farmer.targetPlot) {
      farmer.pendingTool = false;
      applyTool(farmer.targetPlot.col, farmer.targetPlot.row, performance.now());
    }
    farmer.targetX = undefined;
    farmer.targetY = undefined;
    farmer.targetPlot = undefined;
    return;
  }
  farmer.moving = true;
  farmer.facing = dx !== 0 ? (dx > 0 ? 1 : -1) : farmer.facing;
  const step = (speed * dtMs) / 1000;
  farmer.x += (dx / dist) * step;
  farmer.y += (dy / dist) * step;
  farmer.walkPhase += (step / 26) * Math.PI;
}

function frame(nowMs) {
  const dtMs = Math.min(50, nowMs - lastNow);
  lastNow = nowMs;
  state.nowMs = nowMs;
  if (farmer.harvestFlash > 0) farmer.harvestFlash = Math.max(0, farmer.harvestFlash - dtMs / MOTION.popMs);
  if (!staged) stepFarmer(dtMs);
  stepParticles(particles, reducedMotion ? 0 : dtMs);
  if (staged && staged.rigQa) {
    // QA only: a clean frame, no game scene behind it.
    drawRigQaFrame(ctx, nowMs);
  } else {
    drawScene(ctx, state);
  }
  if (staged && !shotReady) {
    shotReady = true;
    window.__shot = staged.shot;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

/** QA only: five farmers in a row on a plain panel, one per pose. */
function drawRigQaFrame(ctx, nowMs) {
  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#FFF6DB';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('RIG QA — idle / walk / till / water / harvest', 60, 60);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillText('Check: shoulder seams, planted feet, tool grip, hat seam, loop boundary (phase 0 = 2π).', 60, 90);
  const poses = [
    { label: 'idle', x: 150, tool: 'hoe', swing: null, moving: false, walkPhase: 0 },
    { label: 'walk', x: 380, tool: 'hoe', swing: null, moving: true, walkPhase: 1.2 },
    { label: 'till', x: 610, tool: 'hoe', swing: { startMs: nowMs - 120, tool: 'hoe' }, moving: false, walkPhase: 0 },
    { label: 'water', x: 840, tool: 'can', swing: { startMs: nowMs - 140, tool: 'can' }, moving: false, walkPhase: 0 },
    { label: 'harvest', x: 1070, tool: 'sickle', swing: { startMs: nowMs - 100, tool: 'sickle' }, moving: false, walkPhase: 0 },
  ];
  for (const p of poses) {
    ctx.fillStyle = '#79b657';
    ctx.beginPath();
    ctx.ellipse(p.x, 460, 90, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFarmer(ctx, { x: p.x, y: 460, facing: 1, walkPhase: p.walkPhase, moving: p.moving, tool: p.tool, swing: p.swing, nowMs, harvestFlash: 0 });
    ctx.fillStyle = '#FFF6DB';
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(p.label, p.x - 22, 510);
  }
}

announce('Marigold Hollow loaded. Till a plot with the hoe, plant seeds, water them, and sleep to grow.');
requestAnimationFrame(frame);
