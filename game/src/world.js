// Marigold Hollow — world state and rules.
// The farm's memory: plots, coins, seeds, hens, days, weather. Every rule
// the player can feel lives here; rendering only reads this state.

import {
  ANIMALS,
  ANIMAL_ORDER,
  CROPS,
  CROP_ORDER,
  COW_PRICE,
  DAYS_PER_SEASON,
  EGG_PRICE,
  ENERGY_MAX,
  FERTILIZER_PRICE,
  GOLD_CHANCE,
  GOLD_MULTIPLIER,
  HEN_PRICE,
  JAM_MULTIPLIER,
  JAM_PER_BATCH,
  MAX_COWS,
  MAX_HENS,
  MILK_PRICE,
  PRICE_SWINGS,
  SEASONS,
  SEASON_GOALS,
  FESTIVAL_BONUS,
  START_COINS,
  START_COWS,
  START_HENS,
  START_SEEDS,
  TOOL_ENERGY,
  UPGRADES,
} from './config.js';

/** Small deterministic generator so a seed always replays the same farm. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One plot of land: its soil, its crop and how far along the crop is. */
export function emptyPlot() {
  return {
    tilled: false,
    watered: false,
    crop: null, // crop id, or null
    growth: 0, // watered days banked toward the crop's `days`
    dryDays: 0,
    withered: false, // ripe crop left unharvested when the season turned
    fertilized: false, // fed once: shows tan granules, growth already +1
    gold: false, // ripened gold: sells for 2x
    prevWatered: false, // Winter cold: two watered nights in a row to grow
  };
}

/** Today's sell-price swing per crop: 0.9×, 1.0× or 1.1×, rolled each morning. */
export function rollPrices(random) {
  const prices = {};
  for (const cropId of CROP_ORDER) {
    prices[cropId] = PRICE_SWINGS[Math.floor(random() * PRICE_SWINGS.length)];
  }
  return prices;
}
export function rollOrders(random) {
  const pool = [...CROP_ORDER];
  const orders = [];
  for (let i = 0; i < 3; i += 1) {
    const pick = Math.floor(random() * pool.length);
    const cropId = pool.splice(pick, 1)[0];
    const crop = CROPS[cropId];
    const qty = 2 + Math.floor(random() * 4); // 2..5
    const bonus = qty * Math.ceil(crop.sellPrice / 2) + 5;
    orders.push({ cropId, qty, bonus, delivered: false });
  }
  return orders;
}

/** How many of an order's crop the player has harvested today. */
export function orderProgress(world, order) {
  return Math.min(order.qty, world.harvest[order.cropId] || 0);
}

/** A fresh farm: day 1 of Spring, year 1, a few coins and starter seeds. */
export function createWorld(seed = 7) {
  const random = mulberry32(seed);
  const plots = [];
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      plots.push(emptyPlot());
    }
  }
  return {
    seed,
    random,
    plots,
    cols: 4,
    rows: 3,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {}, // crop id -> count, sold at sleep
    harvestGold: {}, // crop id -> gold-quality count, sold at 2x
    jam: {}, // crop id -> { count, value } jars, sold at sleep
    eggs: 0,
    hens: START_HENS,
    milk: 0,
    cows: START_COWS,
    hives: 0,
    sheep: 0,
    pigs: 0,
    ducks: 0,
    goats: 0,
    horses: 0,
    fertilizer: 0, // bags owned; horses add one free bag each morning
    totalDays: 0, // mornings slept; pigs truffle on even totals
    energy: ENERGY_MAX, // tool work drains it, sleep restores it to full
    prices: rollPrices(random), // today's sell-price swing per crop
    day: 1, // day inside the current season, 1..7
    seasonIndex: 0,
    year: 1,
    weather: 'sunny', // 'sunny' | 'cloudy' | 'rainy' | 'storm' | 'snowy'
    weatherTomorrow: rollWeather(random, 0),
    orders: rollOrders(random), // three delivery contracts, refreshed each morning
    earnedThisSeason: 0,
    festivalWon: false,
    upgrades: { ironHoe: false, bigCan: false, newField: 0, goldenSickle: false },
    message: 'Welcome to Marigold Hollow! Till a plot with the hoe.',
    lastSleep: null, // overnight summary shown at dawn
    totalHarvested: 0,
    totalEarned: 0,
  };
}

/**
 * Tomorrow's weather, rolled from the seeded random: sunny half the
 * time, cloudy a quarter, rain 15%, storm 10%. In Winter, rain and
 * storm fall as snow instead (snow still waters the crops, like rain).
 */
function rollWeather(random, seasonIndex) {
  const r = random();
  let weather = r < 0.5 ? 'sunny' : r < 0.75 ? 'cloudy' : r < 0.9 ? 'rainy' : 'storm';
  if (seasonIndex === 3 && (weather === 'rainy' || weather === 'storm')) weather = 'snowy';
  return weather;
}

export function seasonName(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonGoal(world) {
  return SEASON_GOALS[world.seasonIndex] + (world.year - 1) * 100;
}

/** Plot helpers: the grid is 7 wide, plots are addressed by (col, row). */
export function plotAt(world, col, row) {
  if (col < 0 || col >= 7 || row < 0 || row >= 5) return null;
  return world.plots[row * 7 + col];
}

export function isUnlocked(world, col, row) {
  return col < world.cols && row < world.rows;
}

/** The plots a tool touches: one plot, or a patch when upgraded. */
export function toolTargets(world, tool, col, row) {
  const targets = [{ col, row }];
  if (tool === 'hoe' && world.upgrades.ironHoe) {
    targets.push({ col: col - 1, row }, { col: col + 1, row });
  }
  if (tool === 'can' && world.upgrades.bigCan) {
    targets.push({ col: col - 1, row }, { col: col + 1, row }, { col, row: row - 1 }, { col, row: row + 1 });
  }
  if (tool === 'sickle' && world.upgrades.goldenSickle) {
    for (let dc = -1; dc <= 1; dc += 1) {
      for (let dr = -1; dr <= 1; dr += 1) {
        if (dc !== 0 || dr !== 0) targets.push({ col: col + dc, row: row + dr });
      }
    }
  }
  return targets.filter((t) => isUnlocked(world, t.col, t.row));
}

/**
 * Would this tool do anything here? Used for the energy gate: a tired
 * farmer is only stopped when the work itself is possible — a failed
 * action (no seeds, already tilled) still reports its own reason.
 */
function canAct(world, tool, col, row, cropId) {
  if (tool === 'hoe') {
    return toolTargets(world, 'hoe', col, row).some((t) => {
      const p = plotAt(world, t.col, t.row);
      return p && !p.tilled && !p.crop;
    });
  }
  if (tool === 'seed') {
    const plot = plotAt(world, col, row);
    const crop = CROPS[cropId] || CROPS[CROP_ORDER[0]];
    return !!plot && plot.tilled && !plot.crop && (world.seeds[crop.id] || 0) > 0;
  }
  if (tool === 'can') {
    return toolTargets(world, 'can', col, row).some((t) => {
      const p = plotAt(world, t.col, t.row);
      return p && p.tilled && p.crop && !p.watered && !p.withered;
    });
  }
  if (tool === 'sickle') {
    return toolTargets(world, 'sickle', col, row).some((t) => {
      const p = plotAt(world, t.col, t.row);
      return p && ((p.crop && isRipe(p)) || p.withered);
    });
  }
  if (tool === 'fert') {
    const plot = plotAt(world, col, row);
    return !!plot && !!plot.crop && !plot.withered && !plot.fertilized && world.fertilizer > 0;
  }
  return false;
}

/**
 * Use a tool on a plot. Returns true when something actually happened.
 * A successful use costs energy (TOOL_ENERGY); at 0 energy the farmer
 * cannot work until sleep restores it. Energy is only spent on success.
 */
export function useTool(world, tool, col, row, cropId) {
  const plot = plotAt(world, col, row);
  if (!plot || !isUnlocked(world, col, row)) return false;
  const cost = TOOL_ENERGY[tool] || 0;
  if (canAct(world, tool, col, row, cropId) && world.energy < cost) {
    world.message = 'Too tired to work — sleep to recover energy.';
    return false;
  }
  let changed = false;

  if (tool === 'hoe') {
    for (const t of toolTargets(world, 'hoe', col, row)) {
      const p = plotAt(world, t.col, t.row);
      if (p && !p.tilled && !p.crop) {
        p.tilled = true;
        changed = true;
      }
    }
    if (changed) {
      world.energy -= cost;
      world.message = 'Soil tilled — ready for seeds.';
    }
    return changed;
  }

  if (tool === 'seed') {
    const crop = CROPS[cropId] || CROPS[CROP_ORDER[0]];
    if (plot.withered) {
      world.message = 'Clear the withered crop first — use the sickle.';
      return false;
    }
    if (!plot.tilled || plot.crop) return false;
    if ((world.seeds[crop.id] || 0) <= 0) {
      world.message = `No ${crop.name} seeds left — buy more in the shop.`;
      return false;
    }
    world.seeds[crop.id] -= 1;
    plot.crop = crop.id;
    plot.growth = 0;
    plot.watered = false;
    world.energy -= cost;
    world.message = `${crop.name} planted. Water it to help it grow.`;
    return true;
  }

  if (tool === 'can') {
    for (const t of toolTargets(world, 'can', col, row)) {
      const p = plotAt(world, t.col, t.row);
      if (p && p.tilled && p.crop && !p.watered && !p.withered) {
        p.watered = true;
        changed = true;
      }
    }
    if (changed) {
      world.energy -= cost;
      world.message = 'Watered! Crops drink it up overnight.';
    }
    return changed;
  }

  if (tool === 'sickle') {
    let cleared = 0;
    let harvested = 0;
    let goldHarvested = 0;
    for (const t of toolTargets(world, 'sickle', col, row)) {
      const p = plotAt(world, t.col, t.row);
      if (!p) continue;
      if (p.withered) {
        // Clearing dead growth: no sale, just a clean plot again.
        p.crop = null;
        p.withered = false;
        p.growth = 0;
        p.watered = false;
        p.fertilized = false;
        p.gold = false;
        cleared += 1;
        changed = true;
      } else if (p.crop && isRipe(p)) {
        if (p.gold) {
          world.harvestGold[p.crop] = (world.harvestGold[p.crop] || 0) + 1;
          goldHarvested += 1;
        } else {
          world.harvest[p.crop] = (world.harvest[p.crop] || 0) + 1;
        }
        world.totalHarvested += 1;
        p.crop = null;
        p.growth = 0;
        p.watered = false;
        p.fertilized = false;
        p.gold = false;
        harvested += 1;
        changed = true;
      }
    }
    if (changed) {
      world.energy -= cost;
      world.message =
        harvested > 0
          ? goldHarvested > 0
            ? `Harvested! ${goldHarvested} gold crop${goldHarvested === 1 ? '' : 's'} — worth double overnight.`
            : 'Harvested! It sells itself overnight.'
          : 'Cleared a withered crop.';
    }
    return changed;
  }

  if (tool === 'fert') {
    if (world.fertilizer <= 0) {
      world.message = 'No fertilizer left — buy some in the shop (10c).';
      return false;
    }
    if (!plot.crop || plot.withered || plot.fertilized) return false;
    world.fertilizer -= 1;
    plot.fertilized = true;
    plot.growth += 1; // one day faster, right now
    world.energy -= cost;
    world.message = `Fertilized ${CROPS[plot.crop].name}! Growth +1 day.`;
    return true;
  }
  return false;
}

export function isRipe(plot) {
  if (!plot.crop || plot.withered) return false;
  return plot.growth >= CROPS[plot.crop].days;
}

/** Growth stage 0..3 for drawing: sprout, growing, budding, ripe. */
export function growthStage(plot) {
  if (!plot.crop || plot.withered) return -1;
  const crop = CROPS[plot.crop];
  if (plot.growth >= crop.days) return 3;
  const fraction = plot.growth / crop.days;
  if (fraction < 0.34) return 0;
  if (fraction < 0.67) return 1;
  return 2;
}

/** Buy one seed of a crop. Returns true on success. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  if (world.coins < crop.seedCost) {
    world.message = `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`;
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.message = `Bought 1 ${crop.name} seed for ${crop.seedCost}c.`;
  return true;
}

/** Buy an upgrade (or an animal, or a bag of fertilizer). Returns true on success. */
export function buyUpgrade(world, upgradeId) {
  const upgrade = UPGRADES[upgradeId];
  if (!upgrade) return false;
  // Animals: one branch for all eight, driven by the ANIMALS catalog —
  // the price, the cap and the count key all come from the same entry the
  // shop grid draws, so the board can never disagree with the buy logic.
  if (ANIMALS[upgradeId]) {
    const a = ANIMALS[upgradeId];
    if (world[a.field] >= a.max) {
      world.message = `No room for more ${a.plural.toLowerCase()} — ${a.max} is plenty.`;
      return false;
    }
    if (world.coins < a.price) {
      world.message = `A ${a.name.toLowerCase()} costs ${a.price}c.`;
      return false;
    }
    world.coins -= a.price;
    world[a.field] += 1;
    world.message =
      a.id === 'horse'
        ? 'A new horse joins the pasture! One more manure each morning.'
        : a.id === 'hive'
          ? 'A new hive hangs by the well! One more honey each morning.'
          : `A new ${a.name.toLowerCase()} joins the farm! One more ${a.product} each morning.`;
    return true;
  }
  // Fertilizer is a consumable: every bag is one more Feed use.
  if (upgradeId === 'fertilizer') {
    if (world.coins < FERTILIZER_PRICE) {
      world.message = `Fertilizer costs ${FERTILIZER_PRICE}c a bag.`;
      return false;
    }
    world.coins -= FERTILIZER_PRICE;
    world.fertilizer += 1;
    world.message = 'Bought a bag of fertilizer — use the Feed tool (5) on a crop.';
    return true;
  }
  if (upgradeId === 'newField') {
    if (world.upgrades.newField >= 2) {
      world.message = 'The whole field is open already.';
      return false;
    }
    if (world.coins < upgrade.cost) {
      world.message = `New Field costs ${upgrade.cost}c.`;
      return false;
    }
    world.coins -= upgrade.cost;
    world.upgrades.newField += 1;
    // First batch opens the full width, second opens the full depth.
    if (world.upgrades.newField === 1) world.cols = 7;
    else world.rows = 5;
    world.message = 'New field opened! More room to grow.';
    return true;
  }
  if (world.upgrades[upgradeId]) {
    world.message = 'Already bought.';
    return false;
  }
  if (world.coins < upgrade.cost) {
    world.message = `${upgrade.name} costs ${upgrade.cost}c.`;
    return false;
  }
  world.coins -= upgrade.cost;
  world.upgrades[upgradeId] = true;
  world.message = `${upgrade.name} bought — ${upgrade.blurb.toLowerCase()}.`;
  return true;
}

/**
 * Make preserves: 3 of the same crop from today's basket become 1 jar
 * of jam, sold at sleep for 2x the three crops' value. The value is
 * locked in now, because tomorrow's market prices move. Returns true
 * on success. Picks the first crop with 3+ in the basket.
 */
export function makeJam(world) {
  for (const cropId of Object.keys(world.harvest)) {
    if ((world.harvest[cropId] || 0) >= JAM_PER_BATCH) {
      const value = JAM_MULTIPLIER * JAM_PER_BATCH * sellPrice(world, cropId);
      world.harvest[cropId] -= JAM_PER_BATCH;
      const entry = world.jam[cropId] || { count: 0, value };
      entry.count += 1;
      entry.value = value; // same crop always values the same today
      world.jam[cropId] = entry;
      world.message = `Made 1 jar of ${CROPS[cropId].name} Jam — worth ${value}c at sleep.`;
      return true;
    }
  }
  world.message = 'Need 3 of the same crop in the basket to make jam.';
  return false;
}

/**
 * Sell price of one harvested crop: base price, doubled in its best
 * season, times today's market swing (0.9×/1.0×/1.1×). This is the ONE
 * price the shop, the basket and the dawn summary all use.
 */
export function sellPrice(world, cropId) {
  const crop = CROPS[cropId];
  const seasonMult = crop.bestSeason === seasonName(world) ? 2 : 1;
  const swing = (world.prices && world.prices[cropId]) || 1;
  return Math.round(crop.sellPrice * seasonMult * swing);
}

/**
 * Sleep: end the day. Crops that were watered grow, hens lay eggs, the
 * harvest and eggs sell, and the season rolls on. Returns the overnight
 * summary shown at dawn.
 */
export function sleep(world) {
  // Rain, storm and snow all water the field for free.
  const wetWeather = world.weather === 'rainy' || world.weather === 'storm' || world.weather === 'snowy';
  let grown = 0;
  for (const plot of world.plots) {
    if (!plot.crop || plot.withered) continue;
    if (plot.watered || wetWeather) {
      const wasRipe = isRipe(plot);
      if (world.seasonIndex === 3 && plot.crop === 'frostberry') {
        // Frostberry loves the cold: twice as fast in Winter.
        plot.growth += 2;
        grown += 1;
      } else if (world.seasonIndex === 3) {
        // Winter cold: two watered nights in a row bank one day of growth.
        if (plot.prevWatered) {
          plot.growth += 1;
          grown += 1;
        }
        plot.prevWatered = true;
      } else {
        plot.growth += 1;
        grown += 1;
      }
      plot.dryDays = 0;
      // A crop that ripens overnight has a 10% chance of ripening gold.
      if (!wasRipe && isRipe(plot) && world.random() < GOLD_CHANCE) plot.gold = true;
    } else {
      // Unwatered crops do not grow — they just wait out the dry day.
      plot.dryDays += 1;
      plot.prevWatered = false;
    }
    plot.watered = false;
  }
  // Delivery orders settle FIRST: today's harvest counts toward the
  // contracts, and a finished order pays its bonus on top of the normal
  // sales. (The sell loop below zeroes the basket, so orders read it here.)
  let orderBonus = 0;
  const orderLines = [];
  for (const order of world.orders) {
    const have = world.harvest[order.cropId] || 0;
    if (have >= order.qty) {
      orderBonus += order.bonus;
      order.delivered = true;
      orderLines.push(`Order done: ${order.qty}× ${CROPS[order.cropId].name} +${order.bonus}c.`);
    }
  }
  // The harvest sells: normal crops at today's price, gold crops at 2x.
  let sold = 0;
  let soldCoins = 0;
  let soldGold = 0;
  let goldCoins = 0;
  for (const cropId of Object.keys(world.harvest)) {
    const count = world.harvest[cropId];
    if (count <= 0) continue;
    const coins = count * sellPrice(world, cropId);
    sold += count;
    soldCoins += coins;
    world.harvest[cropId] = 0;
  }
  for (const cropId of Object.keys(world.harvestGold)) {
    const count = world.harvestGold[cropId];
    if (count <= 0) continue;
    const coins = count * sellPrice(world, cropId) * GOLD_MULTIPLIER;
    sold += count;
    soldCoins += coins;
    soldGold += count;
    goldCoins += coins;
    world.harvestGold[cropId] = 0;
  }
  // Preserves sell at the value locked in when the jam was made.
  let soldJam = 0;
  let jamCoins = 0;
  for (const cropId of Object.keys(world.jam)) {
    const entry = world.jam[cropId];
    soldJam += entry.count;
    jamCoins += entry.count * entry.value;
  }
  world.jam = {};
  // Animals: hens and cows keep their own summary lines (batch 1); the
  // other six animals report through animalLines, one line each.
  const eggs = world.hens;
  world.eggs = 0;
  const eggCoins = eggs * EGG_PRICE;
  const milk = world.cows;
  world.milk = 0;
  const milkCoins = milk * MILK_PRICE;
  let animalCoins = 0;
  let manure = 0;
  const animalLines = [];
  for (const animalId of ANIMAL_ORDER) {
    if (animalId === 'hen' || animalId === 'cow') continue;
    const a = ANIMALS[animalId];
    const n = world[a.field];
    if (n <= 0) continue;
    if (!a.sells) {
      // Horses make manure, not coins: straight into the fertilizer bin.
      manure += n;
      world.fertilizer += n;
      animalLines.push({ text: `Horses made ${n} manure for the fertilizer bin.`, coins: 0 });
      continue;
    }
    // Pigs truffle every other morning (even totals).
    const yieldsToday = a.interval === 2 ? (world.totalDays % 2 === 0 ? n : 0) : n;
    if (yieldsToday <= 0) continue;
    const coins = yieldsToday * a.unitPrice;
    animalCoins += coins;
    animalLines.push({
      text: `Collected ${yieldsToday} ${yieldsToday === 1 ? a.product : a.productPlural} for ${coins}c.`,
      coins,
    });
  }
  const festival = !world.festivalWon && world.earnedThisSeason + soldCoins + eggCoins + milkCoins + animalCoins + jamCoins + orderBonus >= seasonGoal(world);
  let bonus = 0;
  if (festival) {
    bonus = FESTIVAL_BONUS;
    world.festivalWon = true;
  }
  const gained = soldCoins + eggCoins + milkCoins + animalCoins + jamCoins + bonus + orderBonus;
  world.coins += gained;
  world.earnedThisSeason += soldCoins + eggCoins + milkCoins + animalCoins + jamCoins + orderBonus;
  world.totalEarned += gained;
  // A full night's sleep restores all energy.
  world.energy = ENERGY_MAX;
  world.totalDays += 1;

  // Roll the day and season forward.
  world.day += 1;
  if (world.day > DAYS_PER_SEASON) {
    world.day = 1;
    world.seasonIndex += 1;
    if (world.seasonIndex >= SEASONS.length) {
      world.seasonIndex = 0;
      world.year += 1;
    }
    world.earnedThisSeason = 0;
    world.festivalWon = false;
    // The season turned: ripe crops left unharvested wither on the stem.
    for (const plot of world.plots) {
      if (plot.crop && isRipe(plot) && !plot.withered) plot.withered = true;
    }
  }
  world.weather = world.weatherTomorrow;
  world.weatherTomorrow = rollWeather(world.random, world.seasonIndex);
  if (isWetWeather(world.weather)) {
    for (const plot of world.plots) {
      if (plot.tilled && plot.crop) plot.watered = true;
    }
  }
  // Fresh delivery contracts and market prices for the new morning.
  world.orders = rollOrders(world.random);
  world.prices = rollPrices(world.random);

  const summary = {
    grown,
    sold,
    soldCoins,
    soldGold,
    goldCoins,
    soldJam,
    jamCoins,
    eggs,
    eggCoins,
    milk,
    milkCoins,
    animalCoins,
    animalLines,
    manure,
    festival,
    bonus,
    orderBonus,
    ordersDone: orderLines.length,
    orderLines,
    gained,
    day: world.day,
    season: seasonName(world),
    year: world.year,
    weather: world.weather,
  };
  world.lastSleep = summary;
  world.message = `Day ${world.day} of ${seasonName(world)} — ${weatherMessage(world.weather)}`;
  return summary;
}

/** Rain, storm and snow all water the field for free. */
function isWetWeather(weather) {
  return weather === 'rainy' || weather === 'storm' || weather === 'snowy';
}

/** One-line weather note for the message bar and the dawn summary. */
export function weatherMessage(weather) {
  if (weather === 'rainy') return 'rain today, crops watered free!';
  if (weather === 'storm') return 'a storm today — everything watered!';
  if (weather === 'snowy') return 'snow today, crops watered free!';
  if (weather === 'cloudy') return 'a cloudy day on the farm.';
  return 'a sunny day on the farm.';
}

/** Count plots by state, for the HUD and the screenshot summaries. */
export function countPlots(world) {
  let tilled = 0;
  let planted = 0;
  let ripe = 0;
  let watered = 0;
  let withered = 0;
  for (let row = 0; row < world.rows; row += 1) {
    for (let col = 0; col < world.cols; col += 1) {
      const p = plotAt(world, col, row);
      if (!p) continue;
      if (p.tilled) tilled += 1;
      if (p.crop) planted += 1;
      if (p.crop && isRipe(p)) ripe += 1;
      if (p.watered) watered += 1;
      if (p.withered) withered += 1;
    }
  }
  return { tilled, planted, ripe, watered, withered, total: world.cols * world.rows };
}
