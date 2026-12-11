// Measures long tasks on the homepage under 4x CPU throttling (mobile viewport).
import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [label, reduced] of [["animated", false], ["static", true]]) {
  const ctx = await b.newContext({ viewport: { width: 412, height: 823 }, reducedMotion: reduced ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await p.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true }); });
  await p.goto("http://localhost:3200/", { waitUntil: "load" });
  await p.waitForTimeout(9000);
  const lt = await p.evaluate(() => window.__lt);
  const tbt = lt.reduce((s, [, d]) => s + Math.max(0, d - 50), 0);
  console.log(label, "tasks", lt.length, "blocking", tbt, "ms", JSON.stringify(lt.slice(0, 14)));
  await ctx.close();
}
await b.close();
