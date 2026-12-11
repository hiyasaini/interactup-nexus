// Screens the 3D leadership gallery (portraits mocked: the sandbox cannot reach interactup.in).
import { chromium } from "playwright";
import fs from "node:fs";
const img = fs.readFileSync("/tmp/portrait.jpg");
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const [w, h] of (process.argv[2] ? [process.argv[2].split("x").map(Number)] : [[1440, 900], [390, 844]])) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
  await p.route("https://www.interactup.in/**", (r) => r.fulfill({ body: img, contentType: "image/jpeg", headers: { "access-control-allow-origin": "*" } }));
  await p.goto("http://localhost:3200/leadership?render=3d", { waitUntil: "load" });
  await p.evaluate(() => { const el = document.querySelector("[data-gallery]"); window.scrollBy(0, el.getBoundingClientRect().top - 64); });
  await p.waitForTimeout(9000);
  await p.screenshot({ path: `/tmp/gal_${w}.png` });
  await p.getByRole("button", { name: "Next member" }).click();
  await p.waitForTimeout(500);
  await p.screenshot({ path: `/tmp/gal_${w}_mid.png` });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: `/tmp/gal_${w}_b.png` });
  console.log(w, errs.filter((e) => !/interactup|_next\/image|400|500|Failed to load/.test(e)).slice(0, 5));
  await p.close();
}
await b.close();
