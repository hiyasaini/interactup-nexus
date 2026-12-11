// Screenshot pages with InteractUp's media replaced by local stand-ins (the sandbox cannot reach interactup.in).
import { chromium } from "playwright";
import fs from "fs";
const [w = "1440", h = "900", ...shots] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"] });
const ctx = await b.newContext({ viewport: { width: +w, height: +h } });
await ctx.route(/_next\/image\?url=https%3A%2F%2Fwww\.interactup\.in|www\.interactup\.in\/assets\/images\/committee/, (r) => r.fulfill({ body: fs.readFileSync("/tmp/portrait.jpg"), contentType: "image/jpeg" }));
await ctx.route(/www\.interactup\.in\/assets\/.*\.mp4/, async (r) => {
  const buf = fs.readFileSync("/tmp/test-reel.webm");
  const range = r.request().headers()["range"];
  if (range) { const [s, e] = range.replace("bytes=", "").split("-").map(Number); const end = isNaN(e) ? buf.length - 1 : Math.min(e, buf.length - 1); return r.fulfill({ status: 206, body: buf.subarray(s, end + 1), headers: { "content-type": "video/webm", "content-range": `bytes ${s}-${end}/${buf.length}`, "accept-ranges": "bytes" } }); }
  r.fulfill({ body: buf, contentType: "video/webm", headers: { "accept-ranges": "bytes" } });
});
const p = await ctx.newPage();
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errs.push(m.text()));
for (const spec of shots) {
  // spec: name|route|selectorToScrollTo|wait
  const [name, route, sel, wait = "2500"] = spec.split("|");
  await p.goto("http://localhost:3200" + route, { waitUntil: "load" });
  if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {});
  if (sel) await p.evaluate((sel) => { const el = document.querySelector(sel); if (el) window.scrollBy(0, el.getBoundingClientRect().top - 90); }, sel);
  await p.waitForTimeout(+wait);
  await p.screenshot({ path: `/tmp/pg_${name}.png` });
}
if (errs.length) console.log("ERRORS:", [...new Set(errs)].join("\n"));
await b.close();
