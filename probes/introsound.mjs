import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: process.argv[2] ? [process.argv[2]] : [] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.goto("http://localhost:3200/?render=2d", { waitUntil: "load" });
for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); console.log(await p.getAttribute("section[data-intro]", "data-intro-sound"), await p.evaluate(() => { try { return new AudioContext().state; } catch (e) { return "x"; } })); }
await b.close();
