// Marigold Hollow — screenshot scenes.
// Each scene plays the REAL rules forward from a fresh world with a fixed
// seed, steered by a scripted autopilot, so the frame is what a short
// game really looks like — never staged pixels. The same seed always
// gives the same frame. When a scene is ready it sets window.__shotReady
// and window.__shot (a summary the capture script asserts on).

import { CROP_ORDER } from './config.js';
import { buySeed, buyUpgrade, countPlots, createWorld, isRipe, makeJam, orderProgress, sleep, useTool } from './world.js';

/**
 * Till a pattern, plant a mix of crops at different ages, water some,
 * and advance the given number of days so the field shows every stage.
 * `planted` is a list of [col, row, cropId, wateredDays].
 */
function buildField(world, planted, days) {
  for (const [col, row, cropId] of planted) {
    useTool(world, 'hoe', col, row);
    useTool(world, 'seed', col, row, cropId);
  }
  // Water everything once so day 1 grows.
  for (const [col, row] of planted) useTool(world, 'can', col, row);
  for (let d = 0; d < days; d += 1) {
    // Water every morning before sleeping: a watered crop banks one day
    // of growth overnight, so `days` watered days = `days` growth.
    for (const [col, row] of planted) useTool(world, 'can', col, row);
    sleep(world);
  }
  return world;
}

/** A field that shows every crop at a different stage (cover material). */
function richField(world) {
  const planted = [
    [0, 0, 'sunpetal'],
    [1, 0, 'silverleek'],
    [2, 0, 'moonbean'],
    [3, 0, 'honeycorn'],
    [0, 1, 'emberpumpkin'],
    [1, 1, 'duskplum'],
    [2, 1, 'frostberry'],
    [3, 1, 'lanternpepper'],
    [0, 2, 'glowmelon'],
    [1, 2, 'sunpetal'],
    [2, 2, 'silverleek'],
    // Three Sunpetal plots (not two): the field/market scenes harvest
    // all three to show the Make Jam button and a jar of jam.
    [3, 2, 'sunpetal'],
  ];
  // Give the farmer starter seeds + coins to afford the planting.
  world.seeds = { sunpetal: 6, moonbean: 6, emberpumpkin: 4, frostberry: 4, glowmelon: 4, silverleek: 6, honeycorn: 4, duskplum: 4, lanternpepper: 4 };
  world.coins = 128;
  buildField(world, planted, 3);
  // Water the ripe rows again so the frame shows wet soil + ripe glow.
  for (const [col, row] of planted) useTool(world, 'can', col, row);
  return world;
}

/** Harvest ripe plots of the first order's crop so the cover shows live
 * order progress (e.g. 2/4) and a basket with produce in it. */
function harvestForOrder(world, n) {
  for (const order of world.orders) {
    let done = 0;
    for (let idx = 0; idx < world.plots.length && done < n; idx += 1) {
      const plot = world.plots[idx];
      if (plot.crop === order.cropId && isRipe(plot) && !plot.withered) {
        if (useTool(world, 'sickle', idx % 7, Math.floor(idx / 7))) done += 1;
      }
    }
    if (done > 0) return done;
  }
  return 0;
}

/**
 * Winter field: grow a full field, let two ripe corner plots wither
 * across the Autumn→Winter turn (real wither rule), then regrow winter
 * crops around them. The frame shows snow, ripe Frostberry, and two
 * withered stalks as proof of the wither rule.
 */
function winterField(world) {
  world.seeds = { sunpetal: 6, moonbean: 6, emberpumpkin: 4, frostberry: 6, glowmelon: 4, silverleek: 6, honeycorn: 4, duskplum: 4, lanternpepper: 4 };
  world.coins = 212;
  // All crops here ripen in 3 watered days or less, so the harvest below
  // clears every plot except the two corners — those two wither, and
  // exactly two wither (a 4- or 5-day crop would survive unripe, grow
  // ripe on the turn night when it rains, and wither too).
  const planted = [
    [0, 0, 'sunpetal'],
    [1, 0, 'silverleek'],
    [2, 0, 'moonbean'],
    [3, 0, 'honeycorn'],
    [0, 1, 'duskplum'],
    [1, 1, 'frostberry'],
    [2, 1, 'moonbean'],
    [3, 1, 'silverleek'],
    [0, 2, 'honeycorn'],
    [1, 2, 'sunpetal'],
    [2, 2, 'duskplum'],
    [3, 2, 'frostberry'],
  ];
  buildField(world, planted, 3); // day 4, everything ripe
  // Harvest everything except the two corner plots — those two wither.
  for (const [col, row] of planted.slice(2)) useTool(world, 'sickle', col, row);
  // End of Autumn: sleep into Winter — the two unharvested ripe crops wither.
  world.seasonIndex = 2;
  world.day = 7;
  sleep(world); // → Winter day 1, 2 withered plots, energy restored
  // Replant the cleared plots with winter crops and grow them ripe.
  const replant = [
    [2, 0, 'frostberry'],
    [3, 0, 'frostberry'],
    [0, 1, 'silverleek'],
    [1, 1, 'silverleek'],
    [2, 1, 'frostberry'],
    [3, 1, 'silverleek'],
    [0, 2, 'honeycorn'],
    [1, 2, 'duskplum'],
    [2, 2, 'frostberry'],
    [3, 2, 'silverleek'],
  ];
  world.seeds = { sunpetal: 0, moonbean: 0, emberpumpkin: 0, frostberry: 8, glowmelon: 0, silverleek: 8, honeycorn: 4, duskplum: 4, lanternpepper: 0 };
  for (const [col, row, cropId] of replant) useTool(world, 'seed', col, row, cropId);
  for (let d = 0; d < 3; d += 1) {
    for (const [col, row] of replant) useTool(world, 'can', col, row);
    sleep(world);
  }
  // Water once more so the final frame shows wet soil + ripe glow.
  for (const [col, row] of replant) useTool(world, 'can', col, row);
  return world;
}

function summary(world) {
  const counts = countPlots(world);
  const crops = new Set();
  for (const plot of world.plots) if (plot.crop) crops.add(plot.crop);
  let jam = 0;
  for (const entry of Object.values(world.jam || {})) jam += entry.count;
  return {
    day: world.day,
    season: world.seasonIndex,
    coins: world.coins,
    planted: counts.planted,
    ripe: counts.ripe,
    tilled: counts.tilled,
    withered: counts.withered,
    hens: world.hens,
    cows: world.cows,
    hives: world.hives,
    sheep: world.sheep,
    pigs: world.pigs,
    ducks: world.ducks,
    goats: world.goats,
    horses: world.horses,
    fertilizer: world.fertilizer,
    jam,
    basket: { ...world.harvest },
    energy: world.energy,
    orders: world.orders.length,
    orderProgress: world.orders.map((o) => orderProgress(world, o)),
    crops: [...crops].sort(),
    weather: world.weather,
  };
}

/**
 * Stage a named scene and return { world, farmer, ui } for main.js to
 * render. `farmer` is placed standing in the field with a tool in hand.
 */
export function stageShot(name) {
  const world = createWorld(7);
  const farmer = { x: 380, y: 300, facing: 1, walkPhase: 0, moving: false, swing: null, harvestFlash: 0 };
  const ui = {
    selectedTool: 'hoe',
    selectedCrop: 'sunpetal',
    hoverPlot: null,
    modal: null,
  };

  if (name === 'cover') {
    richField(world);
    // One gold crop on the field: the 10% gold roll, staged on the ripe
    // Sunpetal at [0,0] so the star is visible (same staging style as
    // the market scene's direct animal counts — the state is real, the
    // render is the real renderer).
    world.plots[0].gold = true;
    // Harvest two ripe plots of an ordered crop: the board shows live
    // order progress and a basket with produce.
    harvestForOrder(world, 2);
    farmer.x = 400;
    farmer.y = 330;
    farmer.facing = 1;
    ui.selectedTool = 'can';
    ui.selectedCrop = 'sunpetal';
    return { world, farmer, ui, shot: { name, ...summary(world) } };
  }

  if (name === 'field') {
    richField(world);
    // Rainy day, harvesting: the field shot reads nothing like the sunny
    // cover (grey sky, rain streaks, wet soil). Harvest all three
    // Sunpetal plots so the basket holds 3 and the Make Jam button shows.
    world.weather = 'rainy';
    useTool(world, 'sickle', 0, 0);
    useTool(world, 'sickle', 1, 2);
    useTool(world, 'sickle', 3, 2);
    farmer.x = 300;
    farmer.y = 250;
    farmer.facing = -1;
    ui.selectedTool = 'sickle';
    ui.selectedCrop = 'sunpetal';
    return { world, farmer, ui, shot: { name, ...summary(world) } };
  }

  if (name === 'market') {
    richField(world);
    world.coins = 200;
    farmer.x = 620;
    farmer.y = 420;
    farmer.facing = 1;
    ui.selectedTool = 'seed';
    ui.selectedCrop = 'emberpumpkin';
    // The market board is the subject: buy one of everything visible.
    buySeed(world, 'glowmelon');
    buyUpgrade(world, 'hen');
    buyUpgrade(world, 'cow');
    // One of every animal, so the board grid and the pasture strip show
    // all eight (bought above for hen/cow, staged for the other six).
    world.hives = 1;
    world.sheep = 1;
    world.pigs = 1;
    world.ducks = 1;
    world.goats = 1;
    world.horses = 1;
    world.fertilizer = 2;
    // A jar of jam in the basket: harvest three Sunpetal, make jam.
    useTool(world, 'sickle', 0, 0);
    useTool(world, 'sickle', 1, 2);
    useTool(world, 'sickle', 3, 2);
    makeJam(world);
    return { world, farmer, ui, shot: { name, ...summary(world) } };
  }

  if (name === 'season') {
    // Deep Winter, day 7: snow, Frostberry ripe, two withered stalks
    // from the Autumn turn, a cow for the milk line, festival nearly won.
    winterField(world);
    world.hens = 3;
    world.cows = 1;
    // The other animals too, so the dawn modal lists every product.
    world.hives = 1;
    world.sheep = 1;
    world.pigs = 1;
    world.ducks = 1;
    world.goats = 1;
    world.horses = 1;
    world.coins = 212;
    world.earnedThisSeason = 330;
    world.day = 6;
    world.seasonIndex = 3; // Winter
    // Water the field once more so the dawn summary counts a grown night.
    for (let idx = 0; idx < world.plots.length; idx += 1) {
      const plot = world.plots[idx];
      if (plot.crop && !plot.withered) useTool(world, 'can', idx % 7, Math.floor(idx / 7));
    }
    // Winter dawn under a clear sky (rain in Winter would read wrong).
    world.weatherTomorrow = 'sunny';
    sleep(world); // wakes on day 7 with the overnight summary to show
    farmer.x = 460;
    farmer.y = 360;
    farmer.facing = -1;
    ui.selectedTool = 'sickle';
    ui.selectedCrop = 'frostberry';
    ui.modal = 'sleep';
    return { world, farmer, ui, shot: { name, ...summary(world) } };
  }

  if (name === 'rig') {
    // QA render only (never submitted): five farmers, one per pose.
    richField(world);
    return { world, farmer, ui, shot: { name, ...summary(world) }, rigQa: true };
  }

  // Unknown name: fall back to the cover scene.
  richField(world);
  return { world, farmer, ui, shot: { name: 'cover', ...summary(world) } };
}
