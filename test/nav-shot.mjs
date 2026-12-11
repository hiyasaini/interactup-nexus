// Opens every header dropdown at a given viewport and reports its box vs the viewport.
import { chromium } from "playwright";
const [w = "1440", h = "900", route = "/"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.addInitScript(() => { try { sessionStorage.setItem("nexus:intro", "1"); } catch {} });
const p = await ctx.newPage();
await p.goto(`http://localhost:3200${route}`, { waitUntil: "load" });
await p.waitForTimeout(1500);
const groups = await p.$$eval("nav[aria-label=Main] button[aria-haspopup]", (els) => els.map((e) => e.textContent.trim()));
const out = [];
for (const g of groups) {
  await p.getByRole("button", { name: g, exact: true }).click();
  await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const m = document.querySelector("[data-menu]") || document.querySelector("nav[aria-label=Main] .menu-path"); if (!m) return null; const b = m.getBoundingClientRect(); return { top: Math.round(b.top), left: Math.round(b.left), right: Math.round(b.right), bottom: Math.round(b.bottom), vw: innerWidth, vh: innerHeight, scrollH: m.scrollHeight, clientH: m.clientHeight }; });
  const ok = r && r.top >= 0 && r.left >= 0 && r.right <= r.vw && r.bottom <= r.vh;
  out.push(`${g}: ${ok ? "OK" : "OUT"} ${JSON.stringify(r)}`);
  await p.screenshot({ path: `tests/screens/nav_${w}_${g}.png` });
  await p.keyboard.press("Escape"); await p.waitForTimeout(200);
}
console.log(w + "x" + h, "\n" + out.join("\n"));
await b.close();
