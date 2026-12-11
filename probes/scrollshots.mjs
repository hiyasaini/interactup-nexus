import { chromium } from "playwright";
const [route, name, steps = "6"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3200" + route, { waitUntil: "load" });
await p.waitForTimeout(2500);
const H = await p.evaluate(() => document.documentElement.scrollHeight);
const n = +steps;
for (let i = 0; i < n; i++) {
  await p.evaluate((y) => window.scrollTo(0, y), Math.round((H - 900) * i / (n - 1)));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `/tmp/${name}_${i}.png` });
}
console.log("height", H);
await b.close();
