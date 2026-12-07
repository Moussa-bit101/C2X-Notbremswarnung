// Integrity test: confirms that the simulator code in this repository is
// byte-identical to the version that was served by the original
// ChatGPT-hosted site (captured 2026-12-07), and that offline.html embeds
// exactly the same code.
//
// Run from the project root (Node 18+, no dependencies):
//   node --test tests/*.test.mjs
//
// If you intentionally change css/style.css or js/app.js later, update the
// expected hashes below in the same commit and explain the change.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const sha = (s) => createHash("sha256").update(s).digest("hex");

const ORIGINAL = {
  "js/app.js": "7e50650abf8a4009bd90f6cd559178e825e3df87c3faefb19e699287a5f49fcf",
  "css/style.css": "1c84ee954a9bd31d8c72d2d6496131e730c3195bb7d7f30727e064194e1da1e0",
};

for (const [file, expected] of Object.entries(ORIGINAL)) {
  test(`${file} is identical to the original hosted version`, () => {
    assert.equal(sha(readFileSync(file)), expected);
  });
}

test("index.html loads only local assets via relative paths", () => {
  const html = readFileSync("index.html", "utf8");
  assert.match(html, /src="\.\/js\/app\.js"/);
  assert.match(html, /href="\.\/css\/style\.css"/);
  assert.doesNotMatch(html, /chatgpt|openai|cdn-cgi|https?:\/\//i);
});

test("offline.html embeds the unmodified CSS and JS", () => {
  const html = readFileSync("offline.html", "utf8");
  const css = readFileSync("css/style.css", "utf8");
  const js = readFileSync("js/app.js", "utf8");
  assert.ok(html.includes(`<style>\n${css}</style>`), "CSS differs");
  assert.ok(html.includes(`<script type="module">\n${js}</script>`), "JS differs");
});

test("no external network dependencies in the application code", () => {
  const js = readFileSync("js/app.js", "utf8");
  const css = readFileSync("css/style.css", "utf8");
  // The only URLs in the bundle are XML namespace identifiers used by Preact.
  const urls = new Set(js.match(/https?:\/\/[^"'`\s)]+/g) ?? []);
  for (const u of urls) {
    assert.match(u, /^http:\/\/www\.w3\.org\//, `unexpected URL ${u}`);
  }
  assert.doesNotMatch(css, /url\(|@import/);
  assert.doesNotMatch(js, /\bimport\s*\(|^\s*import\s/m);
});
