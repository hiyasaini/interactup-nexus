// Explore labels under their objects, Mind fits its box, Impact journey is audible while scrolling.
import { chromium } from "playwright";
const B = process.env.BASE_URL || "http://localhost:3200";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
for (const [w, h] of [[1440, 900], [1180, 820], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(B + "/explore?render=3d", { waitUntil: "load" });
  await p.locator("canvas").last().scrollIntoViewIfNeeded(); await p.waitForTimeout(7000);
  await p.screenshot({ path: `/tmp/explore_${w}.png` });
  await p.goto(B + "/mind?render=3d", { waitUntil: "load" });
  await p.evaluate(() => { const c = document.querySelector("main canvas"); c?.scrollIntoView({ block: "center" }); });
  await p.waitForTimeout(8000);
  await p.screenshot({ path: `/tmp/mindfit_${w}.png` });
  await p.close();
}
// sound: count audio sources started while scrolling the journey (after one click, as a visitor would)
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => { window.__starts = 0; for (const C of [OscillatorNode, AudioBufferSourceNode]) { const s = C.prototype.start; C.prototype.start = function (...a) { window.__starts++; return s.apply(this, a); }; } });
await p.goto(B + "/impact?render=3d", { waitUntil: "load" });
await p.mouse.click(700, 200);
await p.waitForTimeout(1500);
const before = await p.evaluate(() => window.__starts);
const top = await p.evaluate(() => document.querySelector("[aria-label^='Cinematic journey']")?.getBoundingClientRect().top + scrollY);
console.log("journey present:", top != null);
await p.evaluate((y) => scrollTo(0, y), top);
for (let k = 0; k < 14; k++) { await p.mouse.wheel(0, 420); await p.waitForTimeout(450); }
const after = await p.evaluate(() => window.__starts);
console.log("audio sources started while scrolling:", after - before);
await p.screenshot({ path: "/tmp/impact_scroll.png" });
await b.close();
