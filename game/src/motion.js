// Marigold Hollow — motion: easing, tool swings, particles, ambient life.
// Timing lives in milliseconds (motion-design, Playful personality).
// Every animation is a pure function of (state, timeMs) — no unseeded
// randomness in the render path, so the same frame always draws the same.

import { MOTION } from './config.js';

/** easeOutCubic: fast start, gentle landing (swings, entrances). */
export function easeOutCubic(t) {
  const u = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - u, 3);
}

/** easeOutBack: overshoots the target by ~15% then settles (pops). */
export function easeOutBack(t, overshoot = 1.70158) {
  const u = Math.min(1, Math.max(0, t));
  const c = overshoot;
  return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2);
}

/** easeInOutSine: seamless looping ambient motion. */
export function easeInOutSine(t) {
  const u = Math.min(1, Math.max(0, t));
  return -(Math.cos(Math.PI * u) - 1) / 2;
}

/**
 * A tool swing: 80ms anticipation (arm draws back) then a 160ms strike.
 * Returns the arm angle in degrees: negative = wound back, positive =
 * struck through. At rest (no swing) the angle is 0.
 */
export function swingAngle(swing, nowMs) {
  if (!swing) return 0;
  const elapsed = nowMs - swing.startMs;
  if (elapsed >= MOTION.swingMs) return 0;
  if (elapsed < 80) {
    // Anticipation: draw the arm back, ease-out.
    return -28 * easeOutCubic(elapsed / 80);
  }
  // Strike + follow-through: sweep forward past neutral, settle back.
  const strike = (elapsed - 80) / (MOTION.swingMs - 80);
  if (strike < 0.6) return -28 + 78 * easeOutCubic(strike / 0.6);
  return 50 - 50 * easeOutCubic((strike - 0.6) / 0.4);
}

/** True while a swing is still playing. */
export function swingActive(swing, nowMs) {
  return !!swing && nowMs - swing.startMs < MOTION.swingMs;
}

/**
 * Harvest pop scale for a plot harvested at `harvestMs`: squash to 0.92
 * then pop to 1.15 with ease-out-back and settle at 1.0.
 */
export function harvestPopScale(harvestedAtMs, nowMs) {
  const elapsed = nowMs - harvestedAtMs;
  if (elapsed < 0 || elapsed >= MOTION.popMs) return 1;
  const t = elapsed / MOTION.popMs;
  if (t < 0.25) return 1 - 0.08 * easeOutCubic(t / 0.25);
  return 0.92 + 0.23 * easeOutBack((t - 0.25) / 0.75);
}

/**
 * Deterministic particles: spawned by an action with a fixed seed, so a
 * screenshot replays identically. Each particle: x, y, vx, vy, life,
 * size, colour, gravity. Positions are in canvas pixels.
 */
export function spawnParticles(list, x, y, kind, seed) {
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const count = kind === 'water' ? 14 : kind === 'soil' ? 10 : 8;
  const colours =
    kind === 'water'
      ? ['#7fb7ff', '#BFE3C6', '#5b9bd5']
      : kind === 'soil'
        ? ['#6B4423', '#8A5A2B', '#4a2f18']
        : ['#F2A007', '#FFD34D', '#fff3c4'];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (rand() - 0.5) * 1.9;
    const speed = 60 + rand() * 140;
    list.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: MOTION.particleMs * (0.7 + rand() * 0.6),
      size: 2 + rand() * 3.5,
      colour: colours[Math.floor(rand() * colours.length)],
      gravity: kind === 'water' ? 320 : 500,
    });
  }
}

/** Advance particles by dtMs; drops the dead ones. */
export function stepParticles(list, dtMs) {
  const dt = dtMs / 1000;
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const p = list[i];
    p.life += dtMs;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life >= p.maxLife) list.splice(i, 1);
  }
}

/** Draw live particles (alpha fades with life). */
export function drawParticles(ctx, list) {
  for (const p of list) {
    const fade = 1 - p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, fade);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/**
 * Ambient phase for grass sway / cloud drift / hen pecking: a slow sine
 * loop keyed to absolute time, so it never jumps between frames.
 */
export function ambientPhase(nowMs, periodMs = 2400) {
  return easeInOutSine(((nowMs % periodMs) / periodMs) * 2 % 1 > 1
    ? 2 - ((nowMs % periodMs) / periodMs) * 2
    : ((nowMs % periodMs) / periodMs) * 2);
}
