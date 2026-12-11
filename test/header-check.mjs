// Header must never overflow; mobile menu must fit and scroll. Usage: node tests/header-check.mjs
import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const [w, h] of [[1920, 1080], [1440, 900], [1280, 720], [1024, 768], [768, 1024], [390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto("http://localhost:3200/about", { waitUntil: "load" });
  await p.waitForTimeout(600);
  const over = await p.evaluate(() => [...document.querySelectorAll("header *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5); }).map((e) => e.tagName + "." + String(e.className).slice(0, 40)).slice(0, 4));
  let menu = "desktop nav";
  const btn = p.getByRole("button", { name: "Open menu" });
  if (await btn.isVisible()) {
    await btn.click(); await p.waitForTimeout(300);
    menu = await p.evaluate(() => { const m = document.getElementById("mobile-nav"); const r = m.getBoundingClientRect(); return `mobile menu ${Math.round(r.top)}→${Math.round(r.bottom)} of ${innerHeight}, scrollable=${m.scrollHeight > m.clientHeight}, fits=${r.bottom <= innerHeight + 1}`; });
    await p.screenshot({ path: `tests/screens/mobile_menu_${w}.png` });
  }
  console.log(`${w}x${h}: header overflow ${over.length ? over.join(", ") : "none"} · ${menu}`);
  await p.close();
}
await b.close();
