// Measures click → new page usable: URL change, new <h1> in the DOM, and the page fully opaque.
// Usage: node tests/nav-timing.mjs [cpuSlowdown=1]
import { chromium } from "playwright";
const slow = +(process.argv[2] ?? 1);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { sessionStorage.setItem("nexus:render", "2d"); } catch {} });
const p = await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
if (slow > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: slow });
await p.goto("http://localhost:3200/about", { waitUntil: "load" });
await p.waitForTimeout(2500);
const hops = [["Experience", "Voice Studio", "/voice"], ["Grow", "People Network", "/people"], ["Discover", "Impact Museum", "/impact"], ["Grow", "Build Lab", "/build"], ["Grow", "Learning Nodes", "/mind"], ["Opportunities", "Opportunity Radar", "/opportunities"]];
const rows = [];
for (const [group, link, path] of hops) {
  await p.getByRole("button", { name: group, exact: true }).click();
  await p.waitForTimeout(400); // the visitor reads the menu; prefetch may happen here
  await p.evaluate((label) => { window.__clickNav = () => [...document.querySelectorAll("[data-menu] a")].find((a) => a.textContent.includes(label))?.click(); }, link);
  const prevH1 = await p.evaluate(() => document.querySelector("main h1")?.textContent ?? "");
  const t = await p.evaluate(({ prevH1 }) => new Promise((res) => {
    const out = {};
    const t0 = performance.now();
    const tick = () => {
      const now = performance.now() - t0;
      const h1 = document.querySelector("main h1");
      if (!out.h1 && h1 && h1.textContent !== prevH1) out.h1 = Math.round(now);
      if (out.h1 && !out.opaque) {
        let el = h1, op = 1;
        while (el) { op *= +getComputedStyle(el).opacity; el = el.parentElement; }
        if (op > 0.95) out.opaque = Math.round(now);
      }
      if ((out.h1 && out.opaque) || now > 8000) res(out); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.__clickNav();
  }), { prevH1 }).catch(() => null);
  rows.push(`${path.padEnd(15)} h1 in DOM ${String(t?.h1).padStart(5)} ms · page fully visible ${String(t?.opaque).padStart(5)} ms`);
  await p.waitForURL("**" + path); await p.waitForTimeout(1200);
  void link;
}
console.log(`CPU ×${slow}\n` + rows.join("\n"));
await b.close();
