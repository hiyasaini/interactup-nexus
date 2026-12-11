import { chromium } from "playwright";
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
for (const r of ["/about", "/connect", "/voice", "/"]) {
  const p = await b.newPage(); let bytes = 0, three = false;
  p.on("response", async (res) => { if (res.url().endsWith(".js")) { const buf = await res.body().catch(() => Buffer.alloc(0)); bytes += buf.length; if (res.url().includes("3kk8xlix7wkmv")) three = true; } });
  await p.goto("http://localhost:3200" + r, { waitUntil: "networkidle" });
  console.log(r.padEnd(9), "JS transferred (uncompressed)", Math.round(bytes / 1024), "KB; three.js loaded:", three);
  await p.close();
}
await b.close();
