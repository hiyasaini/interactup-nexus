// Screenshot the 3D stage on a page. Usage: node tests/stage-shot.mjs <route> <name> [clickText]
import { chromium } from "playwright";
const [route, name, click] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 300)); });
await p.goto(`http://localhost:3200${route}${route.includes("?") ? "&" : "?"}render=3d`, { waitUntil: "load" });
const sel = "[role=group]:has(canvas), section[aria-label^='Cinematic']";
await p.evaluate(() => document.querySelector("[role=group]")?.scrollIntoView({ block: "center" }));
await p.waitForSelector(`${sel} canvas`, { timeout: 30000 }).catch(() => {});
const el = await p.$(sel);
if (el) await el.scrollIntoViewIfNeeded();
if (click) { const re = new RegExp(click); const t = p.getByRole("tab", { name: re }).first(); if (await t.count()) await t.click(); else await p.getByRole("button", { name: re }).first().click().catch(() => {}); }
await p.waitForTimeout(6000);
if (el) await el.screenshot({ path: `tests/screens/stage_${name}.png` }); else await p.screenshot({ path: `tests/screens/stage_${name}.png` });
console.log(name, errs.length ? errs.slice(0, 3) : "ok");
await b.close();
