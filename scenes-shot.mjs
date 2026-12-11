// Screenshots of every 3D scene with 3D forced on (?render=3d), plus console errors.
import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3200";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const shots = [
  ["/", 0, "home"], ["/", 900, "home_zoomout"], ["/explore", 420, "explore"], ["/voice", 380, "voice"],
  ["/people", 380, "people"], ["/build", 700, "build"], ["/mind", 1500, "mind"], ["/impact", 1400, "impact"],
  ["/streak", 380, "streak"], ["/opportunities", 380, "radar"], ["/partners", 520, "partners"],
];
for (const [path, y, name] of shots) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && !/Failed to load|ERR_|_next\/image/.test(m.text()) && errs.push(m.text().slice(0, 200)));
  await p.goto(`${BASE}${path}?render=3d`, { waitUntil: "load" }); await p.waitForTimeout(1500);
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await p.waitForTimeout(path === "/" && !y ? 5500 : 4500);
  await p.screenshot({ path: `tests/screens/scene_${name}.png` });
  console.log(name, JSON.stringify(errs));
  await p.close();
}
await b.close();
