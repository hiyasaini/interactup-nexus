// Lists JS downloaded when navigating client-side to a route (what blocks the new page).
import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => { try { sessionStorage.setItem("nexus:render", "2d"); } catch {} });
const p = await ctx.newPage();
await p.goto("http://localhost:3200/about", { waitUntil: "networkidle" });
for (const path of process.argv.slice(2)) {
  const got = [];
  const on = (r) => { const u = r.url(); if (/\.js|_rsc|\?/.test(u) && !u.includes("/_next/image")) got.push(u.replace("http://localhost:3200", "")); };
  p.on("request", on);
  await p.evaluate((h) => { const a = document.createElement("a"); a.href = h; document.body.appendChild(a); }, path);
  await p.evaluate((h) => { window.next?.router?.push(h); }, path);
  await p.waitForURL("**" + path); await p.waitForTimeout(2500);
  p.off("request", on);
  const sizes = [];
  for (const u of got.filter((u) => u.endsWith(".js"))) { const r = await p.request.get("http://localhost:3200" + u); sizes.push(`${u.split("/").pop()} ${Math.round((await r.body()).length / 1024)}KB`); }
  console.log(path, "→ JS:", sizes.join(", ") || "none", "· RSC requests:", got.filter((u) => !u.endsWith(".js")).length);
}
await b.close();
