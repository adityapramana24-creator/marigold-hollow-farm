// Marigold Hollow — the farmer rig.
// A layered canvas puppet: every part is drawn from a numeric pivot, so a
// pose is just a set of angles. Poses: idle, walk, till, water, harvest.
// Deterministic: the same (pose, timeMs) always draws the same farmer.
// See RIG-MANIFEST.md for the hierarchy, pivots and limits.

import { PALETTE } from './config.js';
import { swingAngle } from './motion.js';

// Body proportions (pixels, root = ground point between the feet).
const LEG_LEN = 20;
const TORSO_H = 30;
const HEAD_R = 13;
const ARM_LEN = 22;
const STRIDE_PX = 26; // root travel per half walk cycle (matches foot plant)

/**
 * Draw the farmer.
 * pose = {
 *   x, y,            // ground point (feet) in canvas pixels
 *   facing,          // 1 = right, -1 = left
 *   walkPhase,       // radians; 0 and 2π are the same frame (loop-safe)
 *   moving,          // bool — walking vs standing
 *   tool,            // 'hoe' | 'seed' | 'can' | 'sickle' | null
 *   swing,           // swing record from motion.js, or null
 *   nowMs,           // absolute time for breathing
 *   harvestFlash,    // 0..1 — squash after a harvest pop
 * }
 */
export function drawFarmer(ctx, pose) {
  const { x, y, facing } = pose;
  const breathe = Math.sin((pose.nowMs / 1200) * Math.PI) * 1.5;
  const armSwing = pose.swing ? swingAngle(pose.swing, pose.nowMs) : 0;
  const leaning = pose.swing ? 10 : pose.moving ? 4 : 0;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);

  // Shadow: an ellipse that squashes slightly when the farmer bobs.
  const bob = pose.moving ? Math.abs(Math.sin(pose.walkPhase)) * 2 : 0;
  ctx.fillStyle = 'rgba(31,42,29,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -bob);

  // ---- Legs (pivots at the hips, y = -LEG_LEN) ----
  // Walk: legs swing opposite; a planted foot holds its ground x while
  // the root travels STRIDE_PX per half cycle, so feet never slide.
  const legSwing = pose.moving ? Math.sin(pose.walkPhase) * 26 : 0;
  const legSwingFar = pose.moving ? Math.sin(pose.walkPhase + Math.PI) * 26 : 0;
  const stance = pose.swing ? 7 : 5; // wider stance while swinging a tool
  drawLeg(ctx, -stance, legSwingFar, '#3d5a80', true);
  drawLeg(ctx, stance, legSwing, '#3d5a80', false);

  // ---- Torso (overalls; pivot at the hips, overlaps the leg tops by 6px) ----
  ctx.save();
  ctx.translate(0, -LEG_LEN - 4);
  ctx.rotate((leaning * Math.PI) / 180);
  const squash = pose.harvestFlash ? 1 - pose.harvestFlash * 0.06 : 1;
  ctx.scale(1, squash);
  // Shirt + overalls.
  ctx.fillStyle = '#e4572e';
  roundRect(ctx, -13, -TORSO_H + 4, 26, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#2f6db3';
  roundRect(ctx, -12, -TORSO_H + 16, 24, 16, 4);
  ctx.fill();
  // Overall straps + pocket.
  ctx.fillStyle = '#2f6db3';
  ctx.fillRect(-9, -TORSO_H + 4, 4, 12);
  ctx.fillRect(5, -TORSO_H + 4, 4, 12);
  ctx.fillStyle = PALETTE.marigold;
  ctx.fillRect(-4, -TORSO_H + 22, 8, 6);
  // Breathing: chest rises a touch on the inhale.
  ctx.translate(0, -breathe * 0.4);

  // ---- Far arm (behind the torso, slight counter-swing) ----
  drawArm(ctx, -13, -TORSO_H + 10, -armSwing * 0.25 - (pose.moving ? legSwingFar * 0.4 : 0), '#e4572e', null);

  // ---- Head (pivot at the neck; hat brim overlaps the head by 4px) ----
  ctx.save();
  ctx.translate(0, -TORSO_H - 2);
  ctx.rotate((Math.sin(pose.nowMs / 1800) * 2 * Math.PI) / 180);
  // Face.
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(0, -HEAD_R + 4, HEAD_R, 0, Math.PI * 2);
  ctx.fill();
  // Eyes + smile.
  ctx.fillStyle = PALETTE.ink;
  ctx.beginPath();
  ctx.arc(-4.5, -HEAD_R + 2, 1.6, 0, Math.PI * 2);
  ctx.arc(4.5, -HEAD_R + 2, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -HEAD_R + 6, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Straw hat: brim + dome + a marigold pinned on the side.
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(0, -HEAD_R - 2, 19, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -HEAD_R - 4, 10, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#8A5A2B';
  ctx.fillRect(-10, -HEAD_R - 6, 20, 3);
  drawMarigold(ctx, 12, -HEAD_R - 6, 3.5);
  ctx.restore();

  // ---- Near arm + tool (in front; the tool hangs from the hand) ----
  const armAngle = armSwing + (pose.moving ? -legSwing * 0.5 : 0);
  drawArm(ctx, 13, -TORSO_H + 10, armAngle, '#e4572e', pose.tool);
  ctx.restore();
  ctx.restore();
}

/** One leg: thigh + boot, pivoting at the hip. Overlaps the torso by 6px. */
function drawLeg(ctx, hipX, swingDeg, colour, far) {
  ctx.save();
  ctx.translate(hipX, -LEG_LEN + 6);
  ctx.rotate((swingDeg * Math.PI) / 180);
  ctx.fillStyle = colour;
  ctx.globalAlpha = far ? 0.75 : 1;
  roundRect(ctx, -4, -2, 8, LEG_LEN, 3);
  ctx.fill();
  // Boot.
  ctx.fillStyle = '#5b3a1e';
  roundRect(ctx, -4.5, LEG_LEN - 7, 11, 7, 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

/**
 * One arm from the shoulder pivot; when a tool is given it is drawn
 * attached to the hand (the tool's handle starts at the hand point and
 * extends along the arm's angle + 35°).
 */
function drawArm(ctx, shoulderX, shoulderY, angleDeg, colour, tool) {
  ctx.save();
  ctx.translate(shoulderX, shoulderY);
  ctx.rotate((angleDeg * Math.PI) / 180);
  ctx.fillStyle = colour;
  roundRect(ctx, -3.5, -2, 7, ARM_LEN, 3);
  ctx.fill();
  // Hand.
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(0, ARM_LEN - 2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  if (tool) drawTool(ctx, 0, ARM_LEN - 2, tool);
  ctx.restore();
}

/** Tools, drawn hanging from the hand point, angled forward 35°. */
function drawTool(ctx, hx, hy, tool) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate((35 * Math.PI) / 180);
  if (tool === 'hoe') {
    ctx.strokeStyle = '#8A5A2B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();
    ctx.fillStyle = '#9aa5b1';
    ctx.beginPath();
    ctx.moveTo(-8, 26);
    ctx.lineTo(8, 26);
    ctx.lineTo(4, 33);
    ctx.lineTo(-4, 33);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 'can') {
    ctx.fillStyle = '#3f9e4d';
    roundRect(ctx, -8, 0, 16, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#2f7d3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(8, 6);
    ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.fillStyle = '#7fb7ff';
    ctx.beginPath();
    ctx.arc(22, -1, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'sickle') {
    ctx.strokeStyle = '#8A5A2B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();
    ctx.strokeStyle = '#c8ccd0';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(6, 16, 9, Math.PI * 0.9, Math.PI * 2.05);
    ctx.stroke();
  } else if (tool === 'seed') {
    // A little seed pouch.
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(7, 2);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.marigold;
    ctx.beginPath();
    ctx.arc(0, 8, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (tool === 'fert') {
    // A little fertilizer sack, tan with pale granules.
    ctx.fillStyle = '#a9804f';
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(7, 2);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8dcc0';
    ctx.beginPath();
    ctx.arc(-2, 7, 2, 0, Math.PI * 2);
    ctx.arc(3, 10, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** A tiny marigold: five petals around a darker centre. */
export function drawMarigold(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.marigold;
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.75, r * 0.45, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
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
