[![make.fun](https://make.fun/badge/best-farming-game-20261210-0800.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![rank](https://make.fun/badge/best-farming-game-20261210-0800/adityapramana24-creator/marigold-hollow-farm/rank.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)
[![reward](https://make.fun/badge/best-farming-game-20261210-0800/adityapramana24-creator/marigold-hollow-farm/reward.svg)](https://make.fun/bounty/best-farming-game-20261210-0800)

# Marigold Hollow

A cozy farming game for the [make.fun best farming game bounty](https://make.fun/bounty/best-farming-game-20261210-0800).
Till soil, plant nine original crops, water them through four seasons,
keep eight kinds of animals, fill daily orders, make preserves, buy
upgrades at the Marigold Market, and chase the season festival goal.
Everything is drawn in code — no image, sound or font files, no network
requests, no build step.

## How to play

- **Move:** WASD or arrow keys (or click a plot to walk there).
- **Tools:** `1` Hoe (till, 4 energy), `2` Seeds (plant, 1 energy),
  `3` Watering Can (3 energy), `4` Sickle (harvest, 4 energy),
  `5` Feed (fertilize a planted crop, 2 energy). `Space` uses the tool
  where the farmer stands, `E` cycles tools.
- **Energy:** every tool costs energy; the HUD bar shows it. At 0 the
  farmer cannot work until sleep restores it to full.
- **Seeds:** click a seed row on the Marigold Market board to plant it,
  or `B` to buy one of the selected seed (or click `+` on the seed chip).
  **Sell prices change every day** — the board shows today's price, and
  the same price is used in the basket and the dawn summary.
- **Day loop:** `N` (or the Sleep button) ends the day — watered crops
  grow, animals give their produce, the harvest sells overnight, and
  the dawn summary shows what you earned. Rain, storm and snow water
  crops for free. Only watered crops grow.
- **Orders:** 3 new orders every morning (e.g. "2× Frostberry → +31c").
  Harvest the crops the same day and the bonus lands overnight.
- **Preserves:** 3 of the same crop in the basket → "Make Jam" on the
  board makes 1 jar worth twice the ingredients' value.
- **Animals:** hens (eggs 4c), cows (milk 6c), hives (honey 5c), sheep
  (wool 8c), pigs (truffle 25c every 2nd morning), ducks (duck eggs 5c),
  goats (goat milk 8c), horses (manure → 1 free fertilizer each
  morning). Produce sells automatically overnight.
- **Fertilizer:** buy bags at the Market (10c) and Feed a planted crop
  for +1 growth at once — the plot shows fertilizer specks.
- **Gold crops:** about 1 in 10 ripe crops turns gold and sells for 2×.
  A gold star marks the plant; the basket labels it "(gold)".
- **Weather:** sunny, cloudy, rain, storm, snow. Storm waters every
  plot. Winter grows slowly — except Frostberry, which grows twice as
  fast in Winter.
- **Seasons:** 7 days each — Spring, Summer, Autumn, Winter. Crops sell
  for double in their best season. Ripe crops left unharvested when the
  season turns wither (brown drooping stalks) — clear them with the
  sickle before replanting. Earn the season goal to win the Harvest
  Festival bonus (+50c).
- **Upgrades:** Iron Hoe (tills 3 plots), Big Watering Can (waters
  neighbours), New Field (opens more plots), Golden Sickle (harvests
  3×3), and extra animals.

## Crops (9)

Sunpetal · Moonbean · Ember Pumpkin · Frostberry · Glowmelon ·
Silverleek · Honeycorn · Duskplum · Lantern Pepper — each with its own
colour, growth shape, grow time (2–5 days), price and best season.

## Animals (8)

| Animal | Produce | Price | Rhythm |
|---|---|---|---|
| Hen | egg | 4c | every morning |
| Cow | milk | 6c | every morning |
| Hive | honey | 5c | every morning |
| Sheep | wool | 8c | every morning |
| Pig | truffle | 25c | every 2nd morning |
| Duck | duck egg | 5c | every morning |
| Goat | goat milk | 8c | every morning |
| Horse | manure | free fertilizer | every morning (not sold) |

All animals are bought on the Marigold Market board, shown in the
farmyard and the pasture strip, and listed in the dawn summary. Prices
are the same in the shop, the basket and the dawn summary.

## Playtest

`node test-playtest.mjs` — 69 checks, end to end: the day loop,
energy gate, fertilizer, jam, all 8 animals (including pig parity and
horse manure), same-day orders, withering and clearing, gold crops,
weather and Winter growth, price consistency, the season festival.
`node test-browser.cjs` — browser smoke test (Playwright): fresh game,
keyboard play, sleep modal, 0 console/page errors.

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library
(`vendor/makefun-game.ts`, unchanged from the kit).

## Design

See [DESIGN.md](DESIGN.md) for the palette, type and layout plan, and
[RIG-MANIFEST.md](RIG-MANIFEST.md) for the farmer rig (poses, pivots,
walk-cycle rules, QA). Screenshots are real renders of the game's own
code, staged by the deterministic autopilot in `game/src/shots.js`
(`node capture.cjs`).
