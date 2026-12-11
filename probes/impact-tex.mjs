// Serves a real photo for every /_next/image request (the sandbox can't reach interactup.in),
// so the 3D photo frames can be checked with actual textures.
import { chromium } from "playwright";
import fs from "node:fs";
const img = fs.readFileSync("/tmp/test.jpg");
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.route("**/_next/image**", async (r) => { await new Promise((ok) => setTimeout(ok, Number(process.env.DELAY ?? 0))); await r.fulfill({ status: 200, contentType: "image/jpeg", body: img }); });
await p.goto("http://localhost:3200/impact?render=3d", { waitUntil: "load" });
const top = await p.evaluate(() => document.querySelector("section[aria-label^='Cinematic']")?.offsetTop ?? 0);
for (const [i, dy] of [[1, 700], [2, 1600], [3, 2800]]) {
  await p.evaluate((y) => window.scrollTo(0, y), top + dy);
  await p.waitForTimeout(3500);
  await p.screenshot({ path: `tests/screens/impact_tex_${process.argv[2] ?? "x"}_${i}.png` });
}
await b.close();
