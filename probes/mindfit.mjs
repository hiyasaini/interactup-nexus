import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [w, h] of [[1440, 900], [1180, 760], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3200/mind?render=3d", { waitUntil: "load" });
  await p.getByText("Choose what you'll teach", { exact: false }).first().scrollIntoViewIfNeeded();
  await p.waitForTimeout(1500);
  await p.evaluate(() => { const c = document.querySelector("main canvas"); const r = c.getBoundingClientRect(); scrollBy(0, r.top - 70); });
  await p.waitForTimeout(7000);
  await p.screenshot({ path: `/tmp/mindfit_${w}.png` });
  await p.close();
}
await b.close();
