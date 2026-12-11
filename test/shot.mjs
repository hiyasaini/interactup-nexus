// Usage: node tests/shot.mjs <baseUrl> <path> [width] [scrollY] [name]
import { chromium } from "playwright";
const [base, path = "/", w = "1440", sy = "0", name] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: +w, height: +w < 600 ? 844 : 900 } });
const errors = [];
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
await page.goto(base + path, { waitUntil: "networkidle" }).catch(e => errors.push(String(e)));
await page.waitForTimeout(3500);
if (+sy) { await page.evaluate((y) => window.scrollTo(0, y), +sy); await page.waitForTimeout(1500); }
const file = `tests/screens/${name || (path.replace(/\W+/g, "_") || "home") + "_" + w}.png`;
await page.screenshot({ path: file });
console.log(file, JSON.stringify(errors.filter(e => !/ERR_TUNNEL|net::ERR|Failed to load resource/.test(e))));
await browser.close();
