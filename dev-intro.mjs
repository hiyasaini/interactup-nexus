import { chromium } from "playwright";
const port = process.argv[2] || "3300";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args:["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto(`http://localhost:${port}/?render=3d`, { waitUntil: "load", timeout: 120000 });
const seen = [];
for (let i = 0; i < 16; i++) { seen.push(await p.getAttribute("section[data-intro]", "data-intro").catch(() => "none")); await p.waitForTimeout(1000); }
console.log("states over 16s:", seen.join(" "));
await p.screenshot({ path: "/tmp/dev-intro.png" });
// internal nav away and back → no replay
await p.click('a[href="/about"]').catch(()=>p.goto(`http://localhost:${port}/about`));
await p.waitForTimeout(3000);
await p.evaluate(() => document.querySelector('header a[href="/"]')?.click());
await p.waitForTimeout(4000);
console.log("after Home via link:", await p.getAttribute("section[data-intro]", "data-intro").catch(()=> "none"));
await b.close();
