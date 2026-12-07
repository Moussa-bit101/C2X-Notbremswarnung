# Test report: original vs. migrated simulator

**Date:** 7 December 2026
**Result: PASSED.** The migrated simulator is identical to the original in code, appearance and behaviour.

## Environments

| Label | URL / location | Browser |
|---|---|---|
| Original | `https://c2x-notbremswarnung-lab.headyhutch33.chatgpt.site/` | Chrome (Windows), Claude desktop browser pane |
| Pages | `https://moussa-bit101.github.io/C2X-Notbremswarnung/` | same browser as Original |
| Local server | `python -m http.server` serving the repository | Google Chrome (Linux, headless) |
| Offline file | `offline.html` opened via `file://` | Google Chrome (Linux, headless) |

## 1. Code integrity

| Check | Original | Pages | Local / offline |
|---|---|---|---|
| `js/app.js` SHA-256 | `7e50650a…f5f49fcf` | identical | identical |
| `css/style.css` SHA-256 | `1c84ee95…4e1da1e0` | identical | identical |
| CSS + JS embedded in `offline.html` | — | identical | identical |

`node --test tests/*.test.mjs`: **5 / 5 passed** (hashes, relative paths, offline build, no external network dependencies).

## 2. Deterministic behaviour comparison

`tests/behaviour-harness.js` was run unchanged on every copy. It uses only the visible UI, advances time with **Step 0.1s** (fixed 0.05 s ticks, fixed random seed), and records 57 snapshots. Each snapshot holds the simulation clock, Car A panel, receiver list, receiver table, packet counters, full inspector panel (warning card, TTC, measurements, decision steps, stopping distances, car settings), every car's position and CSS state on the road, and the event log.

Covered with identical parameters:

- **All 15 scenarios**: initial state; A's emergency brake triggered at t = 0.5 s; snapshots at t = 2.0 s and t = 6.0 s. This covers same lane, several receivers, simulated driver response (successful / insufficient), opposite direction, parallel road, adjacent lane, receiver ahead, initially slower, repeated DENMs, delay & packet loss, out of range, stationary A, receiver release, multiple warning bands.
- **Adding vehicles**: two receivers added. One was set to position 40 m, 126 km/h, west lane (opposite direction), and B was moved to 95 m. Then braking, B's manual brake and release, and A's brake release.
- **Advanced settings**: packet loss 0.4, delay 0.5 s, seed 4242, A's speed changed to 90 km/h.
- **UI functions**: substituted TTC equation panel, event-log filters (car / category), map view scale 300 → 600 → 900 → 300 m, sound toggle, removing a receiver, Reset.

| Copy | Snapshots | Digest |
|---|---|---|
| Original | 57 | `661f0fa91f1aba2871da12e65fab232ad7ee1c14d70cc3a729c80195d94f4e1c` |
| GitHub Pages | 57 | `661f0fa91f1aba2871da12e65fab232ad7ee1c14d70cc3a729c80195d94f4e1c` |
| Local server | 57 | `661f0fa91f1aba2871da12e65fab232ad7ee1c14d70cc3a729c80195d94f4e1c` |
| `offline.html` | 57 | `661f0fa91f1aba2871da12e65fab232ad7ee1c14d70cc3a729c80195d94f4e1c` |

Identical digests mean every recorded value is identical. That includes vehicle movements, CAM/DENM counts and log entries, relevance decisions, TTC values, warning levels and collisions.

Example values from the shared results (scenario 01, A brakes at 0.5 s): at t = 2.0 s, B has received event E1 and rates it *relevant*. The gap is 26.3 m, TTC 1.41 s, warning IMMEDIATE RISK, and 6 packets were sent / received. At t ≈ 3.45 s B collides with A (warning COLLISION).

## 3. Visual appearance

Screenshots of the initial screen of the Original and of Pages were taken in the same browser at the same size (800 × 609). A pixel comparison gives a **maximum channel difference of 0** over all 487,200 pixels: the images are identical.

## 4. Real-time mode, reload, console, assets

| Check | Result |
|---|---|
| Start simulation (1×): clock after 3 s | 3.0 s, status "SIMULATION RUNNING", packets flowing |
| Pause | clock stays constant |
| Speed 4× | ≈ 4 × faster time progression |
| Page reload | clean restart at 0.0 s, all controls work (same as original: no state is stored) |
| Browser console errors | none (Pages, local server, offline file) |
| Missing assets / failed requests | none: `js/app.js` 200, `css/style.css` 200 |
| Requests to other hosts | none |

## 5. Notes

- Real-time mode uses `requestAnimationFrame`. Like every browser animation, it pauses while the tab is in the background. This is unchanged from the original.
- Warning sounds use the Web Audio API and are muted by default (unchanged).
