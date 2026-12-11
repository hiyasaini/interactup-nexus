// Runs every route under `next dev` (React Strict Mode double-mounts) with 3D forced on,
// and reports console errors/warnings that only appear in development.
import { chromium } from "playwright";
const BASE = process.env.BASE_URL || "http://localhost:3300";
const ROUTES = ["/", "/about", "/explore", "/voice", "/people", "/mind", "/build", "/impact", "/streak", "/profile-forge", "/opportunities", "/challenges", "/partners", "/immersion", "/connect", "/leadership", "/member", "/member/login", "/admin"];
const IGNORE = /ERR_TUNNEL|net::ERR|Failed to load resource|interactup\.in\/assets|_next\/image|Download the React DevTools|THREE\.Clock|GPU stall|\[HMR\]|\[Fast Refresh\]|GL Driver/;
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
let bad = 0;
for (const r of ROUTES) {
  const p = await ctx.newPage();
  const msgs = [];
  p.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !IGNORE.test(m.text())) msgs.push(`${m.type()}: ${m.text().slice(0, 220)}`); });
  p.on("pageerror", (e) => msgs.push(`pageerror: ${e.message.slice(0, 220)}`));
  await p.goto(BASE + r + "?render=3d", { waitUntil: "load", timeout: 180000 });
  await p.waitForTimeout(5000);
  const canvases = await p.locator("canvas").count();
  console.log(`${msgs.length ? "WARN" : "ok  "} ${r} canvases=${canvases}${msgs.length ? "\n      " + [...new Set(msgs)].join("\n      ") : ""}`);
  bad += msgs.length ? 1 : 0;
  await p.close();
}
console.log(`${bad} route(s) with dev-only messages`);
await b.close();
