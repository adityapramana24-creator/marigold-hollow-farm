# Marigold Hollow — Farmer Rig Manifest

Rig version: `marigold-rig-01`. Runtime: canvas 2D, 1280×720, 60fps loop.
Root: ground point between the feet. Units: pixels. Angles: degrees,
positive = clockwise (canvas y-down). Character faces right at
`facing = 1`, left at `facing = -1` (whole rig mirrored by scale).

## Hierarchy

```text
farmer-root (ground point, x/y = feet)
+- shadow (ellipse, 40x10, alpha 0.25)
+- leg-far   (pivot hip [-5, -14], rest 0°, limit ±30°)
+- leg-near  (pivot hip [+5, -14], rest 0°, limit ±30°)
+- torso     (pivot hips [0, -24], overalls; overlaps leg tops by 6px)
|  +- arm-far  (pivot shoulder [-13, -50], rest 0°, limit -40°..+60°)
|  +- head     (pivot neck [0, -56]; hat brim overlaps head by 4px)
|  `- arm-near (pivot shoulder [+13, -50], rest 0°, limit -40°..+90°)
|     `- tool (hoe / can / sickle / seed-pouch, hung from hand +35°)
`- fx (particles spawn at the tool tip, not part of the rig)
```

Draw order: shadow → leg-far → torso → arm-far → head → leg-near →
arm-near + tool. Torso is drawn before the near leg so the legs read
in front of the overalls' hem; the near arm is always in front.

## Pivots (numeric, local to the root)

| Part | Pivot (x, y) | Rest | Limits |
|---|---|---|---|
| leg-far / leg-near | (±5, −14) | 0° | ±30° swing |
| torso | (0, −24) | 0° | lean 0°..12° |
| head | (0, −56) | 0° | tilt ±4° |
| arm-far | (−13, −50) | 0° | −40°..+60° |
| arm-near | (+13, −50) | 0° | −40°..+90° (swing to +50°) |
| tool | hand (0, +20 rel. arm) | +35° | fixed to the hand |

## Pose library

| Pose | Body | Face | Tool |
|---|---|---|---|
| `idle` | breathing: chest ±1.5px @ 2.4s sine; arms 0° | eyes open, smile | rests at side |
| `walk` | legs ±26° opposite phase; root bob 2px; torso lean 4° | gaze forward | held, counter-swing 50% |
| `till` | wide stance (7px); torso lean 10°; arm-near swing −28°→+50° in 240ms | focused, mouth closed | hoe strikes down |
| `water` | lean 6°; arm-near swing, can tilted −35° | smile | can pours |
| `harvest` | lean 8°; quick double swing; squash 6% on pop | smile, eyes up | sickle sweeps |

## Walk cycle / contacts

- Stride: `STRIDE_PX = 26` root travel per half cycle; leg swing is
  `sin(walkPhase) * 26°`, far leg offset by π.
- Planted foot: while a leg is in its contact half-cycle its foot's
  world x is constant because root travel per half cycle equals the
  stride length. Root bob is `|sin(phase)| * 2px`.
- Loop: phase 0 and phase 2π produce identical frames by construction
  (sin/cos), so the cycle has no first/last hitch.

## Determinism

Animation state is a pure function of (pose, nowMs, seeded rng).
No `Math.random` / `Date.now` in the render path: particles are
spawned with an explicit seed at action time; ambient sway is a sine
of absolute time. The same frame always draws the same farmer.

## Rig QA (run before screenshots)

1. Bind/rest round trip: idle pose at t=0 and t=2400ms identical.
2. Joint extremes: arm-near at −40° and +90° — check the shoulder seam
   (torso overlaps the arm root by 8px; no background shows through).
3. Walk loop boundary: phase 0 vs 2π frames pixel-identical.
4. Foot plant: during contact the planted foot's world x does not move
   (checked by the stride math; verified visually in `?shot=rig`).
5. Tool attachment: hoe/can/sickle stay glued to the hand through the
   full swing (hand point is the tool origin).
6. Hat seam: brim overlaps the head by 4px at every head tilt.
7. QA render: `?shot=rig` stages idle / walk / till / water / harvest
   in one frame for visual inspection (not a submitted screenshot).
