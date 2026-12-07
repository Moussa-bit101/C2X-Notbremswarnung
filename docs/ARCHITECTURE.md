# Architecture: where the model lives in `js/app.js`

`js/app.js` is the **original production build** of the simulator. It was compiled and minified from a Preact project and is kept exactly as it was published, so that behaviour stays guaranteed identical. Minification shortened variable and function names, but the structure, numbers and text are intact. This document maps the parts of the model to the (short) identifiers in the file, so the code can be read, explained and reviewed.

Use your editor's search (`Ctrl+F`) for the identifiers below. In VS Code, *Format Document* (`Shift+Alt+F`) makes the file readable without changing its behaviour. Don't save the reformatted version unless you also update the hashes in `tests/integrity.test.mjs`.

The file has three parts, in this order:

1. **Preact runtime** (first ~14 KB): the UI library (rendering, hooks). Not project code.
2. **Lucide icons** (the blocks starting with `@license lucide-preact`): SVG icon definitions.
3. **Simulator** (from `const xn=k("Zap"…` to the end): the project's own code, described below.

## Mapping to the suggested module structure

The migration brief suggested files such as `vehicle.js`, `cam.js`, `ttc.js`. Those responsibilities exist in the code as follows:

| Suggested module | Responsibility | Where in `js/app.js` |
|---|---|---|
| `simulation.js` | Simulation state, fixed 0.05 s time step, scheduling | `class gt` — `advance()`, `tick()`, `snapshot()` |
| `vehicle.js` | Vehicle model, kinematics, collisions | `De()` (vehicle factory), `ie()` (motion with stop), `Q()` (heading → direction), `gt.physics()` |
| `cam.js` | Periodic vehicle-state messages | `gt.broadcast("CAM")`, called every `camInterval` from `tick()` |
| `denm.js` | Emergency event: detection, new / repeat / terminated | `gt.triggerA()`, `gt.releaseA()`, `gt.broadcast("DENM", status)`, event tracking in `gt.deliver()` |
| (broadcast channel) | Radio range, delay, jitter, packet loss, seeded randomness | `gt.broadcast()` (range check with `ut()` lateral offsets), `gt.random()` (xorshift, seed), `gt.deliver()` |
| `relevance-filter.js` | Is A relevant for this receiver? | first half of `gt.makeDecision()` |
| `ttc.js` | Acceleration-aware time to collision | `Sn()`; gap `In()`; extrapolation of A's state `Mn()` |
| `warning-system.js` | Warning levels, texts, hysteresis | `En()` (TTC → level), `ce()` (texts), `_e` (severity order), second half of `gt.makeDecision()` |
| `main.js` | User interface | `function Nn()` (root component), field components `j`, `re`, `ne`, render call `Gt(n(Nn,{}),…)` at the end |

## What A transmits vs. what receivers compute

**Transmitted by A**: `pt(vehicle)` builds the state payload. It contains only `x, roadId, laneId, heading, speed, acceleration, length`. `gt.broadcast()` wraps it in a message with `messageId, messageType (CAM|DENM), senderId, generatedAt, stateMeasuredAt, validUntil` and, for DENM, `eventId, detectedAt, eventStatus (new|updated|repeat|terminated)`.

**Computed locally by each receiver**: `gt.makeDecision(receiver, previousDecision)` uses only that receiver's own vehicle state plus its `knowledge` record. That record holds the latest accepted state of A and the tracked event, and is filled exclusively by `gt.deliver()`. The result `_t()` holds relevance, reason, gap, closing speed, simple TTC, acceleration-aware TTC, the quadratic coefficients (`q`, `b`, `c`, discriminant), braking / reaction / stopping distances, confidence (`fresh` / `stale` / `unusable`) and the warning.

## Key model details

**Default parameters** (`Cn`): CAM interval 0.5 s, DENM interval 0.8 s, radio range 300 m, delay 0.12 s, jitter 0.06 s, packet loss 0, seed 1701, emergency threshold −4 m/s², prediction horizon 30 s, re-evaluation interval 0.1 s, fresh state ≤ 1.2 s, usable state ≤ 5 s, uncertain-warning hold 1 s, warning reduction delay 0.8 s, safety margin 3 m, reaction time 1.1 s. All of them can be changed under *Advanced settings* (`$n` lists them with limits and hints).

**Message reception** (`gt.deliver()`): it rejects invalid or expired messages, exact duplicates (same `messageId`) and out-of-order states. Repeated DENMs update one tracked incident instead of creating new ones.

**Relevance filter** (`gt.makeDecision()`): A is *irrelevant* if it is on a different road, travelling in the opposite direction (heading difference > 30°), behind the receiver, or in another lane. Otherwise it is *relevant*.

**TTC** (`Sn(gap, vA, vB, aA, aB, horizon)`): it solves `gap(t) = c + b·t + q·t²` with `q = ½(aA − aB)`, `b = vA − vB`, `c = gap`. It does this piecewise, up to 4 motion segments, re-solving whenever one vehicle comes to a stop, so negative acceleration never reverses a car. It returns the earliest contact time within the horizon, or `null`.

**Warning levels** (`En`): TTC > 10 s or no contact → *Information*; > 6 s → *Caution*; > 4 s → *Brake now*; otherwise → *Immediate risk*. A real contact gives *Collision*. Increases take effect immediately. Decreases are held for `reductionDelay` to avoid flicker. When data becomes unusable, the last high warning is held for `uncertainRetention`.

**Scenarios** (`be`): 15 predefined set-ups, from "01 · Same-lane danger" to "15 · Multiple warning bands".
