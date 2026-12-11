// Visual regression: every route at a desktop and a phone size, compared with a stored baseline.
// Deterministic setup: reduced motion (no intro, no reveal animations), WebGL/2D canvases hidden,
// photos from interactup.in replaced by a neutral tile (the CI sandbox cannot reach them).
//   UPDATE=1 node tests/visual.mjs   → (re)write the baseline in tests/visual-baseline/
//   node tests/visual.mjs            → compare; diffs are written to tests/visual-diff/
import { chromium } from "playwright";
import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";
import fs from "fs";

const BASE = process.env.BASE_URL || "http://localhost:3200";
const UPDATE = process.env.UPDATE === "1";
const ROUTES = ["/", "/about", "/explore", "/voice", "/people", "/mind", "/build", "/impact", "/streak", "/profile-forge", "/opportunities", "/challenges", "/partners", "/immersion", "/connect", "/leadership", "/member", "/member/login", "/admin"];
const SIZES = [[1440, 900], [390, 844]];
const MAX_RATIO = 0.01; // >1% of pixels changed counts as a regression
fs.mkdirSync("tests/visual-baseline", { recursive: true });
fs.mkdirSync("tests/visual-diff", { recursive: true });

const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
let failed = 0, n = 0;
for (const [w, h] of SIZES) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce", deviceScaleFactor: 1 });
  // seeded Math.random: random topics/prompts render the same on every run
  await ctx.addInitScript(() => { let x = 12345; Math.random = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648); });
  await ctx.route(/interactup\.in\/assets|_next\/image/, (r) => r.fulfill({ status: 404, body: "" }));
  for (const r of ROUTES) {
    const p = await ctx.newPage();
    await p.goto(BASE + r, { waitUntil: "load" });
    await p.evaluate(() => document.fonts.ready);
    // canvases (full-screen interaction layer, 3D/2D scenes) are hidden rather than masked: a mask
    // over the full-screen layer would cover the whole page
    await p.addStyleTag({ content: "canvas{visibility:hidden!important}" });
    await p.waitForTimeout(1200);
    const name = `${(r === "/" ? "home" : r.slice(1).replace(/\//g, "_"))}_${w}.png`;
    const shot = await p.screenshot({ mask: [p.locator("img")], animations: "disabled", caret: "hide" });
    await p.close();
    n++;
    const basePath = `tests/visual-baseline/${name}`;
    if (UPDATE || !fs.existsSync(basePath)) { fs.writeFileSync(basePath, shot); console.log(`BASE  ${name}`); continue; }
    const A = PNG.sync.read(fs.readFileSync(basePath)), B = PNG.sync.read(shot);
    if (A.width !== B.width || A.height !== B.height) { failed++; console.log(`FAIL  ${name} size changed`); continue; }
    const diff = new PNG({ width: A.width, height: A.height });
    const px = pixelmatch(A.data, B.data, diff.data, A.width, A.height, { threshold: 0.15 });
    const ratio = px / (A.width * A.height);
    if (ratio > MAX_RATIO) { failed++; fs.writeFileSync(`tests/visual-diff/${name}`, PNG.sync.write(diff)); }
    console.log(`${ratio > MAX_RATIO ? "FAIL" : "PASS"}  ${name}  ${(ratio * 100).toFixed(2)}% changed`);
  }
  await ctx.close();
}
await b.close();
console.log(`\n${n - failed} passed, ${failed} failed${UPDATE ? " (baseline written)" : ""}`);
process.exit(failed ? 1 : 0);
