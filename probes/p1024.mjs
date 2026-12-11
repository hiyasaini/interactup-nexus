import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage({ viewport: { width: 1024, height: 768 } });
await p.goto("http://localhost:3200/partners?render=3d", { waitUntil: "load" });
await p.locator("canvas").first().scrollIntoViewIfNeeded();
await p.waitForTimeout(4000);
await p.screenshot({ path: "/tmp/p1024.png" });
await b.close();
