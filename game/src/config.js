// Marigold Hollow — game configuration.
// Every number that tunes the farm lives here: crops, seasons, prices,
// tools and upgrades. Nothing in this file touches the canvas or the DOM.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// Field grid: plots are laid out in the field box, top-left at FIELD_X/Y.
export const FIELD_X = 40;
export const FIELD_Y = 76;
export const PLOT = 84;
export const GAP = 10;
export const GRID_COLS = 7;
export const GRID_ROWS = 5;

// The farm starts small: only this many columns and rows are tilled.
// The "New Field" upgrade opens the rest, one batch at a time.
export const START_COLS = 4;
export const START_ROWS = 3;

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 7;
export const SEASON_COLORS = {
  Spring: '#ffe9a8',
  Summer: '#ffd27a',
  Autumn: '#ffb36b',
  Winter: '#cfe4f7',
};

// A crop: how many watered days it needs, what its seed costs, what the
// harvest sells for, which season doubles its price, and its colours per
// growth stage (sprout, growing, budding, ripe).
export const CROPS = {
  sunpetal: {
    id: 'sunpetal',
    name: 'Sunpetal',
    days: 2,
    seedCost: 4,
    sellPrice: 10,
    bestSeason: 'Spring',
    sprout: '#7ec850',
    growing: '#4da63a',
    bud: '#ffd94d',
    ripe: '#ffbf00',
    fruit: 'petal',
  },
  moonbean: {
    id: 'moonbean',
    name: 'Moonbean',
    days: 3,
    seedCost: 7,
    sellPrice: 18,
    bestSeason: 'Summer',
    sprout: '#8fd07a',
    growing: '#3f9e4d',
    bud: '#cfe8ff',
    ripe: '#7fb7ff',
    fruit: 'bean',
  },
  emberpumpkin: {
    id: 'emberpumpkin',
    name: 'Ember Pumpkin',
    days: 4,
    seedCost: 12,
    sellPrice: 32,
    bestSeason: 'Autumn',
    sprout: '#7ec850',
    growing: '#4da63a',
    bud: '#ffb347',
    ripe: '#ff7a1a',
    fruit: 'pumpkin',
  },
  frostberry: {
    id: 'frostberry',
    name: 'Frostberry',
    days: 3,
    seedCost: 10,
    sellPrice: 26,
    bestSeason: 'Winter',
    sprout: '#9ed69a',
    growing: '#5aa86a',
    bud: '#e8b4ff',
    ripe: '#c65df0',
    fruit: 'berry',
  },
  glowmelon: {
    id: 'glowmelon',
    name: 'Glowmelon',
    days: 5,
    seedCost: 20,
    sellPrice: 58,
    bestSeason: 'Summer',
    sprout: '#7ec850',
    growing: '#3f9e4d',
    bud: '#a8e063',
    ripe: '#37c978',
    fruit: 'melon',
  },
  silverleek: {
    id: 'silverleek',
    name: 'Silverleek',
    days: 2,
    seedCost: 5,
    sellPrice: 14,
    bestSeason: 'Winter',
    sprout: '#b8dcc8',
    growing: '#5aa86a',
    bud: '#dcefe2',
    ripe: '#cfe8d8',
    fruit: 'leek',
  },
  honeycorn: {
    id: 'honeycorn',
    name: 'Honeycorn',
    days: 3,
    seedCost: 9,
    sellPrice: 24,
    bestSeason: 'Summer',
    sprout: '#8fd07a',
    growing: '#3f9e4d',
    bud: '#ffe066',
    ripe: '#f2b705',
    fruit: 'corn',
  },
  duskplum: {
    id: 'duskplum',
    name: 'Duskplum',
    days: 3,
    seedCost: 8,
    sellPrice: 20,
    bestSeason: 'Autumn',
    sprout: '#9ed69a',
    growing: '#5aa86a',
    bud: '#c9a0e8',
    ripe: '#7b2fbe',
    fruit: 'plum',
  },
  lanternpepper: {
    id: 'lanternpepper',
    name: 'Lantern Pepper',
    days: 4,
    seedCost: 11,
    sellPrice: 30,
    bestSeason: 'Spring',
    sprout: '#8fd07a',
    growing: '#3f9e4d',
    bud: '#ff8a5c',
    ripe: '#e23b2e',
    fruit: 'pepper',
  },
};
export const CROP_ORDER = ['sunpetal', 'moonbean', 'emberpumpkin', 'frostberry', 'glowmelon', 'silverleek', 'honeycorn', 'duskplum', 'lanternpepper'];

// Hens lay one egg each every morning. Eggs sell automatically at sleep.
export const EGG_PRICE = 4;
export const HEN_PRICE = 30;
export const MAX_HENS = 6;
export const START_HENS = 2;

// Cows give one milk each every morning. Milk sells automatically at
// sleep, like eggs — a slower, richer animal than the hen.
export const MILK_PRICE = 6;
export const COW_PRICE = 80;
export const MAX_COWS = 3;
export const START_COWS = 0;

// Beehives give one honey each every morning (5c) — the cheapest animal
// after the hen, and the hive is small enough to hang by the well.
export const HONEY_PRICE = 5;
export const HIVE_PRICE = 40;
export const MAX_HIVES = 3;
export const START_HIVES = 0;

// Sheep give one wool each every morning (8c) — the first animal whose
// product beats milk, at a mid-game price.
export const WOOL_PRICE = 8;
export const SHEEP_PRICE = 60;
export const MAX_SHEEP = 3;
export const START_SHEEP = 0;

// Pigs dig up one truffle every TWO mornings (25c) — the richest animal
// product, but it takes 12 days for a 150c pig to pay for itself, so it
// never makes the season targets trivial.
export const TRUFFLE_PRICE = 25;
export const PIG_PRICE = 150;
export const MAX_PIGS = 2;
export const START_PIGS = 0;

// Ducks lay one duck egg each every morning (5c) — a hen that costs a
// little more and pays a little more.
export const DUCK_EGG_PRICE = 5;
export const DUCK_PRICE = 45;
export const MAX_DUCKS = 3;
export const START_DUCKS = 0;

// Goats give one goat milk each every morning (8c) — richer milk than
// the cow's, at a higher price.
export const GOAT_MILK_PRICE = 8;
export const GOAT_PRICE = 90;
export const MAX_GOATS = 3;
export const START_GOATS = 0;

// Horses make one manure each every morning. Manure is NOT sold — it goes
// straight into the fertilizer bin (free fertilizer), so a horse pays for
// itself in saved fertilizer, not coins.
export const HORSE_PRICE = 120;
export const MAX_HORSES = 2;
export const START_HORSES = 0;

// One catalog for all eight animals: the shop grid, the buy logic and
// the dawn summary all read this, so a price can never disagree between
// the board and the summary. `field` is the world-state count key;
// `interval` is mornings between yields (2 = pigs, every other morning).
export const ANIMALS = {
  hen: { id: 'hen', name: 'Hen', plural: 'Hens', field: 'hens', price: HEN_PRICE, max: MAX_HENS, product: 'egg', productPlural: 'eggs', unitPrice: EGG_PRICE, yieldText: 'eggs/day', interval: 1, sells: true },
  cow: { id: 'cow', name: 'Cow', plural: 'Cows', field: 'cows', price: COW_PRICE, max: MAX_COWS, product: 'milk', productPlural: 'milk', unitPrice: MILK_PRICE, yieldText: 'milk/day', interval: 1, sells: true },
  hive: { id: 'hive', name: 'Hive', plural: 'Hives', field: 'hives', price: HIVE_PRICE, max: MAX_HIVES, product: 'honey', productPlural: 'honey', unitPrice: HONEY_PRICE, yieldText: 'honey/day', interval: 1, sells: true },
  sheep: { id: 'sheep', name: 'Sheep', plural: 'Sheep', field: 'sheep', price: SHEEP_PRICE, max: MAX_SHEEP, product: 'wool', productPlural: 'wool', unitPrice: WOOL_PRICE, yieldText: 'wool/day', interval: 1, sells: true },
  pig: { id: 'pig', name: 'Pig', plural: 'Pigs', field: 'pigs', price: PIG_PRICE, max: MAX_PIGS, product: 'truffle', productPlural: 'truffles', unitPrice: TRUFFLE_PRICE, yieldText: 'truffle/2d', interval: 2, sells: true },
  duck: { id: 'duck', name: 'Duck', plural: 'Ducks', field: 'ducks', price: DUCK_PRICE, max: MAX_DUCKS, product: 'duck egg', productPlural: 'duck eggs', unitPrice: DUCK_EGG_PRICE, yieldText: 'eggs/day', interval: 1, sells: true },
  goat: { id: 'goat', name: 'Goat', plural: 'Goats', field: 'goats', price: GOAT_PRICE, max: MAX_GOATS, product: 'goat milk', productPlural: 'goat milk', unitPrice: GOAT_MILK_PRICE, yieldText: 'milk/day', interval: 1, sells: true },
  horse: { id: 'horse', name: 'Horse', plural: 'Horses', field: 'horses', price: HORSE_PRICE, max: MAX_HORSES, product: 'manure', productPlural: 'manure', unitPrice: 0, yieldText: 'manure/day', interval: 1, sells: false },
};
export const ANIMAL_ORDER = ['hen', 'cow', 'hive', 'sheep', 'pig', 'duck', 'goat', 'horse'];

// Fertilizer: bought in the shop (10c), spread with the Feed tool (2
// energy). A fertilized crop grows one day instantly and shows tan
// granules on its soil. Horses make one free fertilizer each morning.
export const FERTILIZER_PRICE = 10;

// Preserves (artisan jam): 3 of the same crop from the basket become 1
// jar, sold at sleep for 2x the three crops' value — the value is locked
// in when the jam is made, because daily prices move.
export const JAM_PER_BATCH = 3;
export const JAM_MULTIPLIER = 2;

// Gold-quality harvest: when a crop ripens overnight there is a 10%
// chance it ripens gold and sells for 2x. The roll uses the world's
// seeded random, so the same farm always rolls the same gold crops.
export const GOLD_CHANCE = 0.1;
export const GOLD_MULTIPLIER = 2;

// Weather: sunny, cloudy, rainy or storm, rolled each morning from the
// seeded random. Rain and storm water every plot for free; storm is
// heavier rain with a darker sky. In Winter, rain and storm fall as
// snow instead. Winter also slows growth (except Frostberry, which
// grows twice as fast in the cold) — a crop needs two watered nights in
// a row to bank one day of growth.
export const WEATHER_LABELS = { sunny: 'Sunny', cloudy: 'Cloudy', rainy: 'Rain', storm: 'Storm', snowy: 'Snow' };

// Energy: every tool use costs energy, sleep restores it to full. A day
// of work is about 100 energy: till 4, plant 1, water 3, harvest 4,
// feed 2. The autopilot's staged fields fit inside one morning's budget.
export const ENERGY_MAX = 100;
export const TOOL_ENERGY = { hoe: 4, seed: 1, can: 3, sickle: 4, fert: 2 };

// Daily market prices: each morning every crop rolls a small swing —
// 0.9×, 1.0× or 1.1× its base sell price — from the world's seeded
// random, so the same farm always rolls the same prices.
export const PRICE_SWINGS = [0.9, 1.0, 1.1];

// Tools: hoe tills, seeds plant, can waters, sickle harvests, feed
// spreads fertilizer (one plot, +1 growth instantly).
export const TOOLS = {
  hoe: { id: 'hoe', name: 'Hoe', key: '1', hint: 'Till · 4E' },
  seed: { id: 'seed', name: 'Seeds', key: '2', hint: 'Plant · 1E' },
  can: { id: 'can', name: 'Water', key: '3', hint: 'Water · 3E' },
  sickle: { id: 'sickle', name: 'Sickle', key: '4', hint: 'Harvest · 4E' },
  fert: { id: 'fert', name: 'Feed', key: '5', hint: 'Feed · 2E' },
};
export const TOOL_ORDER = ['hoe', 'seed', 'can', 'sickle', 'fert'];

// Upgrades sold in the farm shop. Each is bought once.
export const UPGRADES = {
  ironHoe: {
    id: 'ironHoe',
    name: 'Iron Hoe',
    cost: 60,
    blurb: 'Tills 3 in a row',
  },
  bigCan: {
    id: 'bigCan',
    name: 'Big Watering Can',
    cost: 50,
    blurb: 'Waters neighbours too',
  },
  newField: {
    id: 'newField',
    name: 'New Field',
    cost: 80,
    blurb: 'Opens more plots',
  },
  goldenSickle: {
    id: 'goldenSickle',
    name: 'Golden Sickle',
    cost: 100,
    blurb: 'Harvests 3×3 at once',
  },
  hen: {
    id: 'hen',
    name: 'Buy a Hen',
    cost: HEN_PRICE,
    blurb: '+1 egg every morning',
  },
  cow: {
    id: 'cow',
    name: 'Buy a Cow',
    cost: COW_PRICE,
    blurb: '+1 milk every morning',
  },
  hive: {
    id: 'hive',
    name: 'Buy a Hive',
    cost: HIVE_PRICE,
    blurb: '+1 honey every morning',
  },
  sheep: {
    id: 'sheep',
    name: 'Buy a Sheep',
    cost: SHEEP_PRICE,
    blurb: '+1 wool every morning',
  },
  pig: {
    id: 'pig',
    name: 'Buy a Pig',
    cost: PIG_PRICE,
    blurb: '+1 truffle every 2 mornings',
  },
  duck: {
    id: 'duck',
    name: 'Buy a Duck',
    cost: DUCK_PRICE,
    blurb: '+1 duck egg every morning',
  },
  goat: {
    id: 'goat',
    name: 'Buy a Goat',
    cost: GOAT_PRICE,
    blurb: '+1 goat milk every morning',
  },
  horse: {
    id: 'horse',
    name: 'Buy a Horse',
    cost: HORSE_PRICE,
    blurb: '+1 manure every morning',
  },
  fertilizer: {
    id: 'fertilizer',
    name: 'Fertilizer',
    cost: FERTILIZER_PRICE,
    blurb: '+1 growth, use the Feed tool',
  },
};

// Season goals: earn this much in the season to win the Harvest Festival
// bonus. The goal grows each year so the late game keeps its bite.
export const SEASON_GOALS = [120, 200, 300, 400];
export const FESTIVAL_BONUS = 50;

// ---- Design tokens (DESIGN.md) ----
// Palette from ui-ux-pro-max color search (Agriculture/Farm Tech) +
// frontend-design plan. Never the cream #F4F1EA + terracotta default.
export const PALETTE = {
  marigold: '#F2A007',
  marigoldLight: '#FFD34D', // body-size gold text on leaf-deep (≥4.5:1)
  leafDeep: '#14532D',
  leaf: '#15803D',
  soilUmber: '#6B4423',
  duskOrange: '#E8833A',
  barnCream: '#FFF6DB',
  ink: '#1F2A1D',
  skyPale: '#BFE3C6',
  skyDusk: '#FFE3B3',
  white: '#FFFFFF',
};

// Type: Fredoka (display) + Nunito (body) intent, offline fallbacks only
// (the gate forbids network requests, so no webfont loads).
export const FONT_DISPLAY = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
export const FONT_BODY = '15px Verdana, Geneva, sans-serif';
export const FONT_SMALL = '13px Verdana, Geneva, sans-serif';
export const FONT_MINI = '12px Verdana, Geneva, sans-serif';
export const FONT_BIG = 'bold 28px "Trebuchet MS", Verdana, sans-serif';

// ---- Motion identity (motion-design, Playful) ----
// Durations in ms: quick 120 / standard 240 / slow 400. Signature
// easing: ease-out-back (overshoot 10-20%) for pops, ease-out-cubic for
// swings, sine ease-in-out for ambient loops. Never linear spatially.
export const MOTION = {
  swingMs: 240, // hoe/can/sickle swing: 80ms anticipation + 160ms strike
  popMs: 260, // harvest squash/pop, ease-out-back
  modalMs: 300, // overnight summary entrance
  particleMs: 420, // soil/water droplets settle
  stepMs: 320, // one walk step (two steps = one full cycle)
};

export const START_COINS = 30;
export const START_SEEDS = { sunpetal: 3, moonbean: 2, emberpumpkin: 0, frostberry: 0, glowmelon: 0, silverleek: 0, honeycorn: 0, duskplum: 0, lanternpepper: 0 };
