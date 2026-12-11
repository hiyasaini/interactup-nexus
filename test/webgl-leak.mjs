// Walks through every 3D route by client-side navigation (twice) and checks that WebGL contexts
// are released: live contexts stay bounded, the browser never warns about too many contexts,
// and the JS heap does not keep growing.  Usage: CHROME_PATH=... node tests/webgl-leak.mjs
import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3200";
const ROUTES = ["/explore", "/voice", "/people", "/mind", "/build", "/impact", "/streak", "/opportunities", "/partners", "/"];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--enable-precise-memory-info", "--js-flags=--expose-gc"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const warnings = [];
p.on("console", (m) => { if (/too many active webgl|context lost/i.test(m.text())) warnings.push(m.text()); });
await p.addInitScript(() => {
  window.__live = 0; window.__made = 0;
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...a) {
    const ctx = orig.call(this, type, ...a);
    if (ctx && /webgl/.test(type) && !this.__counted) {
      this.__counted = true; window.__made++; window.__live++;
      const ext = ctx.getExtension("WEBGL_lose_context");
      this.addEventListener("webglcontextlost", () => { window.__live--; });
    }
    return ctx;
  };
});
await p.goto(BASE + "/?render=3d&intro-at=12.2", { waitUntil: "load" });
await p.waitForTimeout(2500);
const heap = [];
for (let lap = 0; lap < 2; lap++) {
  for (const r of ROUTES) {
    const spa = await p.evaluate((r) => { const n = window.next?.router; if (!n) return false; n.push(r); return true; }, r);
    if (!spa) throw new Error("Next app router not exposed on window.next.router");
    await p.waitForURL((u) => new URL(u).pathname === r, { timeout: 15000 });
    await p.waitForTimeout(2200);
  }
  await p.evaluate(() => window.gc?.());
  await p.waitForTimeout(500);
  heap.push(await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1e6)));
}
const reloaded = await p.evaluate(() => performance.getEntriesByType("navigation")[0]?.name);
console.log("document loaded once at", reloaded);
const s = await p.evaluate(() => ({ made: window.__made, live: window.__live, canvases: document.querySelectorAll("canvas").length }));
console.log(`contexts created ${s.made}, still live ${s.live} (detector + current page), canvases in DOM ${s.canvases}`);
console.log(`JS heap after lap 1: ${heap[0]} MB, after lap 2: ${heap[1]} MB`);
console.log(`context warnings: ${warnings.length}`);
const ok = warnings.length === 0 && s.live <= 4 && heap[1] <= heap[0] * 1.25;
console.log(ok ? "PASS  WebGL contexts and memory are released between routes" : "FAIL  WebGL/memory not released");
await b.close();
process.exit(ok ? 0 : 1);
