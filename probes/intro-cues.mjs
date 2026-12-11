import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
await p.addInitScript(() => {
  window.__osc = 0; window.__frames = 0;
  const orig = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () { window.__osc++; return orig.call(this); };
  const tick = () => { window.__frames++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
});
await p.goto("http://localhost:3200/?render=3d", { waitUntil: "load" });
for (let i = 0; i < 16; i++) {
  await p.waitForTimeout(1000);
  const s = await p.evaluate(() => ({ osc: window.__osc, f: window.__frames, intro: document.querySelector("section[data-intro]")?.dataset.intro, cap: document.querySelector("[aria-live]")?.textContent?.slice(0, 40) }));
  console.log(i + 1, JSON.stringify(s));
}
await b.close();
