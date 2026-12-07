# C2X-Notbremswarnung

**Simulation einer kooperativen Notbremswarnung mittels Vehicle-to-Vehicle-Kommunikation (V2V).**

C2X Lab is a browser-based educational simulator, built for a university project at FH Frankfurt. Vehicle **A** performs emergency braking and broadcasts CAM- and DENM-inspired radio messages. Each receiving vehicle (B, C, D, …) independently filters those messages for relevance. It then computes an acceleration-aware time-to-collision (TTC) from its own motion and the data it received, and derives a graded driver warning.

**Live version:** https://moussa-bit101.github.io/C2X-Notbremswarnung/

> Academic project model — not a certified driver-assistance or live collision-avoidance system.

---

## Features

- Sender vehicle A (the only emergency-event broadcaster) and any number of receiving vehicles
- Traffic in both driving directions, an adjacent lane and a parallel road
- Adjustable speeds, initial positions/distances, braking strength, reaction time and vehicle length
- Emergency-braking detection (threshold, default −4 m/s²) with event creation, repetition and termination
- Separate **CAM** (periodic vehicle state) and **DENM** (event) messages, broadcast to every receiver in radio range
- Configurable radio range, delay, jitter, packet loss and a reproducible random seed
- Relevance filter per receiver (road, direction, ahead/behind, lane)
- Acceleration-aware TTC, including vehicles coming to a stop, plus a constant-speed TTC for comparison
- Continuous re-assessment, warning levels (Information / Caution / Brake now / Immediate risk / Collision) with flicker protection
- Manual or simulated driver responses, collision detection
- Live road view with draggable cars, receiver table, decision inspector with substituted TTC equation, filterable event log, optional warning sounds
- 15 predefined scenarios

The UI clearly separates what **A transmits** (position, road, lane, heading, speed, acceleration, length) from what each **receiver computes locally** (relevance, gap, TTC, warning). See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

---

## Project structure

```
C2X-Notbremswarnung/
├── index.html                  Entry page (used by GitHub Pages and local servers)
├── offline.html                Single-file version: open directly by double-click
├── css/
│   └── style.css               All styles (unchanged from the original)
├── js/
│   └── app.js                  Complete simulator: simulation engine + UI (unchanged from the original)
├── docs/
│   ├── ARCHITECTURE.md         Where each part of the model lives in js/app.js
│   ├── MIGRATION-REPORT.md     What was transferred / changed during migration
│   └── TEST-REPORT.md          Comparison of original vs. migrated version
├── tests/
│   ├── integrity.test.mjs      Node test: code is byte-identical to the original
│   └── behaviour-harness.js    Browser test: deterministic run of all scenarios
├── tools/
│   └── build-offline.mjs       Regenerates offline.html from css/ and js/
├── THIRD_PARTY_LICENSES.md
├── .nojekyll
└── .gitignore
```

No frameworks, package managers or build steps are needed to run the simulator. It is plain HTML, CSS and JavaScript. (The JavaScript file is the original production build; it contains the small Preact UI library and Lucide icons already bundled in.)

---

## Running locally

### Option A: double-click (no installation)

Open **`offline.html`** in Chrome, Edge or Firefox. That's it.

> `index.html` cannot be opened by double-click: browsers block JavaScript modules on `file://` pages for security reasons. `offline.html` contains the same code inlined in one file, so it works without a server.

### Option B: VS Code + Live Server

1. Open the project folder in VS Code (`File → Open Folder…`).
2. Install the extension **Live Server** (by Ritwick Dey).
3. Right-click `index.html` → **Open with Live Server**.
4. The simulator opens at `http://127.0.0.1:5500/`.

### Option C: any simple web server

From the project folder, run one of:

```bash
python -m http.server 8000        # Python 3
npx serve .                       # Node.js
```

Then open http://localhost:8000/.

---

## Tests

```bash
node --test tests/*.test.mjs
```

This checks that `js/app.js` and `css/style.css` are byte-identical to the version captured from the original hosted site. It also checks that `index.html` uses only relative local paths, and that `offline.html` embeds the same code.

For a behavioural check, open any copy of the simulator, paste `tests/behaviour-harness.js` into the browser console and run `await c2xRunAll()`. It drives the real UI through all 15 scenarios and several interactions using the deterministic **Step 0.1s** button, and returns a digest. Identical digests mean identical results. The original and migrated versions both give `661f0fa91f1aba2871da12e65fab232ad7ee1c14d70cc3a729c80195d94f4e1c` (see [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md)).

---

## Deployment (GitHub Pages)

The site is published from the `main` branch, root folder (`Settings → Pages → Deploy from a branch → main / (root)`). Every push to `main` updates the live version within about a minute. `.nojekyll` tells GitHub to serve the files as they are.

If you change `css/style.css` or `js/app.js`, run `node tools/build-offline.mjs` to refresh `offline.html`. Then update the expected hashes in `tests/integrity.test.mjs` and describe the change in your commit message.

---

## AI-use disclosure

- The simulator was developed with the help of **ChatGPT (OpenAI)** and was originally hosted on ChatGPT's site hosting (`*.chatgpt.site`).
- The migration to this repository and GitHub Pages was carried out with the help of **Claude (Anthropic)**. That covered retrieving the published files, setting up the project structure, writing the documentation and tests, and comparing the two versions. The simulator code itself was not modified.

*Please extend this section to match your university's disclosure requirements (e.g. which parts you designed, specified or reviewed yourself).*

## Licenses

The bundled third-party libraries (Preact, MIT; Lucide icons, ISC) are listed with their license texts in [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md).
