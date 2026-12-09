// Proves 02-sw.js works: serves a tiny site on localhost, installs the worker in Chromium,
// goes offline, reloads, and checks the shell, menu and cached availability still load.
// Run: node knowledge/mobile-pwa-engineer/examples/02-sw-offline-test.cjs   (uses the preinstalled Playwright)
const assert = require("node:assert/strict");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

let menuVersion = "2026-12-09.1";
const pages = {
  "/": ["text/html", `<!doctype html><html lang="en"><title>Menu</title><h1>Menu</h1><ul id="items"></ul><p id="avail"></p><script src="/app.js"></script></html>`],
  "/app.js": ["text/javascript", `
    window.menuUpdates = [];
    navigator.serviceWorker.addEventListener("message", (e) => window.menuUpdates.push(e.data));
    navigator.serviceWorker.register("/sw.js");
    (async () => {
      const menu = await (await fetch("/data/menu.json")).json();
      document.getElementById("items").innerHTML = menu.items.map((i) => "<li>" + i.name + "</li>").join("");
      const r = await fetch("/api/availability");
      const a = await r.json();
      document.getElementById("avail").textContent = "sold out: " + a.soldOut.join(",") + (r.headers.get("x-mcs-from-cache") ? " (cached)" : "");
      window.ready = true;
    })();`],
  "/sw.js": ["text/javascript", fs.readFileSync(path.join(__dirname, "02-sw.js"), "utf8")],
};
const server = http.createServer((req, res) => {
  const p = new URL(req.url, "http://x").pathname;
  if (p === "/data/menu.json") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ menuVersion, items: [{ name: "Cafecito" }, { name: "Cortadito" }] })); }
  if (p === "/api/availability") { res.writeHead(200, { "content-type": "application/json" }); return res.end(JSON.stringify({ soldOut: ["guava-pastelito"] })); }
  const hit = pages[p];
  if (!hit) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": hit[0], "cache-control": "no-cache" });
  res.end(hit[1]);
});

(async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const origin = `http://localhost:${server.address().port}`; // localhost is a secure context
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(origin);
    await page.waitForFunction(() => window.ready && navigator.serviceWorker.controller);
    await page.reload(); // second load goes through the worker and fills the runtime caches
    await page.waitForFunction(() => window.ready);
    const cacheNames = await page.evaluate(() => caches.keys());
    for (const n of ["menu-v1", "availability-v1"]) assert.ok(cacheNames.includes(n), `cache ${n} exists`);

    // A new menu version on the server → SWR serves the cached one and tells the page.
    menuVersion = "2026-12-09.2";
    await page.reload();
    await page.waitForFunction(() => window.menuUpdates.some((m) => m.type === "MENU_UPDATED"), null, { timeout: 5000 });

    await context.setOffline(true);
    await page.reload();
    await page.waitForFunction(() => window.ready);
    assert.equal(await page.locator("h1").textContent(), "Menu", "shell loads offline");
    assert.deepEqual(await page.locator("#items li").allTextContents(), ["Cafecito", "Cortadito"], "menu loads offline");
    assert.equal(await page.locator("#avail").textContent(), "sold out: guava-pastelito (cached)", "availability falls back to cache and says so");
    console.log("02-sw-offline-test: OK");
  } finally {
    await browser.close();
    server.close();
  }
})().catch((e) => { console.error(e); process.exit(1); });
