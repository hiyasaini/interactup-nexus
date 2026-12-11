// Freeze-frames of the homepage opening at each story beat, then live interaction.
// Usage: node tests/intro-shot.mjs <width> <render:3d|2d>
import { chromium } from "playwright";
const [w = "1440", render = "3d"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=user-gesture-required"] });
const errs = [];
const page = async () => { const p = await b.newPage({ viewport: { width: +w, height: +w < 800 ? 844 : 900 } }); p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); return p; };
for (const at of [0.4, 1.2, 2.4, 3.6, 5.6, 7.2, 8.9, 10.5, 12.2]) {
  const p = await page();
  await p.goto(`http://localhost:3200/?render=${render}&intro-at=${at}`, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("section canvas"); await p.waitForTimeout(render === "3d" ? 3500 : 1200);
  await p.screenshot({ path: `tests/screens/intro_${w}_${render}_t${at}.png` });
  await p.close();
}
const p = await page();
await p.goto(`http://localhost:3200/?render=${render}`, { waitUntil: "domcontentloaded" });
await p.waitForSelector('section[data-intro="gate"], section[data-stage="6"]', { timeout: 90000 });
if (await p.$('section[data-intro="gate"]')) { await p.screenshot({ path: `tests/screens/intro_${w}_${render}_gate.png` }); await p.getByRole("button", { name: "Enter silently" }).click(); }
await p.waitForSelector('section[data-stage="6"]', { timeout: 120000 });
await p.waitForTimeout(1500);
await p.mouse.move(+w * 0.68, 360); await p.waitForTimeout(800); await p.mouse.click(+w * 0.68, 360); await p.waitForTimeout(900);
await p.screenshot({ path: `tests/screens/intro_${w}_${render}_click.png` });
await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(2500);
await p.screenshot({ path: `tests/screens/intro_${w}_${render}_scroll.png` });
console.log("errors:", errs.length ? errs.slice(0, 5) : "none");
await b.close();
