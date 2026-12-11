import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [w,h] of [[1235,780],[1440,900],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs=[]; p.on("pageerror", e=>errs.push(e.message));
  await p.goto("http://localhost:3200/mind?render=3d", { waitUntil: "load" }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const el=document.querySelector("[aria-label^='Knowledge constellation']"); window.scrollBy(0, el.getBoundingClientRect().top - 70); });
  await p.waitForTimeout(5000);
  await p.screenshot({ path: `/tmp/mind_${w}.png` });
  for (const i of [3]) { await p.locator("[role=radio]").nth(i).click(); }
  await p.evaluate(() => { const el=document.querySelector("[aria-label^='Knowledge constellation']"); window.scrollBy(0, el.getBoundingClientRect().top - 70); });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `/tmp/mind_${w}_b.png` });
  console.log(w, errs);
  await p.close();
}
await b.close();
