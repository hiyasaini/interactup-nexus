// Layout audit: viewport + full-page screenshots and overflow checks at several widths.
// Usage: node tests/layout-audit.mjs "<w1,w2,...>" <route> [<route>...]   (skips the intro; 3D on)
import { chromium } from "playwright";
const [widths, ...routes] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const problems = [];
for (const w of widths.split(",").map(Number)) {
  const h = w >= 1900 ? 1080 : w >= 1400 ? 900 : w >= 1000 ? 768 : w >= 700 ? 1024 : 844;
  for (const r of routes) {
    const ctx = await b.newContext({ viewport: { width: w, height: h } });
    await ctx.addInitScript(() => { try { sessionStorage.setItem("nexus:intro", "1"); } catch {} });
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message));
    p.on("console", (m) => { if (m.type() === "error" && !/interactup\.in|_next\/image|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.goto(`http://localhost:3200${r}${r.includes("?") ? "&" : "?"}render=3d`, { waitUntil: "load" });
    await p.waitForTimeout(2500);
    const name = (r === "/" ? "home" : r.slice(1).replace(/[/?=&]/g, "_")) + "_" + w;
    await p.screenshot({ path: `tests/screens/la_${name}_top.png` });
    const H = await p.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < H; y += 600) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(90); }
    await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(1200);
    await p.screenshot({ path: `tests/screens/la_${name}_full.png`, fullPage: true });
    const res = await p.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const out = { hscroll: document.documentElement.scrollWidth > vw + 1, outside: [] };
      for (const el of document.querySelectorAll("main *")) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden" || +cs.opacity === 0) continue;
        const rc = el.getBoundingClientRect();
        if (rc.width === 0 || rc.height === 0) continue;
        if (rc.right > vw + 1 || rc.left < -1) {
          // ignore elements inside an ancestor that clips them (overflow hidden/clip)
          let a = el.parentElement, clipped = false;
          while (a && a !== document.body) { const o = getComputedStyle(a).overflowX; if (o === "hidden" || o === "clip" || o === "auto" || o === "scroll") { const ar = a.getBoundingClientRect(); if (ar.right <= vw + 1 && ar.left >= -1) { clipped = true; break; } } a = a.parentElement; }
          if (!clipped) out.outside.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} [${Math.round(rc.left)}→${Math.round(rc.right)}]`);
        }
      }
      out.outside = out.outside.slice(0, 6);
      return out;
    });
    if (res.hscroll || res.outside.length || errs.length) problems.push({ page: name, ...res, errs: errs.slice(0, 3) });
    await ctx.close();
  }
}
console.log(problems.length ? JSON.stringify(problems, null, 1) : "no overflow problems");
await b.close();
