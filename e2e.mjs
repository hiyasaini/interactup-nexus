// End-to-end browser tests against a running server.
// Usage: BASE_URL=http://localhost:3000 node tests/e2e.mjs
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const ROUTES = ["/", "/about", "/explore", "/voice", "/people", "/mind", "/build", "/impact", "/streak", "/profile-forge", "/opportunities", "/challenges", "/partners", "/immersion", "/connect", "/leadership", "/member", "/member/login", "/admin"];
const IGNORE = /ERR_TUNNEL|net::ERR|Failed to load resource|interactup\.in\/assets|_next\/image/;

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
});
let pass = 0, fail = 0;
const check = (name, ok, info = "") => { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && info ? "  → " + info : ""}`); };

async function newPage(width = 1440) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, permissions: ["microphone", "clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !IGNORE.test(m.text())) page.errors.push(m.text()); });
  return page;
}

// 1. Every route renders directly, has one h1, no console errors, no serious axe violations
for (const r of ROUTES) {
  const page = await newPage();
  const res = await page.goto(BASE + r, { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const h1 = await page.locator("h1").count();
  check(`${r} → HTTP ${res.status()} with one h1`, res.status() === 200 && h1 === 1, `status ${res.status()}, h1=${h1}`);
  check(`${r} has no console errors`, page.errors.length === 0, page.errors.join(" | ").slice(0, 300));
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).disableRules(["color-contrast"]).analyze();
  const serious = axe.violations.filter((v) => ["serious", "critical"].includes(v.impact));
  check(`${r} has no serious/critical a11y violations`, serious.length === 0, serious.map((v) => `${v.id}(${v.nodes.length})`).join(", "));
  await page.context().close();
}

// 2. Unknown route → 404 page
{
  const page = await newPage();
  const res = await page.goto(BASE + "/does-not-exist");
  check("unknown route returns 404", res.status() === 404);
  await page.context().close();
}

// 3. Search palette
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox", { name: "Search" }).fill("immersion");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/immersion");
  check("Ctrl+K search navigates to a result", page.url().endsWith("/immersion"));
  await page.context().close();
}

// 4. People Network: official mapping
{
  const page = await newPage();
  await page.goto(BASE + "/people", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Early Stage Founder or Entrepreneur" }).click();
  await page.getByRole("button", { name: "Pitching Startups and Raising Venture Funding" }).click();
  await page.getByRole("button", { name: "Highly consistent: Active weekly meetings" }).click();
  await page.getByRole("button", { name: "Show my circle" }).click();
  const titles = await page.locator("ol h3").allTextContents();
  check("founder + pitching → Start-Up Group, Blueprint Syndicate, LinkedIn Branding", ["Start-Up Group", "Blueprint Syndicate", "LinkedIn Personal Branding"].every((t) => titles.includes(t)), titles.join(", "));
  const hrefs = await page.locator("ol a[href^='http']").evaluateAll((as) => as.map((a) => a.href));
  check("matches link to official destinations", hrefs.length >= 3 && hrefs.every((h) => /forms\.gle|wa\.me|lnkd\.in|chat\.whatsapp\.com/.test(h)), hrefs.join(" "));
  await page.getByRole("button", { name: "Start again" }).click();
  check("restart returns to step 1", await page.getByText("Which best describes you right now?").isVisible());
  await page.context().close();
}

// 5. Streak Vault rules
{
  const page = await newPage();
  await page.goto(BASE + "/streak", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Reset" }).click();
  const level = () => page.locator("text=Current level").locator("..").locator("div").nth(1).textContent();
  await page.getByRole("button", { name: "Win match" }).click(); await page.waitForTimeout(2000);
  await page.getByRole("button", { name: "Win match" }).click(); await page.waitForTimeout(2000);
  check("two wins → Bronze 1", (await level()) === "Bronze 1", await level());
  await page.getByRole("button", { name: "Lose match" }).click();
  check("loss keeps level (pauses)", (await level()) === "Bronze 1");
  await page.getByRole("button", { name: "Win match" }).click(); await page.waitForTimeout(300);
  check("next win reclaims, no promotion", (await level()) === "Bronze 1");
  await page.getByRole("button", { name: "Win match" }).click(); await page.waitForTimeout(2000);
  check("following win promotes to Silver 2", (await level()) === "Silver 2");
  await page.reload({ waitUntil: "networkidle" });
  check("demo progress persists after reload", (await level()) === "Silver 2");
  await page.context().close();
}

// 6. Immersion estimator uses the official rate
{
  const page = await newPage();
  await page.goto(BASE + "/immersion", { waitUntil: "networkidle" });
  const total = () => page.locator("#investment .text-cyan.font-display, #investment .font-display.text-cyan").first().textContent();
  check("20 students × 2 days = ₹1,20,000", (await total()).includes("1,20,000"), await total());
  await page.getByRole("button", { name: "7 days" }).click();
  check("20 students × 7 days = ₹4,20,000", (await total()).includes("4,20,000"), await total());
  await page.locator("#ce-students-n").fill("45");
  check("45 students × 7 days = ₹9,45,000", (await total()).includes("9,45,000"), await total());
  // Proposal form: validation, then honest not-configured result
  await page.getByRole("button", { name: "Request university proposal" }).click();
  check("proposal form shows validation errors", await page.locator("#proposal .field-error").count() >= 3);
  await page.fill("#pr-institution", "Test University"); await page.fill("#pr-coordinator", "Dr Rao");
  await page.fill("#pr-email", "rao@testuni.edu"); await page.fill("#pr-phone", "+91 98765 43210");
  await page.fill("#pr-preferredMonth", "February 2027"); await page.locator("#proposal input[type=checkbox]").check();
  await page.getByRole("button", { name: "Request university proposal" }).click();
  await page.waitForTimeout(1500);
  const txt = await page.locator("#proposal").innerText();
  check("without a backend, the form says nothing was sent (no fake success)", /Not sent/.test(txt) && !/Received/.test(txt));
  const wa = await page.locator("#proposal a[href*='wa.me/918383848516']").first().getAttribute("href");
  check("WhatsApp fallback carries the entered details", decodeURIComponent(wa ?? "").includes("Test University"));
  await page.context().close();
}

// 7. Opportunity Radar filters + empty state + modal
{
  const page = await newPage();
  await page.goto(BASE + "/opportunities", { waitUntil: "networkidle" });
  await page.fill("#opp-q", "zzzz-no-match"); await page.waitForTimeout(400);
  check("radar shows an empty state", await page.getByText("Nothing matches those filters.").isVisible());
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: /Impromptu Debates & Stage Presence/ }).click();
  await page.getByRole("dialog").waitFor({ timeout: 5000 }).catch(() => {});
  check("opportunity opens a dialog with 'dates not published'", await page.getByRole("dialog").getByText("Listed — dates not published").isVisible());
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached", timeout: 5000 }).catch(() => {});
  check("dialog closes with Escape", (await page.getByRole("dialog").count()) === 0);
  await page.context().close();
}

// 8. Challenge Engine
{
  const page = await newPage();
  await page.goto(BASE + "/challenges", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Explain it simply" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.fill("#resp", "Money grows when the money it already earned also earns money, um, like a snowball.");
  await page.getByRole("button", { name: "Submit now" }).click();
  check("challenge results show word count", await page.getByText("Time used").isVisible());
  await page.context().close();
}

// 9. Profile Forge only uses the user's words
{
  const page = await newPage();
  await page.goto(BASE + "/profile-forge", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Generate post" }).click();
  check("forge refuses to generate without a described win", await page.locator("#win-err").isVisible());
  await page.fill("#win", "I spoke for two minutes on an unseen topic without notes");
  await page.getByRole("button", { name: "Generate post" }).click();
  const post = await page.locator("#post").inputValue();
  check("post contains the user's sentence and no invented numbers", post.includes("I spoke for two minutes on an unseen topic without notes") && !/\d+%|\d{3,}/.test(post));
  await page.context().close();
}

// 10. Voice Studio records with a (fake) microphone and shows a report
{
  const page = await newPage();
  await page.goto(BASE + "/voice", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Start 30-second challenge" }).click();
  await page.waitForTimeout(4500);
  check("recording starts after countdown", await page.getByRole("button", { name: "Stop now" }).isVisible());
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "Stop now" }).click();
  await page.waitForTimeout(1200);
  check("report appears with measured duration", await page.getByText("measured").first().isVisible());
  await page.fill("#manual", "Um so basically soft skills are like the new hard skills you know because everyone can learn tools.");
  await page.getByRole("button", { name: "Recalculate" }).click();
  const fillers = await page.locator("dt:has-text('Filler words') + dd").first().textContent();
  check("manual transcript recalculates fillers", Number(fillers) >= 4, fillers);
  await page.context().close();
}

// 11. Impact Museum dialog + filter
{
  const page = await newPage();
  await page.goto(BASE + "/impact", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /Leader Talks/ }).first().click();
  const n = await page.locator("#archive ul li").count();
  check("archive filters to 7 Leader Talks", n === 7, String(n));
  await page.locator("#archive").getByRole("button", { name: /Leader Talk: VP, Bain & Company/ }).click();
  await page.getByRole("dialog").waitFor({ timeout: 5000 }).catch(() => {});
  check("archive item opens detail dialog", await page.getByRole("dialog", { name: "Leader Talk: VP, Bain & Company" }).isVisible());
  await page.keyboard.press("Escape");
  const attributed = await page.locator("main").innerText();
  check("Impact figures are attributed to InteractUp", /As stated by InteractUp/i.test(attributed));
  await page.context().close();
}

// 12. Protected areas never show a fake login
{
  const page = await newPage();
  await page.goto(BASE + "/admin", { waitUntil: "networkidle" });
  const t = await page.locator("main").innerText();
  check("/admin without backend shows setup notice, no console controls", /Backend not configured/i.test(t) && !/Award appreciation points/.test(t));
  await page.context().close();
}

// 13. Keyboard: skip link + node nav
{
  const page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  check("first Tab focuses the skip link", (await page.evaluate(() => document.activeElement?.textContent)) === "Skip to content");
  await page.context().close();
}

// 14. Mobile nav
{
  const page = await newPage(390);
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.locator("#mobile-nav").getByRole("link", { name: /Voice Studio/ }).click();
  await page.waitForURL("**/voice");
  check("mobile menu navigates", page.url().endsWith("/voice"));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check("no horizontal overflow on mobile /voice", !overflow);
  await page.context().close();
}

// 15. Sound design: on by default (first-time visitors), off is respected and remembered
{
  const page = await newPage();
  await page.addInitScript(() => {
    window.__osc = 0;
    const orig = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.__osc++; return orig.call(this); };
  });
  await page.goto(BASE + "/streak", { waitUntil: "load" });
  await page.evaluate(() => localStorage.removeItem("nexus:sound:v2"));
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: /Sound settings/ }).click();
  check("first-time visitors see sound enabled", (await page.getByRole("switch", { name: "Interface sounds" }).getAttribute("aria-checked")) === "true");
  await page.keyboard.press("Escape");
  const b1 = await page.evaluate(() => window.__osc);
  await page.getByRole("button", { name: "Win match" }).click();
  await page.waitForTimeout(200);
  check("pressing a button synthesises sound", (await page.evaluate(() => window.__osc)) > b1);
  await page.getByRole("button", { name: /Sound settings/ }).click();
  await page.getByRole("switch", { name: "Interface sounds" }).click();
  await page.keyboard.press("Escape");
  const before = await page.evaluate(() => window.__osc);
  await page.getByRole("button", { name: "Lose match" }).click();
  await page.getByRole("button", { name: "Reset" }).click();
  await page.waitForTimeout(200);
  check("no sound after interface sounds are switched off", (await page.evaluate(() => window.__osc)) === before);
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(600);
  await page.getByRole("button", { name: /Sound settings/ }).click();
  check("the off choice is remembered and never overridden", (await page.getByRole("switch", { name: "Interface sounds" }).getAttribute("aria-checked")) === "false");
  await page.context().close();
}

// 16. Interaction layer renders without errors and a page transition plays on navigation
{
  const page = await newPage();
  await page.goto(BASE + "/about", { waitUntil: "networkidle" });
  check("interaction canvases are mounted", (await page.locator("canvas[aria-hidden]").count()) >= 2);
  await page.locator("header nav").getByRole("link", { name: "About" }).click();
  await page.locator("header nav").getByRole("button", { name: /Experience/ }).click();
  await page.getByRole("link", { name: /Voice Studio/ }).first().click();
  await page.waitForURL("**/voice");
  check("navigating applies the page transition", (await page.locator(".page-in").count()) === 1);
  check("no errors during transitions", page.errors.length === 0, page.errors.join(" | "));
  await page.context().close();
}

// 17. Every 3D scene mounts with 3D forced on (?render=3d) and throws no errors
for (const r of ["/", "/explore", "/voice", "/people", "/build", "/mind", "/impact", "/streak", "/opportunities", "/partners"]) {
  const page = await newPage();
  await page.goto(`${BASE}${r}?render=3d`, { waitUntil: "load" });
  if (r === "/impact") await page.evaluate(() => window.scrollTo(0, 1400));
  else if (r !== "/") await page.evaluate(() => document.querySelector("[role=group] ")?.scrollIntoView());
  const ok = await page.waitForSelector(r === "/" ? "section canvas" : "[role=group] canvas, section[aria-label^='Cinematic'] canvas", { timeout: 20000 }).then(() => true).catch(() => false);
  await page.waitForTimeout(2500);
  check(`${r} 3D scene mounts a WebGL canvas`, ok);
  check(`${r} 3D scene runs without errors`, page.errors.length === 0, page.errors.join(" | ").slice(0, 300));
  await page.context().close();
}

// 18. Explorer: choosing a cluster updates the panel (works in 3D and 2D)
{
  const page = await newPage();
  await page.goto(BASE + "/explore?render=3d", { waitUntil: "load" });
  await page.getByRole("radio", { name: /BUILD/ }).click();
  check("selecting BUILD shows the Build Lab destination", await page.getByRole("link", { name: /Build Lab/ }).first().isVisible());
  await page.context().close();
}

// Homepage opening: no choice screen, first gesture starts sound, per-line cues, skip, lifecycle
{
  // a browser that blocks audio until the first click (headless Chrome never does, so we simulate it)
  const page = await newPage();
  await page.addInitScript(() => {
    window.__gest = false; window.__osc = 0;
    addEventListener("pointerdown", () => { window.__gest = true; }, true);
    const d = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, "state");
    Object.defineProperty(BaseAudioContext.prototype, "state", { get() { return window.__gest ? d.get.call(this) : "suspended"; } });
    const o = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { if (this.state === "running") window.__osc++; return o.call(this); };
  });
  await page.goto(BASE + "/?render=2d", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  check("blocked autoplay: the opening starts by itself (no choice screen)", (await page.getAttribute("section[data-intro]", "data-intro")) === "playing" && (await page.getByRole("button", { name: /Enter with sound|Enter silently/ }).count()) === 0);
  check("blocked autoplay: a small hint invites a tap for sound", (await page.getAttribute("section[data-intro]", "data-intro-sound")) === "waiting" && (await page.getByRole("button", { name: /Tap anywhere for sound/ }).isVisible()));
  check("the header sound control does not pretend audio is playing while blocked", /waiting for your first click/.test((await page.getAttribute("header button[aria-haspopup=dialog]", "aria-label")) ?? ""));
  check("nothing sounds while the browser blocks audio", (await page.evaluate(() => window.__osc)) === 0);
  check("the opening shows its first caption", await page.getByText("It starts with one person.").isVisible());
  // the visitor's first click anywhere (not on a control) turns sound on immediately
  await page.mouse.click(700, 300);
  await page.waitForTimeout(600);
  check("the first click anywhere starts the sound immediately", (await page.getAttribute("section[data-intro]", "data-intro-sound")) === "on");
  const o1 = await page.evaluate(() => window.__osc);
  await page.waitForTimeout(3500);
  const o2 = await page.evaluate(() => window.__osc);
  check("after the click, the following lines each sound in sync", o1 > 0 && o2 > o1, `${o1} → ${o2}`);
  check("the opening keeps playing after sound starts (never restarts)", (await page.getAttribute("section[data-intro]", "data-intro")) === "playing");
  await page.getByRole("button", { name: /Skip intro/ }).click();
  await page.waitForTimeout(500);
  check("Skip goes straight to the homepage (identity + actions)", (await page.getAttribute("section[data-intro]", "data-intro")) === "done" && (await page.getByRole("link", { name: /EXPLORE THE NETWORK/ }).isVisible()));
  await page.getByRole("link", { name: /DISCOVER INTERACTUP/ }).click();
  await page.waitForURL("**/about");
  await page.getByRole("link", { name: "InteractUp home" }).click();
  await page.waitForURL(BASE + "/");
  await page.waitForTimeout(1200);
  check("returning Home through navigation does not replay the intro", (await page.getAttribute("section[data-intro]", "data-intro")) === "done");
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(1500);
  check("a refresh replays the intro", (await page.getAttribute("section[data-intro]", "data-intro")) === "playing");
  await page.context().close();
}
{
  const page = await newPage();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const ok = await page.waitForSelector('section[data-stage="6"]', { timeout: 8000 }).then(() => true).catch(() => false);
  check("reduced motion: the formed network and headline show immediately, no intro", ok && !(await page.getByRole("button", { name: /Skip intro/ }).isVisible()));
  await page.context().close();
}

// Header dropdowns open fully inside the viewport; the header never overflows
for (const [w, h] of [[1440, 900], [1280, 600]]) {
  const page = await newPage(w);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(BASE + "/about", { waitUntil: "load" });
  const groups = await page.$$eval("nav[aria-label=Main] button[aria-haspopup]", (els) => els.map((e) => e.textContent.trim()));
  let bad = [];
  for (const g of groups) {
    await page.getByRole("button", { name: g, exact: true }).click();
    await page.waitForTimeout(250);
    const ok = await page.evaluate(() => { const m = document.querySelector("[data-menu]"); if (!m) return false; const r = m.getBoundingClientRect(); return r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
    if (!ok) bad.push(g);
    await page.keyboard.press("Escape");
  }
  check(`all ${groups.length} dropdowns open fully inside a ${w}×${h} viewport`, groups.length === 5 && bad.length === 0, bad.join(","));
  const over = await page.evaluate(() => [...document.querySelectorAll("header *")].some((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 0.5; }));
  check(`header does not overflow at ${w}px`, !over);
  await page.context().close();
}

// One Connect Hub switchboard: every official route stays linked; selecting and filtering work.
{
  const page = await newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(BASE + "/connect", { waitUntil: "load" });
  const hrefs = await page.$$eval("a[href^='https://']", (as) => as.map((a) => a.getAttribute("href")));
  const expected = ["chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0", "forms.gle/EJ5njy2RpcLyCZdo7", "forms.gle/SZy3e6jAoV2F4b1NA", "lnkd.in/dD9iUi76", "forms.gle/HPDf9FKAobU9k91t7", "forms.gle/HYiU5XBBmQqhFTzx6", "forms.gle/PW6s6u4vn4RMKpxs8", "forms.gle/VrsZXdP883nYTSEh6", "forms.gle/LbWEk6DzjZNLBHP2A"];
  check("/connect links all nine official pathways", expected.every((e) => hrefs.some((h) => h && h.includes(e))));
  await page.getByRole("button", { name: /Fluency/ }).first().click();
  check("/connect selecting a pathway updates the detail panel", await page.locator("#switchboard-detail h2", { hasText: /Fluency/ }).isVisible());
  await page.getByRole("button", { name: /Free only/ }).click();
  const paidVisible = await page.locator("ol[aria-label='Application pathways'] li", { hasText: /Paid/ }).count();
  check("/connect 'Free only' filter hides paid pathways", paidVisible === 0);
  await page.context().close();
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
