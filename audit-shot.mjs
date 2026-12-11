// Full-page screenshots for a design review. Usage: node tests/audit-shot.mjs <width> <routes...>
import { chromium } from "playwright";
const [w, ...routes] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const r of routes) {
  const p = await b.newPage({ viewport: { width: +w, height: +w < 600 ? 844 : 900 } });
  await p.goto(`http://localhost:3200${r}?render=3d`, { waitUntil: "load" });
  await p.waitForTimeout(1200);
  // trigger reveals by scrolling through the page
  const h = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < h; y += 700) { await p.evaluate((yy) => window.scrollTo(0, yy), y); await p.waitForTimeout(120); }
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(2500);
  const name = (r === "/" ? "home" : r.slice(1).replace(/\//g, "_")) + "_" + w;
  await p.screenshot({ path: `tests/screens/full_${name}.png`, fullPage: true });
  console.log(name, h);
  await p.close();
}
await b.close();
