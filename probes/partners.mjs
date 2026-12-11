import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [w, h] of [[390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3200/partners?render=3d", { waitUntil: "load" });
  await p.waitForTimeout(4000);
  const c = await p.locator("canvas").first().boundingBox();
  await p.screenshot({ path: `/tmp/partners_${w}.png`, clip: { x: 0, y: Math.max(0, c.y - 20), width: w, height: Math.min(h, c.height + 40) } });
  await p.close();
}
await b.close();
