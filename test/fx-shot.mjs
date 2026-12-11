// Screenshots of the interaction layer with a simulated mouse.
import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && !/Failed to load|ERR_/.test(m.text()) && errs.push(m.text()));
await p.goto("http://localhost:3200/", { waitUntil: "networkidle" }); await p.waitForTimeout(2500);
for (let i = 0; i < 20; i++) { await p.mouse.move(150 + i * 12, 330 + i * 3); await p.waitForTimeout(16); }
await p.waitForTimeout(400); await p.screenshot({ path: "tests/screens/fx_title.png" });
await p.goto("http://localhost:3200/connect", { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
const card = await p.locator(".card").nth(2).boundingBox();
for (let i = 0; i < 15; i++) { await p.mouse.move(card.x + 40 + i * 8, card.y + card.height - 60); await p.waitForTimeout(16); }
await p.mouse.down(); await p.waitForTimeout(120); await p.screenshot({ path: "tests/screens/fx_card.png" }); await p.mouse.up();
// page transition + sound menu
await p.locator("header").getByRole("button", { name: /Sound settings/ }).click(); await p.waitForTimeout(400);
await p.screenshot({ path: "tests/screens/fx_sound.png", clip: { x: 900, y: 0, width: 540, height: 420 } });
console.log("errors:", JSON.stringify(errs));
await b.close();
