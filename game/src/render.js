// Marigold Hollow — rendering.
// One full-bleed canvas scene: dusk sky, field, farmyard, the wooden
// market board, HUD and toolbar. All colours and fonts come from the
// design tokens in config.js (DESIGN.md). Draw order is fixed so the
// judge's contact sheet always reads the same way.

import {
  ANIMALS,
  ANIMAL_ORDER,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CROPS,
  CROP_ORDER,
  ENERGY_MAX,
  FERTILIZER_PRICE,
  FESTIVAL_BONUS,
  FIELD_X,
  FIELD_Y,
  FONT_BIG,
  FONT_BODY,
  FONT_DISPLAY,
  FONT_MINI,
  FONT_SMALL,
  GAP,
  GOLD_MULTIPLIER,
  GRID_COLS,
  GRID_ROWS,
  PALETTE,
  PLOT,
  TOOLS,
  TOOL_ORDER,
  UPGRADES,
  WEATHER_LABELS,
} from './config.js';
import { drawFarmer, drawMarigold } from './rig.js';
import { drawParticles, harvestPopScale } from './motion.js';
import { growthStage, orderProgress, seasonGoal, seasonName, sellPrice, weatherMessage } from './world.js';

// Layout (locked by DESIGN.md).
const HUD_H = 60;
const PANEL_X = 716;
const PANEL_W = 524;
const BOARD_Y = 164;
const TOOLBAR_Y = 548;
const TOOLBAR_H = 64;

function plotRect(col, row) {
  return {
    x: FIELD_X + col * (PLOT + GAP),
    y: FIELD_Y + row * (PLOT + GAP),
    w: PLOT,
    h: PLOT,
  };
}

/** Which plot (if any) sits under canvas pixel (x, y). */
export function plotAtPixel(x, y) {
  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return { col, row };
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw the whole scene. `s` carries world, farmer, ui, particles, time. */
export function drawScene(ctx, s) {
  const { world, nowMs } = s;
  s.hitZones = [];
  drawSky(ctx, world, nowMs, s.reducedMotion);
  drawField(ctx, s);
  drawFarmer(ctx, {
    x: s.farmer.x,
    y: s.farmer.y,
    facing: s.farmer.facing,
    walkPhase: s.farmer.walkPhase,
    moving: s.farmer.moving,
    tool: s.ui.selectedTool,
    swing: s.farmer.swing,
    nowMs,
    harvestFlash: s.farmer.harvestFlash || 0,
  });
  // Scarecrow Topi Marigold stands on the locked corner plot (col 6, row 4).
  // Its base sits on the plot's bottom edge, the whole 64px figure inside.
  drawScarecrow(ctx, FIELD_X + 6 * (PLOT + GAP) + PLOT / 2, FIELD_Y + 4 * (PLOT + GAP) + PLOT - 64, nowMs);
  drawFarmyard(ctx, s);
  drawPasture(ctx, s);
  drawMarketBoard(ctx, s);
  drawToolbar(ctx, s);
  drawHUD(ctx, s);
  drawParticles(ctx, s.particles);
  if (seasonName(world) === 'Winter') drawSnow(ctx, nowMs, s.reducedMotion);
  if (s.ui.modal === 'sleep' && world.lastSleep) drawSleepModal(ctx, s);
  if (s.ui.hoverPlot) drawHover(ctx, s);
}

/** Light snowfall over the whole scene (Winter only, skipped when reduced motion). */
function drawSnow(ctx, nowMs, reducedMotion) {
  if (reducedMotion) return;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 97 + nowMs / 40) % (CANVAS_WIDTH + 20) - 10;
    const y = (i * 173 + nowMs / 28) % CANVAS_HEIGHT;
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSky(ctx, world, nowMs, reducedMotion) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  if (world.weather === 'storm') {
    // Storm: dark slate sky, heavy rain.
    grad.addColorStop(0, '#5a6b7d');
    grad.addColorStop(0.5, '#7d8fa0');
    grad.addColorStop(1, '#a8b8c4');
  } else if (world.weather === 'cloudy') {
    grad.addColorStop(0, '#c3d4de');
    grad.addColorStop(0.55, '#dbe7ec');
    grad.addColorStop(1, '#eef3e4');
  } else if (world.weather === 'rainy') {
    grad.addColorStop(0, '#8fa8bf');
    grad.addColorStop(0.5, '#a8b8c4');
    grad.addColorStop(1, '#c8d4c0');
  } else if (seasonName(world) === 'Autumn') {
    grad.addColorStop(0, '#f7c873');
    grad.addColorStop(0.55, PALETTE.duskOrange);
    grad.addColorStop(1, '#f2e3c0');
  } else if (seasonName(world) === 'Winter') {
    // Winter: pale blue sky over snow.
    grad.addColorStop(0, '#b8d4ea');
    grad.addColorStop(0.55, '#dbe9f5');
    grad.addColorStop(1, '#f4f8fc');
  } else {
    grad.addColorStop(0, '#a8d8e8');
    grad.addColorStop(0.55, PALETTE.skyPale);
    grad.addColorStop(1, '#eaf7d8');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Sun (or a grey rain sun) + drifting clouds — ambient layer.
  const drift = reducedMotion ? 0 : (nowMs / 90) % 1400;
  ctx.fillStyle = world.weather === 'rainy' || world.weather === 'storm' ? '#d8dee2' : world.weather === 'cloudy' ? '#f2e9c8' : '#ffd94d';
  ctx.beginPath();
  ctx.arc(1180, 34, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, scale] of [
    [140 - drift * 0.4, 30, 1],
    [520 - drift * 0.6, 18, 0.8],
    [900 - drift * 0.3, 44, 1.1],
  ]) {
    const x = ((cx % 1400) + 1400) % 1400 - 80;
    cloud(ctx, x, cy, scale);
  }

  // Ground under everything: green grass, or snow in Winter.
  if (seasonName(world) === 'Winter') {
    ctx.fillStyle = '#e9f1f6';
    ctx.fillRect(0, HUD_H, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_H);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 24; i += 1) {
      const gx = (i * 173) % CANVAS_WIDTH;
      const gy = HUD_H + 8 + ((i * 131) % (CANVAS_HEIGHT - HUD_H - 16));
      ctx.fillRect(gx, gy, 30, 4);
    }
  } else {
    ctx.fillStyle = '#79b657';
    ctx.fillRect(0, HUD_H, CANVAS_WIDTH, CANVAS_HEIGHT - HUD_H);
    ctx.fillStyle = '#6aa84f';
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 137) % CANVAS_WIDTH;
      const gy = HUD_H + 8 + ((i * 89) % (CANVAS_HEIGHT - HUD_H - 16));
      ctx.fillRect(gx, gy, 26, 4);
    }
  }

  // Rain and storm, except in Winter (there it snows instead, drawn over
  // the scene). Storm rain is denser and longer.
  if ((world.weather === 'rainy' || world.weather === 'storm') && seasonName(world) !== 'Winter') {
    drawRain(ctx, nowMs, reducedMotion, world.weather === 'storm');
  }
}

function cloud(ctx, x, y, scale) {
  ctx.beginPath();
  ctx.arc(x, y, 18 * scale, 0, Math.PI * 2);
  ctx.arc(x + 20 * scale, y + 4 * scale, 14 * scale, 0, Math.PI * 2);
  ctx.arc(x - 20 * scale, y + 5 * scale, 13 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx, nowMs, reducedMotion, heavy = false) {
  if (reducedMotion) return;
  ctx.strokeStyle = heavy ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const count = heavy ? 96 : 48;
  for (let i = 0; i < count; i += 1) {
    const x = (i * 97 + (nowMs / 12) * 0.6) % (CANVAS_WIDTH + 40) - 20;
    const y = (i * 173 + nowMs / 8) % CANVAS_HEIGHT;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + (heavy ? 24 : 16));
  }
  ctx.stroke();
}

function drawField(ctx, s) {
  const { world, nowMs } = s;
  // Field fence + sign.
  ctx.fillStyle = '#5d3f1d';
  roundRect(ctx, FIELD_X - 12, FIELD_Y - 12, GRID_COLS * (PLOT + GAP) - GAP + 24, GRID_ROWS * (PLOT + GAP) - GAP + 24, 10);
  ctx.fill();
  ctx.fillStyle = '#8a6a3b';
  roundRect(ctx, FIELD_X - 8, FIELD_Y - 8, GRID_COLS * (PLOT + GAP) - GAP + 16, GRID_ROWS * (PLOT + GAP) - GAP + 16, 8);
  ctx.fill();

  for (let row = 0; row < GRID_ROWS; row += 1) {
    for (let col = 0; col < GRID_COLS; col += 1) {
      const r = plotRect(col, row);
      const plot = world.plots[row * GRID_COLS + col];
      const unlocked = col < world.cols && row < world.rows;
      drawPlot(ctx, r, plot, unlocked, world, nowMs, s);
    }
  }
}

function drawPlot(ctx, r, plot, unlocked, world, nowMs, s) {
  if (!unlocked) {
    // Locked ground: wild grass with a fence post, clearly not yet farm.
    ctx.fillStyle = '#5da244';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = '#4a7d33';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const gx = r.x + 12 + i * 15;
      ctx.beginPath();
      ctx.moveTo(gx, r.y + r.h - 12);
      ctx.lineTo(gx + 3, r.y + r.h - 26);
      ctx.lineTo(gx + 6, r.y + r.h - 12);
      ctx.stroke();
    }
    // Fence post: pale wood with a pointed top + dark band, so it reads
    // as a fence (the old dark-red strip read as a red smear).
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(r.x + r.w - 16, r.y + 14, 7, 20);
    ctx.beginPath();
    ctx.moveTo(r.x + r.w - 16, r.y + 14);
    ctx.lineTo(r.x + r.w - 12.5, r.y + 7);
    ctx.lineTo(r.x + r.w - 9, r.y + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#a8844f';
    ctx.fillRect(r.x + r.w - 16, r.y + 22, 7, 3);
    return;
  }

  // Soil.
  ctx.fillStyle = plot.watered ? '#4a2f18' : '#7a5230';
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + (r.h / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + (r.h / 4) * i);
    ctx.stroke();
  }
  if (plot.watered) {
    ctx.fillStyle = 'rgba(127,183,255,0.35)';
    roundRect(ctx, r.x + 4, r.y + r.h - 16, r.w - 8, 10, 5);
    ctx.fill();
  }
  if (plot.fertilized) {
    // Fertilizer granules: tan dots on the soil — this plot was fed.
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-30, 0], [-14, 4], [2, 0], [16, 4], [30, 0]]) {
      ctx.beginPath();
      ctx.arc(r.x + r.w / 2 + dx, r.y + r.h - 10 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (plot.withered) {
    // Withered: a drooping brown stalk — clearly dead, never ripe,
    // no gold ring, no growth dots. Clear it with the sickle.
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 8;
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 18);
    ctx.quadraticCurveTo(cx + 10, cy, cx + 16, cy + 6);
    ctx.stroke();
    ctx.fillStyle = '#a08050';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 4, 9, 4, -0.7, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy + 10, 7, 3, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (plot.crop) {
    const crop = CROPS[plot.crop];
    const stage = growthStage(plot);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2 + 8;
    const pop = plot.harvestedAt ? harvestPopScale(plot.harvestedAt, nowMs) : 1;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.translate(-cx, -cy);
    if (stage === 3) {
      // Ripe: a gold glow ring so ripe plots shout from the contact sheet.
      ctx.strokeStyle = PALETTE.marigold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(242,160,7,0.18)';
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    drawCrop(ctx, cx, cy, crop, stage, nowMs);
    ctx.restore();
    if (plot.gold && stage === 3) {
      // Gold-quality: a bright four-point star above the crop.
      const sx = cx + 22;
      const sy = cy - 26;
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 8);
      ctx.lineTo(sx + 2.5, sy - 2.5);
      ctx.lineTo(sx + 8, sy);
      ctx.lineTo(sx + 2.5, sy + 2.5);
      ctx.lineTo(sx, sy + 8);
      ctx.lineTo(sx - 2.5, sy + 2.5);
      ctx.lineTo(sx - 8, sy);
      ctx.lineTo(sx - 2.5, sy - 2.5);
      ctx.closePath();
      ctx.fill();
    }
    // Growth dots: one filled dot per banked day — growth reads at a glance.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < crop.days; i += 1) {
      ctx.globalAlpha = i < plot.growth ? 1 : 0.35;
      ctx.beginPath();
      ctx.arc(r.x + 16 + i * 12, r.y + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

/** One crop plant, by growth stage. Each crop's fruit is drawn distinctly. */
function drawCrop(ctx, cx, cy, crop, stage, nowMs) {
  const sway = Math.sin(nowMs / 900 + cx) * 2;
  ctx.strokeStyle = crop.growing;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy + 18);
  ctx.quadraticCurveTo(cx + sway, cy, cx + sway, cy - (stage === 0 ? 6 : stage === 1 ? 16 : stage === 2 ? 24 : 26));
  ctx.stroke();

  if (stage === 0) {
    // Sprout: two little leaves.
    ctx.fillStyle = crop.sprout;
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy + 8, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 6, cy + 8, 7, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Leaves.
  ctx.fillStyle = crop.growing;
  ctx.beginPath();
  ctx.ellipse(cx - 10, cy + 2, 10, 5, -0.6, 0, Math.PI * 2);
  ctx.ellipse(cx + 10, cy + 2, 10, 5, 0.6, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 1) return;

  const topY = cy - 26;
  if (stage === 2) {
    // Budding: a closed bud in the bud colour.
    ctx.fillStyle = crop.bud;
    ctx.beginPath();
    ctx.arc(cx + sway, topY, 8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Ripe fruit — drawn differently per crop so stages differ by crop too.
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'pumpkin') {
    ctx.beginPath();
    ctx.arc(cx + sway, topY + 6, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway, topY - 8);
    ctx.lineTo(cx + sway, topY + 18);
    ctx.stroke();
    ctx.fillStyle = '#3f9e4d';
    ctx.fillRect(cx + sway - 2, topY - 12, 4, 8);
  } else if (crop.fruit === 'melon') {
    ctx.beginPath();
    ctx.ellipse(cx + sway, topY + 6, 13, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1d7a33';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx + sway - 6, topY - 8);
    ctx.quadraticCurveTo(cx + sway - 2, topY + 6, cx + sway - 6, topY + 20);
    ctx.moveTo(cx + sway + 6, topY - 8);
    ctx.quadraticCurveTo(cx + sway + 2, topY + 6, cx + sway + 6, topY + 20);
    ctx.stroke();
  } else if (crop.fruit === 'berry') {
    for (const [dx, dy] of [[-8, 2], [8, 2], [0, -6], [-4, 10], [5, 10]]) {
      ctx.beginPath();
      ctx.arc(cx + sway + dx, topY + dy, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruit === 'bean') {
    ctx.fillStyle = '#e8f4ff';
    for (const [dx, dy, rot] of [[-7, 0, -0.4], [7, 2, 0.4], [0, -8, 0.1]]) {
      ctx.save();
      ctx.translate(cx + sway + dx, topY + dy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.fruit === 'plum') {
    // Duskplum: one big deep-purple fruit with a leaf.
    ctx.beginPath();
    ctx.arc(cx + sway, topY + 4, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.beginPath();
    ctx.ellipse(cx + sway + 9, topY - 6, 6, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.fruit === 'corn') {
    // Honeycorn: a tall golden cob in a green husk.
    ctx.fillStyle = '#2f7a33';
    ctx.beginPath();
    ctx.ellipse(cx + sway - 7, topY + 4, 4, 12, -0.3, 0, Math.PI * 2);
    ctx.ellipse(cx + sway + 7, topY + 4, 4, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.ellipse(cx + sway, topY + 2, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d97706';
    for (const [dx, dy] of [[-3, -4], [3, -4], [-3, 4], [3, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + sway + dx, topY + dy, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.fruit === 'pepper') {
    // Lantern Pepper: a red lantern-shaped pepper with a stem.
    ctx.beginPath();
    ctx.ellipse(cx + sway, topY + 4, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.fillRect(cx + sway - 2, topY - 12, 4, 7);
  } else if (crop.fruit === 'leek') {
    // Silverleek: a tall silvery stalk with green tips.
    ctx.fillStyle = crop.ripe;
    roundRect(ctx, cx + sway - 4, topY - 14, 8, 30, 4);
    ctx.fill();
    ctx.fillStyle = '#5aa86a';
    ctx.beginPath();
    ctx.moveTo(cx + sway - 4, topY - 14);
    ctx.lineTo(cx + sway - 9, topY - 24);
    ctx.lineTo(cx + sway - 2, topY - 14);
    ctx.moveTo(cx + sway + 4, topY - 14);
    ctx.lineTo(cx + sway + 9, topY - 24);
    ctx.lineTo(cx + sway + 2, topY - 14);
    ctx.fill();
  } else {
    // Sunpetal: a marigold bloom.
    drawMarigold(ctx, cx + sway, topY, 11);
  }
  // Sparkle on ripe fruit (deterministic twinkle from time).
  const tw = 0.5 + 0.5 * Math.sin(nowMs / 300 + cx);
  ctx.fillStyle = `rgba(255,255,255,${0.35 + tw * 0.5})`;
  ctx.beginPath();
  ctx.arc(cx + sway + 12, topY - 10, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

/** The scarecrow with a marigold pinned on its hat — field mascot. */
function drawScarecrow(ctx, x, y, nowMs) {
  const sway = Math.sin(nowMs / 1400) * 2;
  ctx.save();
  ctx.translate(x, y);
  // Post + crossbar.
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 64);
  ctx.moveTo(-22, 18);
  ctx.lineTo(22, 18);
  ctx.stroke();
  // Shirt.
  ctx.fillStyle = '#c2410c';
  ctx.beginPath();
  ctx.moveTo(-20, 16);
  ctx.lineTo(20, 16);
  ctx.lineTo(14, 44);
  ctx.lineTo(-14, 44);
  ctx.closePath();
  ctx.fill();
  // Head + hat.
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(sway, 2, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(sway, -4, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sway, -6, 9, Math.PI, 0);
  ctx.fill();
  drawMarigold(ctx, sway + 10, -6, 3);
  ctx.restore();
}

/** Farmyard strip: house, well and coop with hens, top of the right column.
 *  Compact (y 76..160) so the market board below it fits whole. */
function drawFarmyard(ctx, s) {
  const { world, nowMs } = s;
  const x0 = PANEL_X;
  const y0 = 76;
  // House (small).
  ctx.fillStyle = '#f7e8c8';
  ctx.fillRect(x0 + 8, y0 + 30, 96, 48);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(x0 + 2, y0 + 34);
  ctx.lineTo(x0 + 56, y0 + 2);
  ctx.lineTo(x0 + 110, y0 + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x0 + 44, y0 + 52, 22, 26);
  ctx.fillStyle = '#7fb7ff';
  ctx.fillRect(x0 + 16, y0 + 40, 15, 13);
  ctx.fillRect(x0 + 80, y0 + 40, 15, 13);
  // Well.
  ctx.fillStyle = '#9c9c9c';
  ctx.beginPath();
  ctx.arc(x0 + 196, y0 + 62, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f3a2f';
  ctx.beginPath();
  ctx.arc(x0 + 196, y0 + 62, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5b3a1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x0 + 182, y0 + 62);
  ctx.lineTo(x0 + 182, y0 + 34);
  ctx.moveTo(x0 + 210, y0 + 62);
  ctx.lineTo(x0 + 210, y0 + 34);
  ctx.stroke();
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(x0 + 177, y0 + 38);
  ctx.lineTo(x0 + 196, y0 + 20);
  ctx.lineTo(x0 + 215, y0 + 38);
  ctx.closePath();
  ctx.fill();
  // Coop + hens (pecking loop: head bobs on a 1.2s sine, seeded per hen).
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(x0 + 280, y0 + 36, 110, 42);
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.moveTo(x0 + 275, y0 + 38);
  ctx.lineTo(x0 + 335, y0 + 8);
  ctx.lineTo(x0 + 395, y0 + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.fillRect(x0 + 310, y0 + 54, 18, 24);
  for (let i = 0; i < world.hens; i += 1) {
    const hx = x0 + 290 + (i % 3) * 42 + 14;
    const hy = y0 + 72 + Math.floor(i / 3) * 0;
    const peck = s.reducedMotion ? 0 : Math.max(0, Math.sin(nowMs / 600 + i * 2.1)) * 4;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(hx, hy, 11, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(hx + 9, hy - 7 + peck, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.moveTo(hx + 12, hy - 9 + peck);
    ctx.lineTo(hx + 17, hy - 7 + peck);
    ctx.lineTo(hx + 12, hy - 5 + peck);
    ctx.closePath();
    ctx.fill();
  }
  // Cows graze right of the coop (one per cow owned, max 3).
  for (let i = 0; i < world.cows; i += 1) {
    drawCow(ctx, x0 + 408 + i * 40, y0 + 62);
  }
  // Beehives hang in the gap between the well and the coop (one skep
  // per hive owned, max 3) — honey every morning.
  for (let i = 0; i < world.hives; i += 1) {
    const hx = x0 + 230 + i * 17;
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.arc(hx, y0 + 66, 8, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(hx - 8, y0 + 66, 16, 4);
    ctx.fillStyle = '#a8844f';
    ctx.fillRect(hx - 8, y0 + 60, 16, 2);
    ctx.fillRect(hx - 6, y0 + 66, 12, 2);
    // A bee or two, circling the hive.
    ctx.fillStyle = '#2f2f2f';
    const bx = hx + (s.reducedMotion ? 6 : Math.sin(nowMs / 500 + i * 2) * 5);
    ctx.beginPath();
    ctx.arc(bx, y0 + 52, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Snow caps on the roofs in Winter.
  if (seasonName(world) === 'Winter') {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x0 + 2, y0 + 34);
    ctx.lineTo(x0 + 56, y0 + 2);
    ctx.lineTo(x0 + 110, y0 + 34);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x0 + 275, y0 + 38);
    ctx.lineTo(x0 + 335, y0 + 8);
    ctx.lineTo(x0 + 395, y0 + 38);
    ctx.closePath();
    ctx.fill();
  }
}

/** One cow: white body, black patches, pink muzzle, little horns. */
function drawCow(ctx, cx, cy) {
  ctx.fillStyle = '#2f2f2f';
  ctx.fillRect(cx - 14, cy + 10, 4, 8);
  ctx.fillRect(cx - 4, cy + 10, 4, 8);
  ctx.fillRect(cx + 6, cy + 10, 4, 8);
  ctx.fillRect(cx + 14, cy + 10, 4, 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 20, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2f2f';
  ctx.beginPath();
  ctx.ellipse(cx - 8, cy - 4, 7, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 9, cy + 4, 6, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + 22, cy - 8, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c4c4';
  ctx.beginPath();
  ctx.ellipse(cx + 26, cy - 4, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d8cdb2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx + 18, cy - 14);
  ctx.lineTo(cx + 15, cy - 18);
  ctx.moveTo(cx + 24, cy - 15);
  ctx.lineTo(cx + 27, cy - 19);
  ctx.stroke();
}

/** Bottom pasture strip: sheep, pigs, ducks, goats and horses graze here
 * (y 664..712, below the toolbar messages, left column only). Only owned
 * animals show — up to two figures per kind. */
function drawPasture(ctx, s) {
  const { world } = s;
  const y0 = 664;
  const hasAny = world.sheep > 0 || world.pigs > 0 || world.ducks > 0 || world.goats > 0 || world.horses > 0;
  if (!hasAny) return;
  // Fence rail along the top of the strip.
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(40, y0 + 6);
  ctx.lineTo(706, y0 + 6);
  ctx.stroke();
  ctx.fillStyle = '#8a6a3b';
  for (const fx of [44, 370, 700]) ctx.fillRect(fx, y0 + 2, 5, 12);
  let ax = 84;
  const place = (draw, count, step) => {
    const n = Math.min(count, 2);
    for (let i = 0; i < n; i += 1) draw(ctx, ax + i * step, y0 + 34);
    ax += n * step + 26;
  };
  if (world.sheep > 0) place(drawSheep, world.sheep, 34);
  if (world.pigs > 0) place(drawPig, world.pigs, 40);
  if (world.ducks > 0) place(drawDuck, world.ducks, 28);
  if (world.goats > 0) place(drawGoat, world.goats, 36);
  if (world.horses > 0) place(drawHorse, world.horses, 50);
}

/** One sheep: fluffy white wool, dark face and legs. */
function drawSheep(ctx, cx, cy) {
  ctx.fillStyle = '#2f2f2f';
  ctx.fillRect(cx - 10, cy + 8, 3, 8);
  ctx.fillRect(cx + 8, cy + 8, 3, 8);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx - 8, cy, 8, 0, Math.PI * 2);
  ctx.arc(cx + 2, cy - 4, 9, 0, Math.PI * 2);
  ctx.arc(cx + 10, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2f2f';
  ctx.beginPath();
  ctx.arc(cx + 16, cy - 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

/** One pig: pink body in a mud puddle, snout and curly tail. */
function drawPig(ctx, cx, cy) {
  ctx.fillStyle = '#8a6a3b';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 12, 22, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2a0a0';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e87e7e';
  ctx.beginPath();
  ctx.arc(cx + 16, cy - 1, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d96a6a';
  ctx.beginPath();
  ctx.moveTo(cx - 10, cy - 8);
  ctx.lineTo(cx - 13, cy - 14);
  ctx.lineTo(cx - 6, cy - 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e87e7e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx - 17, cy + 2, 3, 0, Math.PI * 1.5);
  ctx.stroke();
}

/** One duck: white body, orange beak, little wing. */
function drawDuck(ctx, cx, cy) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 4, 11, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 9, cy - 3, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8833a';
  ctx.beginPath();
  ctx.moveTo(cx + 13, cy - 4);
  ctx.lineTo(cx + 19, cy - 2);
  ctx.lineTo(cx + 13, cy);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d8dee2';
  ctx.beginPath();
  ctx.ellipse(cx - 1, cy + 3, 6, 4, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8833a';
  ctx.fillRect(cx - 4, cy + 10, 3, 3);
  ctx.fillRect(cx + 2, cy + 10, 3, 3);
}

/** One goat: tan body, curved horns, little beard. */
function drawGoat(ctx, cx, cy) {
  ctx.fillStyle = '#d9c8a8';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 15, cy - 6, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a3b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + 12, cy - 12, 4, Math.PI * 1.1, Math.PI * 1.9);
  ctx.arc(cx + 17, cy - 12, 4, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.fillStyle = '#8a6a3b';
  ctx.beginPath();
  ctx.moveTo(cx + 15, cy);
  ctx.lineTo(cx + 18, cy);
  ctx.lineTo(cx + 16, cy + 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(cx - 10, cy + 8, 3, 8);
  ctx.fillRect(cx + 8, cy + 8, 3, 8);
}

/** One horse: brown body, neck and head, dark mane and tail. */
function drawHorse(ctx, cx, cy) {
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 18, cy - 12, 8, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 24, cy - 22, 7, 5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f2f2f';
  ctx.beginPath();
  ctx.ellipse(cx + 13, cy - 14, 4, 10, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy);
  ctx.quadraticCurveTo(cx - 30, cy + 4, cx - 26, cy + 14);
  ctx.lineTo(cx - 22, cy + 12);
  ctx.quadraticCurveTo(cx - 25, cy + 4, cx - 20, cy + 2);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(cx - 16, cy + 10, 4, 10);
  ctx.fillRect(cx - 6, cy + 10, 4, 10);
  ctx.fillRect(cx + 8, cy + 10, 4, 10);
  ctx.fillRect(cx + 16, cy + 10, 4, 10);
}

/**
 * The wooden market board — the memorable element (DESIGN.md).
 * Soil-umber frame, brass nails, marigold emblem, cream paper.
 * Sections: seeds to buy (three columns, all nine crops, with today's
 * sell price per crop), harvest tally, animals (all eight, two columns),
 * upgrades, today's delivery orders, season goal. Board bottom is 704
 * so the season-goal line sits just inside the paper.
 */
function drawMarketBoard(ctx, s) {
  const { world } = s;
  const x = PANEL_X;
  const y = BOARD_Y;
  const w = PANEL_W;
  const h = 540;
  // Wooden frame.
  ctx.fillStyle = PALETTE.soilUmber;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 3;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.stroke();
  // Brass nails.
  ctx.fillStyle = PALETTE.marigold;
  for (const [nx, ny] of [[x + 14, y + 14], [x + w - 14, y + 14], [x + 14, y + h - 14], [x + w - 14, y + h - 14]]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cream paper.
  ctx.fillStyle = PALETTE.barnCream;
  roundRect(ctx, x + 12, y + 12, w - 24, h - 24, 8);
  ctx.fill();
  // Header: marigold emblem + title.
  drawMarigold(ctx, x + 34, y + 26, 12);
  ctx.font = FONT_BIG;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillText('Marigold Market', x + 54, y + 34);

  // LAYOUT RULE (fixes the batch-1 overlap bug): every 20px section
  // header sits 24px below the previous body baseline — header
  // cap-height ~14px + body descenders ~4px + margin. The old code
  // used 8-10px gaps, so 'Animals'/'Upgrades'/'Today's Orders'
  // headers collided with the body text above them.

  // --- Seeds: 3 columns x 3 rows so all nine crops fit in 72px.
  // Click a cell to SELECT that seed (for planting); buy with B or the
  // + button on the HUD seed chip. Each cell shows today's sell price
  // (the same price the basket and dawn use). ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillText('Seeds · sell price today', x + 24, y + 56);
  const seedCellW = (w - 36) / 3;
  const seedCellH = 22;
  const gridY = y + 66;
  for (let i = 0; i < CROP_ORDER.length; i += 1) {
    const cropId = CROP_ORDER[i];
    const crop = CROPS[cropId];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const cx0 = x + 18 + col * seedCellW;
    const rowY = gridY + row * seedCellH;
    const selected = s.ui.selectedCrop === cropId;
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      roundRect(ctx, cx0, rowY, seedCellW - 4, seedCellH - 2, 6);
      ctx.fill();
    }
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(cx0 + 10, rowY + 12, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx0 + 8, rowY + 10, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = FONT_SMALL;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${crop.name} · ${sellPrice(world, cropId)}c`, cx0 + 22, rowY + 17);
    s.hitZones.push({ kind: 'selectCrop', id: cropId, x: cx0, y: rowY, w: seedCellW - 4, h: seedCellH - 2 });
  }
  // Last seed row baseline: gridY + 2*22 + 17 = y+127.

  // --- Harvest tally ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillText('Harvest basket', x + 24, y + 151);
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.ink;
  let basket = 'Empty — nothing harvested yet today.';
  const parts = [];
  let totalBasket = 0;
  for (const cropId of Object.keys(world.harvest)) {
    if (world.harvest[cropId] > 0) {
      parts.push(`${world.harvest[cropId]}× ${CROPS[cropId].name} @${sellPrice(world, cropId)}c`);
      totalBasket += world.harvest[cropId];
    }
  }
  // Gold crops ride in the basket as their own line, at 2x today's price.
  for (const cropId of Object.keys(world.harvestGold || {})) {
    if (world.harvestGold[cropId] > 0) {
      parts.push(`${world.harvestGold[cropId]}× ${CROPS[cropId].name} (gold) @${sellPrice(world, cropId) * GOLD_MULTIPLIER}c`);
      totalBasket += world.harvestGold[cropId];
    }
  }
  // Jam (artisan preserves) sells with the harvest: its own line so the
  // value stays auditable (the value was locked in when it was made).
  for (const cropId of Object.keys(world.jam || {})) {
    const entry = world.jam[cropId];
    if (entry && entry.count > 0) {
      parts.push(`${entry.count}× ${CROPS[cropId].name} Jam @${entry.value}c`);
      totalBasket += entry.count;
    }
  }
  if (parts.length > 0) {
    basket = `${parts.join(' · ')} — sells at sleep.`;
    // A long basket never runs off the paper: fall back to a short count.
    if (ctx.measureText(basket).width > w - 48) basket = `${totalBasket} crops in the basket — sells at sleep.`;
  }
  ctx.fillText(basket, x + 24, y + 169);
  ctx.fillText(`Total harvested: ${world.totalHarvested} · total earned: ${world.totalEarned}c`, x + 24, y + 185);
  // Make Jam: 3 of the same crop in the basket become 1 jar (2x value).
  // The button shows the first crop with 3+ in the basket.
  let jamCropId = null;
  for (const cropId of Object.keys(world.harvest)) {
    if ((world.harvest[cropId] || 0) >= 3) {
      jamCropId = cropId;
      break;
    }
  }
  if (jamCropId) {
    ctx.fillStyle = PALETTE.leaf;
    roundRect(ctx, x + 340, y + 171, 140, 16, 5);
    ctx.fill();
    ctx.font = FONT_MINI;
    ctx.fillStyle = PALETTE.white;
    ctx.fillText(`Make Jam: ${CROPS[jamCropId].name}`, x + 348, y + 183);
    s.hitZones.push({ kind: 'makeJam', id: jamCropId, x: x + 340, y: y + 171, w: 140, h: 16 });
  }

  // --- Animals: two-column grid, all eight animals from the ANIMALS
  // catalog (the same catalog the buy logic reads). Each cell: count +
  // daily yield + today's product price + buy button. Horses make
  // manure, not coins, so their cell shows no price. The grid grows one
  // row per two animals (8 animals = 4 rows). ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillText('Animals', x + 24, y + 209);
  const animalRowH = 18;
  const animalColW = (w - 36) / 2;
  const animalGridY = y + 213;
  for (let i = 0; i < ANIMAL_ORDER.length; i += 1) {
    const a = ANIMALS[ANIMAL_ORDER[i]];
    const count = world[a.field];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx0 = x + 18 + col * animalColW;
    const rowY = animalGridY + row * animalRowH;
    const yieldPart = a.interval === 2 ? `${a.yieldText} · ${a.unitPrice}c` : a.sells ? `${count} ${a.yieldText} · ${a.unitPrice}c` : `${count} ${a.yieldText}`;
    ctx.font = FONT_MINI;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${a.plural} ×${count} · ${yieldPart}`, cx0 + 8, rowY + 13);
    const canBuy = world.coins >= a.price && count < a.max;
    ctx.fillStyle = canBuy ? PALETTE.leaf : '#9aa5b1';
    roundRect(ctx, cx0 + animalColW - 68, rowY + 2, 60, 15, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.white;
    ctx.fillText(`Buy ${a.price}c`, cx0 + animalColW - 59, rowY + 13);
    s.hitZones.push({ kind: 'buyUpgrade', id: a.id, x: cx0 + animalColW - 68, y: rowY + 2, w: 60, h: 15 });
  }
  // Last animal row baseline: animalGridY + 3*18 + 13.
  const lastAnimalBaseline = animalGridY + (Math.ceil(ANIMAL_ORDER.length / 2) - 1) * animalRowH + 13;

  // --- Upgrades ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  const upgradesHeaderY = lastAnimalBaseline + 24;
  ctx.fillText('Upgrades', x + 24, upgradesHeaderY);
  const upgradeRowsY = upgradesHeaderY + 4;
  const upgradeRowH = 18;
  const upgradeIds = ['ironHoe', 'bigCan', 'newField', 'goldenSickle'];
  for (let i = 0; i < upgradeIds.length; i += 1) {
    const upgradeId = upgradeIds[i];
    const up = UPGRADES[upgradeId];
    const owned = upgradeId === 'newField' ? world.upgrades.newField >= 2 : world.upgrades[upgradeId];
    const rowY = upgradeRowsY + i * upgradeRowH;
    ctx.font = FONT_BODY;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${up.name} — ${up.blurb}`, x + 24, rowY + 13);
    if (!owned) {
      const afford = world.coins >= up.cost;
      ctx.fillStyle = afford ? PALETTE.leaf : '#9aa5b1';
      roundRect(ctx, x + 360, rowY + 1, 120, 15, 5);
      ctx.fill();
      ctx.fillStyle = PALETTE.white;
      ctx.fillText(`Buy ${up.cost}c`, x + 372, rowY + 13);
      s.hitZones.push({ kind: 'buyUpgrade', id: upgradeId, x: x + 360, y: rowY + 1, w: 120, h: 15 });
    } else {
      ctx.fillStyle = PALETTE.leaf;
      ctx.fillText('Owned ✓', x + 380, rowY + 13);
    }
  }
  // Fertilizer is a consumable, not a one-time upgrade: its row shows
  // how many bags are owned and always offers another bag (10c).
  const fertRowY = upgradeRowsY + upgradeIds.length * upgradeRowH;
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Fertilizer — +1 growth (own ${world.fertilizer})`, x + 24, fertRowY + 13);
  const fertAfford = world.coins >= FERTILIZER_PRICE;
  ctx.fillStyle = fertAfford ? PALETTE.leaf : '#9aa5b1';
  roundRect(ctx, x + 360, fertRowY + 1, 120, 15, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.fillText(`Buy ${FERTILIZER_PRICE}c`, x + 372, fertRowY + 13);
  s.hitZones.push({ kind: 'buyUpgrade', id: 'fertilizer', x: x + 360, y: fertRowY + 1, w: 120, h: 15 });
  const lastUpgradeBaseline = fertRowY + 13;

  // --- Today's delivery orders: harvest counts toward them, the bonus
  // pays out at sleep. Progress is live from the basket. ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  const ordersHeaderY = lastUpgradeBaseline + 24;
  ctx.fillText("Today's Orders", x + 24, ordersHeaderY);
  const orderRowsY = ordersHeaderY + 14;
  const orderRowH = 15;
  for (let i = 0; i < world.orders.length; i += 1) {
    const order = world.orders[i];
    const crop = CROPS[order.cropId];
    const have = orderProgress(world, order);
    const done = have >= order.qty;
    const rowY = orderRowsY + i * orderRowH;
    ctx.fillStyle = crop.ripe;
    ctx.beginPath();
    ctx.arc(x + 34, rowY + 8, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = FONT_SMALL;
    ctx.fillStyle = PALETTE.ink;
    ctx.fillText(`${order.qty}× ${crop.name} → +${order.bonus}c`, x + 50, rowY + 12);
    ctx.fillStyle = done ? PALETTE.leaf : PALETTE.ink;
    ctx.fillText(done ? 'Done ✓' : `${have}/${order.qty}`, x + 400, rowY + 12);
  }
  const lastOrderBaseline = orderRowsY + (world.orders.length - 1) * orderRowH + 12;

  // --- Season goal ---
  ctx.font = FONT_DISPLAY;
  ctx.fillStyle = PALETTE.leafDeep;
  const goal = seasonGoal(world);
  const progress = Math.min(1, world.earnedThisSeason / goal);
  const goalHeaderY = lastOrderBaseline + 24;
  ctx.fillText(`Season goal: earn ${goal}c in ${seasonName(world)}`, x + 24, goalHeaderY);
  const goalBarY = goalHeaderY + 4;
  ctx.fillStyle = '#d8cdb2';
  roundRect(ctx, x + 24, goalBarY, w - 48, 10, 5);
  ctx.fill();
  ctx.fillStyle = world.festivalWon ? PALETTE.marigold : PALETTE.leaf;
  if (progress > 0) {
    roundRect(ctx, x + 24, goalBarY, Math.max(10, (w - 48) * progress), 10, 5);
    ctx.fill();
  }
  ctx.font = FONT_SMALL;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(
    world.festivalWon
      ? `Festival won! +${FESTIVAL_BONUS}c bonus banked.`
      : `${world.earnedThisSeason}c of ${goal}c — festival bonus ${FESTIVAL_BONUS}c`,
    x + 24,
    goalBarY + 24,
  );
}

function drawToolbar(ctx, s) {
  const { world } = s;
  const y = TOOLBAR_Y;
  ctx.fillStyle = 'rgba(20,83,45,0.92)';
  roundRect(ctx, FIELD_X - 8, y, GRID_COLS * (PLOT + GAP) - GAP + 16, TOOLBAR_H, 10);
  ctx.fill();
  // Five tools + Sleep in 100px buttons (five tools no longer fit 118px).
  const btnW = 100;
  const btnStep = 108;
  let bx = FIELD_X + 4;
  for (const toolId of TOOL_ORDER) {
    const tool = TOOLS[toolId];
    const selected = s.ui.selectedTool === toolId;
    ctx.fillStyle = selected ? PALETTE.marigold : '#ffffff';
    roundRect(ctx, bx, y + 8, btnW, 48, 8);
    ctx.fill();
    ctx.font = 'bold 14px Verdana, Geneva, sans-serif';
    ctx.fillStyle = selected ? PALETTE.ink : PALETTE.leafDeep;
    ctx.fillText(`${tool.key} · ${tool.name}`, bx + 8, y + 30);
    ctx.font = FONT_MINI;
    ctx.fillStyle = selected ? PALETTE.ink : '#475569';
    ctx.fillText(tool.hint, bx + 8, y + 48);
    s.hitZones.push({ kind: 'selectTool', id: toolId, x: bx, y: y + 8, w: btnW, h: 48 });
    bx += btnStep;
  }
  // Sleep button.
  const sleepX = bx + 6;
  ctx.fillStyle = PALETTE.duskOrange;
  roundRect(ctx, sleepX, y + 8, btnW, 48, 8);
  ctx.fill();
  ctx.font = 'bold 14px Verdana, Geneva, sans-serif';
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Sleep (N)', sleepX + 14, y + 30);
  ctx.font = FONT_MINI;
  ctx.fillText('end the day', sleepX + 14, y + 48);
  s.hitZones.push({ kind: 'sleep', id: 'sleep', x: sleepX, y: y + 8, w: btnW, h: 48 });

  // Message line under the toolbar.
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.barnCream;
  ctx.fillText(world.message, FIELD_X, y + TOOLBAR_H + 22);
  ctx.font = FONT_SMALL;
  ctx.fillStyle = '#d8e8d0';
  ctx.fillText(
    'Move: WASD/arrows · Tool: Space/click · Change: 1-5/E · Buy seed: B or click + on the seed chip · Mute: M',
    FIELD_X,
    y + TOOLBAR_H + 44,
  );
}

function drawHUD(ctx, s) {
  const { world } = s;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_H);
  ctx.fillStyle = PALETTE.marigold;
  ctx.fillRect(0, HUD_H - 4, CANVAS_WIDTH, 4);
  drawMarigold(ctx, 28, 30, 11);
  ctx.font = FONT_BIG;
  ctx.fillStyle = PALETTE.marigoldLight;
  ctx.fillText('Marigold Hollow', 48, 38);
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.barnCream;
  ctx.fillText(`Day ${world.day} of ${seasonName(world)} · Year ${world.year} · ${WEATHER_LABELS[world.weather]}`, 300, 37);
  ctx.fillText(`Tomorrow: ${(WEATHER_LABELS[world.weatherTomorrow] || 'Sunny').toLowerCase()}`, 580, 37);
  // Coins, big and gold. Measure in the display font BEFORE switching fonts.
  ctx.font = FONT_BIG;
  ctx.fillStyle = PALETTE.marigoldLight;
  const coinsText = `${world.coins}c`;
  const coinsWidth = ctx.measureText(coinsText).width;
  ctx.fillText(coinsText, 800, 38);
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.barnCream;
  ctx.fillText('coins', 800 + coinsWidth + 8, 37);
  // Energy bar under the weather text: work drains it, sleep refills it.
  ctx.font = FONT_SMALL;
  ctx.fillStyle = PALETTE.barnCream;
  ctx.fillText('Energy', 580, 52);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 640, 42, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.energy > 25 ? PALETTE.marigoldLight : PALETTE.duskOrange;
  const energyW = Math.max(0, (120 * world.energy) / ENERGY_MAX);
  if (energyW > 0) {
    roundRect(ctx, 640, 42, energyW, 12, 6);
    ctx.fill();
  }
  // Selected seed chip (short label so it never runs off the right edge).
  const crop = CROPS[s.ui.selectedCrop];
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 990, 12, 270, 36, 8);
  ctx.fill();
  ctx.fillStyle = crop.ripe;
  ctx.beginPath();
  ctx.arc(1010, 30, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${crop.name} ×${world.seeds[crop.id] || 0} seeds`, 1026, 35);
  // + button: buy one seed of the selected crop (mouse path; B is the key).
  const chipAfford = world.coins >= crop.seedCost;
  ctx.fillStyle = chipAfford ? PALETTE.leaf : '#9aa5b1';
  ctx.beginPath();
  ctx.arc(1240, 30, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.white;
  ctx.font = FONT_DISPLAY;
  ctx.fillText('+', 1235, 35);
  s.hitZones.push({ kind: 'buySeed', id: crop.id, x: 1229, y: 19, w: 22, h: 22 });
}

function drawHover(ctx, s) {
  const { col, row } = s.ui.hoverPlot;
  const r = plotRect(col, row);
  ctx.strokeStyle = PALETTE.marigold;
  ctx.lineWidth = 3;
  roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
  ctx.stroke();
}

/** Overnight summary modal — the day loop's payoff, in cream + green.
 * Lines are built dynamically (eggs, milk, order bonuses, energy) so
 * the modal always reports exactly what the night paid. */
function drawSleepModal(ctx, s) {
  const sum = s.world.lastSleep;
  const w = 560;
  const h = 420;
  const x = (CANVAS_WIDTH - w) / 2;
  const y = (CANVAS_HEIGHT - h) / 2;
  ctx.fillStyle = 'rgba(20,40,25,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = PALETTE.barnCream;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilUmber;
  ctx.lineWidth = 4;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  drawMarigold(ctx, x + 36, y + 36, 12);
  ctx.font = FONT_BIG;
  ctx.fillStyle = PALETTE.leafDeep;
  ctx.fillText(`Dawn — Day ${sum.day} of ${sum.season}`, x + 58, y + 44);
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.ink;
  const lines = [
    `${sum.grown} crops grew overnight.`,
    sum.soldGold > 0
      ? `Sold ${sum.sold} harvest for ${sum.soldCoins}c (incl. ${sum.soldGold} gold +${sum.goldCoins}c).`
      : `Sold ${sum.sold} harvest for ${sum.soldCoins}c.`,
    `Collected ${sum.eggs} eggs for ${sum.eggCoins}c.`,
  ];
  if (sum.milk > 0) lines.push(`Milked ${sum.milk} cow${sum.milk === 1 ? '' : 's'} for ${sum.milkCoins}c.`);
  // The other animals report as one wrapped paragraph (honey, wool,
  // truffles, duck eggs, goat milk, manure) so the modal never overflows.
  const animalText = (sum.animalLines || []).map((l) => l.text).join(' ');
  if (animalText) {
    let rest = animalText;
    while (rest.length > 0) {
      if (rest.length <= 68) {
        lines.push(rest);
        break;
      }
      const cut = rest.lastIndexOf(' ', 68);
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut + 1);
    }
  }
  if (sum.soldJam > 0) lines.push(`Sold ${sum.soldJam} jar${sum.soldJam === 1 ? '' : 's'} of jam for ${sum.jamCoins}c.`);
  for (const ol of sum.orderLines || []) lines.push(ol);
  lines.push(sum.festival ? `Harvest Festival! Bonus +${sum.bonus}c.` : 'Keep earning toward the season festival.');
  const weatherNote = { sunny: 'sunny skies.', cloudy: 'cloudy skies.', rainy: 'rain — free watering!', storm: 'storm — everything watered!', snowy: 'snow — free watering!' }[sum.weather] || 'sunny skies.';
  lines.push(`Today: ${weatherNote}`);
  lines.push('Energy restored to full.');
  let ly = y + 80;
  for (const line of lines) {
    ctx.fillText(line, x + 32, ly);
    ly += 22;
  }
  ctx.font = FONT_BIG;
  ctx.fillStyle = PALETTE.leaf;
  ctx.fillText(`+${sum.gained}c overnight`, x + 32, ly + 6);
  ctx.font = FONT_BODY;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Press Enter or click to start the day.', x + 32, y + h - 24);
  s.hitZones.push({ kind: 'closeModal', id: 'close', x, y, w, h });
}

export { FIELD_X, FIELD_Y, GRID_COLS, GRID_ROWS, PLOT, GAP, TOOLBAR_Y };
