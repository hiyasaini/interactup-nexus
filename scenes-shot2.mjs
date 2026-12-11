import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [path, y, name, wait] of [["/", 0, "home_logo", 2300], ["/explore", 420, "explore", 4500], ["/people", 380, "people", 4500], ["/streak", 380, "streak", 4500]]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(`http://localhost:3200${path}?render=3d`, { waitUntil: "load" });
  if (name === "home_logo") await p.waitForSelector("canvas", { timeout: 15000 });
  else await p.waitForTimeout(1500);
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await p.waitForTimeout(wait);
  await p.screenshot({ path: `tests/screens/scene_${name}.png` });
  await p.close();
}
await b.close();
