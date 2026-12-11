import { chromium } from "playwright";
import fs from "fs";
const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.on("console", m => { if (m.type()!=="log") console.log("console", m.type(), m.text().slice(0,200)); });
await p.route("**/_next/image?url=https%3A%2F%2Fwww.interactup.in**", r => r.fulfill({ body: fs.readFileSync("/tmp/fake.jpg"), contentType: "image/jpeg" }));
await p.goto("http://localhost:3200/impact?render=3d", { waitUntil: "load" });
await p.waitForTimeout(2000);
const sel = "section[aria-label^=\"Cinematic\"]"; await p.waitForSelector(sel); const top = await p.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().top + scrollY, sel);
for (const [i,f] of [[1,0.15],[2,0.4]]) {
  await p.evaluate(([t,f]) => { const s=document.querySelector("section[aria-label^=Cinematic]"); scrollTo(0, t + s.offsetHeight*f); }, [top,f]);
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `/tmp/impact-${i}.png` });
}
await b.close();
