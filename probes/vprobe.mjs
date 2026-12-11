import { chromium } from "playwright";
import fs from "fs";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
let hits = 0;
await ctx.route(/\.mp4/, async (r) => {
  hits++;
  const buf = fs.readFileSync("/tmp/test-reel.mp4");
  const range = r.request().headers()["range"];
  if (range) { const [s, e] = range.replace("bytes=", "").split("-").map(Number); const end = isNaN(e) ? buf.length - 1 : Math.min(e, buf.length - 1); return r.fulfill({ status: 206, body: buf.subarray(s, end + 1), headers: { "content-type": "video/mp4", "content-range": `bytes ${s}-${end}/${buf.length}`, "accept-ranges": "bytes", "access-control-allow-origin": "*" } }); }
  r.fulfill({ body: buf, contentType: "video/mp4", headers: { "accept-ranges": "bytes" } });
});
const p = await ctx.newPage();
p.on("requestfailed", (r) => /mp4/.test(r.url()) && console.log("failed", r.url().slice(-40), r.failure()?.errorText));
await p.goto("http://localhost:3200/impact", { waitUntil: "load" });
await p.locator("#reels-h").scrollIntoViewIfNeeded();
await p.waitForTimeout(4000);
console.log("hits", hits, JSON.stringify(await p.evaluate(() => [...document.querySelectorAll("video")].slice(0, 3).map((v) => ({ src: v.currentSrc.slice(-40), rs: v.readyState, ns: v.networkState, err: v.error?.code, w: v.videoWidth, canWebm: v.canPlayType("video/mp4"), canMp4: v.canPlayType('video/mp4; codecs="avc1.42E01E"') })))));
await b.close();
