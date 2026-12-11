# Marigold Hollow — Design Plan

Subject: a cozy 2D farming game played on a desktop browser. Audience: a
player who wants ten calm, readable minutes of tilling, planting and
harvesting. The design's job: make the field the hero — crops at every
stage must read at a glance, even shrunk to a 768×480 contact sheet.

## Palette (named tokens — NOT the cream + terracotta default)

| Token | Hex | Role |
|---|---|---|
| `marigold` | `#F2A007` | Accent: marigold flower, coins, ripe highlights. Large/bold text only on green (see contrast). |
| `leaf-deep` | `#14532D` | HUD bar, panel headers, dark green ground shadow |
| `leaf` | `#15803D` | Primary green: grass, healthy leaves, buttons |
| `soil-umber` | `#6B4423` | Tilled soil, wooden market board frame |
| `dusk-orange` | `#E8833A` | Dusk sky gradient, autumn leaves, warm glow |
| `barn-cream` | `#FFF6DB` | Panel paper, HUD text on green |
| `ink` | `#1F2A1D` | Body text on cream |
| `sky-pale` | `#BFE3C6` | Morning sky, water |

Source: ui-ux-pro-max `--domain color` "warm harvest autumn farm"
(Result 1, Agriculture/Farm Tech: `#15803D` / `#A16207` / `#14532D`)
adapted — gold moved to marigold `#F2A007`, soil/wood added, background
kept off the page (the game is a full-bleed canvas scene, not a cream
page). The `--design-system` blue/orange SaaS palette was REJECTED as
off-brief for a farming game.

## Type

Pairing (ui-ux-pro-max `--domain typography`, "Playful Creative"):
display **Fredoka** (rounded, playful) + body **Nunito**. The game loads
NO network fonts (gate: zero network requests), so the canvas uses the
offline fallback stacks that carry the same rounded voice:
display `"Trebuchet MS", Verdana, sans-serif` (bold, rounded terminals),
body `Verdana, Geneva, sans-serif`. No ALL-CAPS eyebrow labels, no
single-word accent in headlines, no monospace data labels.

## Layout (one screen, no scroll)

```
+---------------------------------------------------------------+
| HUD leaf-deep: MARIGOLD HOLLOW | Day 3 Spring ☀ | 128c | goal |
+----------+--------------------------------------+-----------+
| FIELD    |  farmyard strip: house, well, coop   |  PAPAN    |
| 7x5 grid |  hens peck here                    |  PASAR    |
| plots    |                                      |  MARIGOLD |
| farmer   |  toolbar: Hoe Seeds Can Sickle       |  (wooden  |
| walks    |  [Sleep]  message line               |   board)  |
+----------+--------------------------------------+-----------+
```

Left-aligned field, right-anchored market board, HUD as a dark green
bar with cream text — the field, not chrome, is the first thing read.

## Memorable element (named, verified from screenshot)

**Papan Pasar Marigold** — the wooden market board (soil-umber frame,
brass nails, marigold-flower emblem, cream paper) that holds the seed
shop, harvest tally and upgrades. It must be the first UI element the
eye lands on after the field itself. Verification: cover screenshot
`1-cover.jpg` — the board's gold emblem + cream paper must read clearly
at 768×480. Secondary: **Scarecrow Topi Marigold** at the field's
north-east corner (straw hat with a marigold pinned on).

## Crops (9 — one price, one shape per crop)

| Crop | Grow | Sell | Best season | Shape |
|---|---|---|---|---|
| Sunpetal | 2d | 10c | Spring | golden petals |
| Moonbean | 3d | 18c | Summer | pale pods |
| Ember Pumpkin | 4d | 32c | Autumn | orange round |
| Frostberry | 3d | 26c | Winter | blue berries |
| Glowmelon | 5d | 58c | Summer | big green melon |
| Silverleek | 2d | 14c | Winter | silver stalk |
| Honeycorn | 3d | 24c | Summer | yellow cob |
| Duskplum | 3d | 20c | Autumn | purple plum |
| Lantern Pepper | 4d | 30c | Spring | red lantern |

Daily price = base × (2 in best season) × swing (0.9 / 1.0 / 1.1, rolled
each morning). The same number is the shop price, the basket price and
the dawn price — one `sellPrice` function, no second copy.

## Animals (8 — one catalogue drives shop, logic and dawn summary)

Hen 30c (egg 4c/day, max 6) · Cow 80c (milk 6c/day, max 3) ·
Hive 40c (honey 5c/day, max 3) · Sheep 60c (wool 8c/day, max 3) ·
Pig 150c (truffle 25c every 2nd morning, max 2 — pays back in 12 days) ·
Duck 45c (duck egg 5c/day, max 3) · Goat 90c (goat milk 8c/day, max 3) ·
Horse 120c (manure → 1 free fertilizer/morning, max 2, never sold).
Full farm earns ~141c/morning only after ~1,635c of purchases, so the
season goals (120/200/300/400c) stay reachable but not free.

## New systems (Batch 1–4)

- **Energy:** 100/day; hoe 4, seed 1, water 3, sickle 4, feed 2. Only
  successful work costs energy; 0 energy blocks work until sleep.
- **Orders:** 3/day, rolled each morning, different crops, qty 2–5,
  bonus = qty × ceil(sellPrice/2) + 5. Fulfilled the same day only;
  progress shows live from the basket.
- **Wither:** ripe and unharvested at a season turn → withered (brown
  drooping stalks). Unwatered crops never grow. Sickle clears withered.
- **Fertilizer:** 10c/bag; Feed gives +1 growth at once; specks drawn
  on the plot. Horses add 1 free bag each morning.
- **Preserves:** 3 of one crop in the basket → 1 jar, value locked at
  2 × 3 × that day's sell price; sold at sleep.
- **Gold crops:** 10% of ripening crops turn gold, sell for 2×; a
  4-point gold star marks the plant, the basket labels it "(gold)".
- **Weather:** sunny 50% / cloudy 25% / rain 15% / storm 10% (rain and
  storm become snow in Winter). Rain, storm and snow water every plot.
  Storm draws heavy rain. Winter: non-Frostberry crops need 2 watered
  nights for +1 growth; Frostberry grows +2/night in Winter.
- **Pasture strip:** sheep, pigs, ducks, goats and horses stand in a
  fenced strip under the farmyard; beehives (skep + orbiting bees) sit
  between the well and the coop; hens and the cow stay at the coop.

## Contrast (computed from hex, WCAG AA)

| Text | On | Ratio | Verdict |
|---|---|---|---|
| `#FFF6DB` barn-cream | `#14532D` leaf-deep | 8.44 | PASS body |
| `#1F2A1D` ink | `#FFF6DB` barn-cream | 13.83 | PASS body |
| `#FFFFFF` white | `#15803D` leaf | 5.02 | PASS body |
| `#FFFFFF` white | `#14532D` leaf-deep | 9.11 | PASS body |
| `#FFF6DB` barn-cream | `#6B4423` soil-umber | 7.86 | PASS body |
| `#1F2A1D` ink | `#F2A007` marigold | 6.97 | PASS body |
| `#14532D` leaf-deep | `#BFE3C6` sky-pale | 6.52 | PASS body |
| `#1F2A1D` ink | `#E8833A` dusk-orange | 5.50 | PASS body |
| `#F2A007` marigold | `#14532D` leaf-deep | 4.25 | LARGE/BOLD ONLY (≥3:1) — never body text |

Target: desktop canvas game (1280×720); 44pt touch targets do not
apply — desktop pointer targets, recorded explicitly per the checklist.

## Motion identity (motion-design, Playful)

Signature easing: ease-out-back (overshoot 10–20%) for pops;
ease-out-cubic for swings; sine ease-in-out for ambient loops.
Durations: quick 120ms, standard 240ms, slow 400ms.
Three layers per action — primary: tool swing; secondary: soil/water
particles; ambient: grass sway, cloud drift, hen pecking.
1/3 rule: no motion travels >1/3 of the screen; ≤1/3 of elements move
at once. Never linear for spatial movement. Reduced motion
(`prefers-reduced-motion`) disables ambient + particles.

## Farmer rig (2d-character-rig-animation)

Layered canvas rig, pivots numeric, poses: idle / walk / till / water /
harvest. Deterministic: animation is a pure function of (state, seeded
time). See `RIG-MANIFEST.md`.
