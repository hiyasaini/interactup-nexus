import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => {
  window.__log = [];
  const t0 = () => window.__clickAt ?? 0;
  document.addEventListener("click", () => { window.__clickAt = performance.now(); window.__log.push(["click", 0]); }, true);
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (window.__clickAt) window.__log.push(["longtask", Math.round(e.startTime - t0()), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: false });
  const raf = () => { if (window.__clickAt) window.__log.push(["raf", Math.round(performance.now() - t0())]); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
  const ps = history.pushState; history.pushState = function (...a) { window.__log.push(["pushState", Math.round(performance.now() - t0())]); return ps.apply(this, a); };
});
await p.goto("http://localhost:3200/?render=3d", { waitUntil: "load" });
await p.waitForTimeout(2500);
await p.locator("header nav[aria-label=Main]").getByRole("link", { name: "About" }).click();
await p.waitForURL(/\/about/); await p.locator("h1").waitFor(); await p.waitForTimeout(300);
console.log(JSON.stringify(await p.evaluate(() => window.__log.slice(0, 40))));
await b.close();
