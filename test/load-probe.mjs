// Cold-load cost per route: first paint, largest paint, h1 fully visible, main-thread blocking in the first 6 s.
// Usage: BASE_URL=http://localhost:3200 node tests/load-probe.mjs [3d|2d] [cpu=1]
import { chromium } from "playwright";
const mode = process.argv[2] ?? "3d", cpu = +(process.argv[3] ?? 1);
const BASE = process.env.BASE_URL || "http://localhost:3200";
const routes = ["/", "/about", "/leadership", "/mind", "/partners", "/voice", "/impact", "/build", "/people", "/opportunities", "/immersion", "/explore"];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const r of routes) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript((m) => { try { sessionStorage.setItem("nexus:render", m); localStorage.setItem("nexus:intro-seen", "1"); } catch {}
    window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
    window.__lcp = 0; new PerformanceObserver((l) => l.getEntries().forEach((e) => (window.__lcp = Math.round(e.startTime)))).observe({ type: "largest-contentful-paint", buffered: true });
    window.__op = 0; const t = () => { const h = document.querySelector("main h1"); if (h) { let el = h, o = 1; while (el) { o *= +getComputedStyle(el).opacity; el = el.parentElement; } if (o > 0.95) { window.__op = Math.round(performance.now()); return; } } requestAnimationFrame(t); }; requestAnimationFrame(t);
  }, mode);
  const p = await ctx.newPage();
  if (cpu > 1) await (await ctx.newCDPSession(p)).send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await p.goto(BASE + r + (r === "/" ? "?intro=skip" : ""), { waitUntil: "load" });
  await p.waitForTimeout(6000);
  const o = await p.evaluate(() => ({ fcp: Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? 0), lcp: window.__lcp, h1: window.__op, tbt: window.__lt.reduce((s, [, d]) => s + Math.max(0, d - 50), 0), worst: Math.max(0, ...window.__lt.map((x) => x[1])), js: Math.round(performance.getEntriesByType("resource").filter((e) => e.initiatorType === "script").reduce((s, e) => s + e.transferSize, 0) / 1024) }));
  console.log(r.padEnd(15), JSON.stringify(o));
  await ctx.close();
}
await b.close();
