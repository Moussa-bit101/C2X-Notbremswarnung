// Deterministic behaviour harness for the C2X simulator.
//
// Paste this file into the browser console on ANY copy of the simulator
// (original hosted version, GitHub Pages, local server, offline.html) and run:
//
//   await c2xRunAll()          // returns { digest, results }
//
// It drives the real user interface only (select boxes, buttons, inputs) and
// advances time with the "Step 0.1s" button, which is deterministic (fixed
// random seed, fixed 0.05 s physics ticks). Identical digests on two copies
// mean identical visible results for every scenario and interaction below.

(() => {
  // Yield to the event loop without timers (background tabs throttle
  // setTimeout). Preact re-renders in microtasks, so a few yields suffice.
  const yieldOnce = () => new Promise((r) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => r();
    ch.port2.postMessage(0);
  });
  const wait = async (ms = 0) => { for (let i = 0; i < 2 + Math.ceil(ms / 5); i++) await yieldOnce(); };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const btn = (text) => $$("button").find((b) => b.textContent.trim().startsWith(text));
  const text = (s) => ($(s) ? $(s).innerText.replace(/\s+/g, " ").trim() : null);

  async function click(el) {
    if (!el) throw new Error("button not found");
    el.click();
    await wait(5);
  }
  async function setSelect(sel, value) {
    sel.value = value;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    await wait(10);
  }
  async function setNumberField(labelText, value, scope = document) {
    const label = [...scope.querySelectorAll("label.field")].find((l) =>
      l.querySelector(".field-head")?.textContent.trim().startsWith(labelText));
    if (!label) throw new Error(`field ${labelText} not found`);
    const input = label.querySelector("input");
    input.value = String(value);
    input.dispatchEvent(new Event("change", { bubbles: true }));
    await wait(10);
  }
  async function step(n) {
    for (let i = 0; i < n; i++) await click(btn("Step 0.1s"));
    await wait(30);
  }
  async function loadScenario(id) {
    await setSelect($(".scenario-select select"), id);
  }

  function capture(label) {
    return {
      label,
      clock: text(".clock b"),
      carA: text(".car-a-card"),
      fleet: text(".fleet-list"),
      table: text(".receiver-table tbody"),
      footer: text(".map-footer"),
      inspector: text(".inspector"),
      mapCars: $$(".map-car").map((c) => `${c.className}|${c.style.left}|${c.style.top}|${c.innerText.replace(/\s+/g, " ")}`),
      log: $$(".event-stream .log-line").map((l) => l.innerText.replace(/\s+/g, " ")).slice(0, 60),
    };
  }

  async function c2xRunAll() {
    const results = [];
    const scenarioIds = [...$(".scenario-select select").options].map((o) => o.value);

    // 1. Every scenario: trigger A's emergency brake after 0.5 s, run 6 s.
    for (const id of scenarioIds) {
      await loadScenario(id);
      results.push(capture(`${id}:initial`));
      await step(5);
      await click(btn("TRIGGER HARD BRAKE"));
      await step(15);
      results.push(capture(`${id}:t=2.0`));
      await step(40);
      results.push(capture(`${id}:t=6.0`));
    }

    // 2. Add vehicles, adjust speed / initial distance, both directions.
    await loadScenario("danger");
    await click(btn("Add receiving car"));
    await click(btn("Add receiving car"));
    const insp = () => $(".inspector");
    await setNumberField("Position X", 40, insp());
    await setNumberField("Initial / current speed", 126, insp());
    await setSelect([...insp().querySelectorAll("label.field")].find((l) => l.textContent.startsWith("Lane / direction")).querySelector("select"), "west-1");
    await click([...$$(".fleet-item")].find((b) => b.textContent.includes("Car B")));
    await setNumberField("Position X", 95, insp());
    results.push(capture("fleet:configured"));
    await step(3);
    await click(btn("TRIGGER HARD BRAKE"));
    await step(25);
    results.push(capture("fleet:t=2.8"));

    // 3. Receiver brakes, releases; A releases.
    await click(btn("Brake car B"));
    await step(10);
    results.push(capture("fleet:B braking"));
    await click(btn("Release brake"));
    await click(btn("Release A's brake"));
    await step(10);
    results.push(capture("fleet:released"));

    // 4. Advanced settings: packet loss, delay, seed; car A starting state.
    await loadScenario("danger");
    await click(btn("Advanced settings"));
    const adv = $(".advanced-panel");
    await setNumberField("Packet loss", 0.4, adv);
    await setNumberField("Base packet delay", 0.5, adv);
    await setNumberField("Random seed", 4242, adv);
    $("details.a-config").open = true;
    await setNumberField("Speed", 90, $("details.a-config"));
    results.push(capture("advanced:configured"));
    await step(4);
    await click(btn("TRIGGER HARD BRAKE"));
    await step(50);
    results.push(capture("advanced:t=5.4"));
    await click(btn("Advanced settings"));

    // 5. Math panel, log filters, view scale, mute toggle, remove car.
    await click(btn("Show substituted TTC equation"));
    results.push({ label: "math", math: text(".math-panel") });
    await click(btn("Show substituted TTC equation"));
    const [carFilter, catFilter] = $$(".log-filters select");
    await setSelect(carFilter, "B");
    await setSelect(catFilter, "warning");
    results.push({ label: "log-filtered", log: capture("x").log });
    await setSelect(carFilter, "all");
    await setSelect(catFilter, "all");
    await click($$(".map-tools button")[0]);
    results.push(capture("view-600m"));
    await click($$(".map-tools button")[0]);
    await click($$(".map-tools button")[0]);
    await click($(".audio-toggle"));
    results.push({ label: "audio", audio: text(".audio-toggle") });
    await click($(".audio-toggle"));
    await click($(".delete-button"));
    results.push(capture("removed-B"));
    await click(btn("Reset"));
    results.push(capture("reset"));

    const json = JSON.stringify(results);
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(json));
    const digest = [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, "0")).join("");
    return { digest, captures: results.length, results };
  }

  window.c2xRunAll = c2xRunAll;
})();
