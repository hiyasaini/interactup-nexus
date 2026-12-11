import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=no-user-gesture-required"] });
async function run(start, wait, label) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://localhost:3200" + start, { waitUntil: "load" });
  await p.waitForTimeout(wait);
  const t0 = Date.now();
  await p.locator("header nav[aria-label=Main]").getByRole("link", { name: "About" }).click();
  await p.waitForURL(/\/about/); const t1 = Date.now() - t0;
  await p.locator("h1").waitFor(); const t2 = Date.now() - t0;
  console.log(label, "url", t1, "ms, h1", t2, "ms");
  await p.close();
}
await run("/?render=3d", 1500, "home 3D mid-opening");
await run("/?render=3d&intro-at=12.2", 3000, "home 3D finished    ");
await run("/?render=2d", 1500, "home 2D mid-opening");
await run("/explore?render=3d", 3000, "explore 3D          ");
await b.close();
