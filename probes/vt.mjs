import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage();
await p.goto("http://localhost:3200/about");
const r = await p.evaluate(async () => {
  const out = {};
  for (const u of ["http://localhost:3999/a.mp4"]) {
    const v = document.createElement("video"); v.muted = true; v.preload = "metadata"; v.src = u; document.body.append(v);
    await new Promise((res) => { v.onloadedmetadata = res; v.onerror = res; setTimeout(res, 4000); });
    out[u] = { rs: v.readyState, err: v.error?.code, msg: v.error?.message, d: v.duration };
  }
  return out;
});
console.log(JSON.stringify(r));
await b.close();
