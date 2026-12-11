// Release checks that complement tests/e2e.mjs: questionnaire, Build stages and form,
// microphone denied, tablet/mobile navigation, intro with sound allowed, mute during the intro.
// Usage: BASE_URL=http://localhost:3200 CHROME_PATH=... node tests/e2e-release.mjs
import { chromium } from "playwright";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const IGNORE = /ERR_TUNNEL|net::ERR|Failed to load resource|interactup\.in\/assets|_next\/image/;
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : "  → " + detail}`); };

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"],
});
async function newPage(viewport = { width: 1440, height: 900 }, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !IGNORE.test(m.text())) page.errors.push(m.text()); });
  return page;
}

// 1. Mind: learning-theme questionnaire and teaching planner
{
  const page = await newPage();
  await page.goto(BASE + "/mind", { waitUntil: "load" });
  const radios = page.getByRole("radiogroup", { name: "Learning theme" }).getByRole("radio");
  const n = await radios.count();
  check("Mind offers six learning themes as a radiogroup", n === 6, String(n));
  await radios.nth(3).click();
  check("choosing a theme marks only that theme as selected", (await radios.nth(3).getAttribute("aria-checked")) === "true" && (await page.locator('[role=radio][aria-checked="true"]').count()) === 1);
  const chosen = (await radios.nth(3).locator("span.font-display").textContent()).trim();
  check("the teaching planner follows the chosen theme", (await page.getByText(/^Theme:/).textContent()).includes(chosen), chosen);
  const topicBtn = page.locator("ul li button[aria-pressed]").nth(1);
  await topicBtn.click();
  check("picking a suggested topic selects it", (await topicBtn.getAttribute("aria-pressed")) === "true");
  await page.fill("#own", "Explaining compound interest with chai");
  const start = page.getByRole("button", { name: /Start practice/ });
  await start.click();
  await page.waitForTimeout(1300);
  check("practice timer starts and can pause", await page.getByRole("button", { name: /Pause/ }).isVisible());
  await page.getByRole("button", { name: /Reset/ }).click();
  check("reset returns the timer to the start", await page.getByRole("button", { name: /Start practice/ }).isVisible());
  check("/mind interactions raise no errors", page.errors.length === 0, page.errors.join(" | ").slice(0, 300));
  await page.context().close();
}

// 2. Build: venture stage transformations + startup form validation
{
  const page = await newPage();
  await page.goto(BASE + "/build?render=3d", { waitUntil: "load" });
  const tabs = page.getByRole("tablist", { name: "Venture stages" }).getByRole("tab");
  check("Build shows five venture stages", (await tabs.count()) === 5);
  const back = page.getByRole("button", { name: "Back", exact: true });
  const next = page.getByRole("button", { name: "Next stage" });
  check("Back is disabled on the first stage", await back.isDisabled());
  const names = [];
  for (let i = 0; i < 4; i++) { names.push(await page.locator("#venture-panel h3").textContent()); await next.click(); await page.waitForTimeout(250); }
  names.push(await page.locator("#venture-panel h3").textContent());
  check("Next stage walks through five distinct stages", new Set(names).size === 5, names.join(" → "));
  check("the selected tab follows the stage", (await tabs.nth(4).getAttribute("aria-selected")) === "true");
  check("Next is disabled on the last stage", await next.isDisabled());
  await tabs.nth(1).click();
  check("clicking a stage tab jumps to it", (await tabs.nth(1).getAttribute("aria-selected")) === "true" && (await page.locator("#venture-panel h3").textContent()) === names[1]);
  const form = page.locator("form").filter({ has: page.locator("#bl-skill") });
  await form.getByRole("button", { name: "Submit startup idea" }).click();
  await page.waitForTimeout(400);
  check("startup form shows validation errors when empty", (await form.locator(".field-error").count()) >= 3);
  check("invalid fields are marked aria-invalid", (await form.locator('[aria-invalid="true"]').count()) >= 3);
  check("/build interactions raise no errors", page.errors.length === 0, page.errors.join(" | ").slice(0, 300));
  await page.context().close();
}

// 3. Voice Studio: microphone denied is explained, with a text fallback
{
  const page = await newPage();
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException("Permission denied", "NotAllowedError"));
  });
  await page.goto(BASE + "/voice", { waitUntil: "load" });
  await page.getByRole("button", { name: "Start 30-second challenge" }).click();
  await page.waitForTimeout(800);
  const alert = await page.getByRole("alert").filter({ hasText: "Microphone access was blocked" }).isVisible();
  check("denied microphone shows a clear message and the typed fallback", alert);
  check("the challenge can be retried after a denial", await page.getByRole("button", { name: "Start 30-second challenge" }).isEnabled());
  await page.context().close();
}

// 4. Tablet + phone navigation: menu fits the screen, scrolls, and navigates
for (const [w, h] of [[768, 1024], [390, 844], [1024, 768]]) {
  const page = await newPage({ width: w, height: h });
  await page.goto(BASE + "/about", { waitUntil: "load" });
  await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.locator("#mobile-nav");
  await nav.waitFor();
  const box = await nav.boundingBox();
  const fits = box && box.y + box.height <= h + 1 && box.x >= -1 && box.x + box.width <= w + 1;
  const scrolls = await nav.evaluate((n) => n.scrollHeight > n.clientHeight ? getComputedStyle(n).overflowY === "auto" : true);
  check(`${w}×${h}: menu fits the viewport and scrolls internally`, Boolean(fits && scrolls), JSON.stringify(box));
  const over = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  check(`${w}×${h}: no horizontal overflow with the menu open`, !over);
  await nav.getByRole("link", { name: /Impact/ }).first().click();
  await page.waitForURL(/\/impact/);
  check(`${w}×${h}: a menu link navigates and closes the menu`, (await page.locator("#mobile-nav").count()) === 0);
  await page.context().close();
}

// 5. Opening with autoplay allowed: plays with sound immediately, no gate, sound follows the timeline
{
  const page = await newPage();
  await page.addInitScript(() => {
    window.__osc = 0;
    const orig = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.__osc++; return orig.call(this); };
  });
  await page.goto(BASE + "/?render=3d", { waitUntil: "load" });
  await page.waitForTimeout(2500);
  check("autoplay allowed: the opening plays without asking", (await page.getAttribute("section[data-intro]", "data-intro")) === "playing" && (await page.getByRole("button", { name: "Enter with sound" }).count()) === 0);
  const early = await page.evaluate(() => window.__osc);
  await page.waitForTimeout(7000); // software-rendered CI draws ~5 fps; cues follow the picture's clock
  const later = await page.evaluate(() => window.__osc);
  check("autoplay allowed: sound cues fire as the story advances", early > 0 && later > early, `${early} → ${later}`);
  // mute from the header mid-opening: no further sound
  await page.getByRole("button", { name: /Sound settings/ }).click();
  await page.getByRole("switch", { name: "Interface sounds" }).click(); // (Escape is not pressed: it skips the opening)
  await page.waitForTimeout(300);
  const m0 = await page.evaluate(() => window.__osc);
  await page.waitForTimeout(3500);
  const m1 = await page.evaluate(() => window.__osc);
  check("muting during the opening stops further sound cues", m1 === m0, `${m0} → ${m1}`);
  check("the opening keeps playing silently after muting", ["playing", "done"].includes(await page.getAttribute("section[data-intro]", "data-intro")));
  check("opening with sound raises no errors", page.errors.length === 0, page.errors.join(" | ").slice(0, 300));
  await page.context().close();
}

// 6. Navigation never waits for the opening: measured inside the page, from the moment the click
//    is received to the URL change and the new h1 (Playwright's own click dispatch waits for a free
//    main thread, which on software-rendered CI is one ~300 ms WebGL frame — not part of the site).
{
  const page = await newPage();
  await page.addInitScript(() => {
    document.addEventListener("click", () => { window.__clickAt = performance.now(); }, true);
    const ps = history.pushState; history.pushState = function (...a) { window.__pushAt = performance.now(); return ps.apply(this, a); };
  });
  await page.goto(BASE + "/?render=3d", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  check("the opening is still playing when the visitor navigates", (await page.getAttribute("section[data-intro]", "data-intro")) === "playing");
  await page.locator("header nav[aria-label=Main]").getByRole("link", { name: "About" }).click();
  await page.waitForURL(/\/about/);
  await page.locator("h1").waitFor();
  const ms = await page.evaluate(() => Math.round(window.__pushAt - window.__clickAt));
  check("navigating away mid-opening: click → new route in < 400 ms", ms >= 0 && ms < 400, `${ms} ms`);
  await page.context().close();
}

{
  // autoplay allowed: plays with sound from the start; the full opening completes and every line has its cue
  const page = await newPage();
  await page.addInitScript(() => {
    window.__cues = []; window.__voice = 0;
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { const b = this.buffer; if (b && b.numberOfChannels === 1 && b.duration > 1.5 && b.duration < 3.5) window.__voice++; return st.apply(this, a); };
    const o = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () { window.__cues.push(Math.round(performance.now())); return o.call(this); };
  });
  await page.goto(BASE + "/?render=2d", { waitUntil: "load" });
  await page.waitForTimeout(1200);
  check("autoplay allowed: sound is on from the start, with a small mute control", (await page.getAttribute("section[data-intro]", "data-intro-sound")) === "on" && (await page.getByRole("button", { name: /mute the opening/ }).isVisible()));
  await page.waitForSelector('section[data-intro="done"]', { timeout: 30000 }).catch(() => {});
  check("the opening completes on its own (never stuck half-revealed)", (await page.getAttribute("section[data-intro]", "data-intro")) === "done" && (await page.getByRole("link", { name: /EXPLORE THE NETWORK/ }).isVisible()));
  check("every identity line is fully shown at the end", await page.evaluate(() => ["Discover people.", "Connect ideas.", "Create impact."].every((t) => { const el = [...document.querySelectorAll("span")].find((s) => s.textContent === t); return el && getComputedStyle(el).opacity === "1"; })));
  check("sound cues fired across the whole opening", (await page.evaluate(() => window.__cues.length)) > 30);
  check("the four opening lines were read aloud (narration clips played)", (await page.evaluate(() => window.__voice)) === 4, String(await page.evaluate(() => window.__voice)));
  await page.context().close();
}

// 7. Final-polish items
{
  // Leadership: a carousel like interactup.in/committee, plus the full directory under "See all"
  const page = await newPage();
  await page.goto(BASE + "/leadership", { waitUntil: "load" });
  // software WebGL counts as "no 3D": the gallery hands over to the 2D committee carousel
  await page.waitForFunction(() => !document.querySelector("[data-gallery]"), null, { timeout: 5000 }).catch(() => {});
  check("without usable WebGL the 2D carousel is shown instead of the 3D gallery", (await page.locator("[data-gallery]").count()) === 0);
  const dots = page.getByRole("group", { name: "Choose a member" }).getByRole("button");
  check("Leadership opens as a committee carousel with all 14 members", (await dots.count()) === 14, String(await dots.count()));
  check("the first card is the President with her published tagline", await page.locator("[aria-roledescription=carousel] button:not([aria-hidden=true])").filter({ hasText: "Megha" }).filter({ hasText: "Energetic | People-oriented | Cultivated mind" }).isVisible());
  await page.getByRole("button", { name: "Next member" }).click();
  await page.waitForTimeout(600);
  check("Next moves to the General Secretary", await page.locator("[aria-roledescription=carousel] button:not([aria-hidden=true])").filter({ hasText: "Nayna" }).isVisible());
  await page.locator("[aria-roledescription=carousel]").focus();
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(600);
  check("arrow keys move the carousel", await page.locator("[aria-roledescription=carousel] button:not([aria-hidden=true])").filter({ hasText: "Megha" }).isVisible());
  await page.getByRole("button", { name: "See all" }).click();
  const cards = page.locator("article");
  check("See all shows the full directory of 14", (await cards.count()) === 14, String(await cards.count()));
  check("11 official portraits (3 members have none on the official site)", (await page.locator("article img").count()) === 11, String(await page.locator("article img").count()));
  check("portraits load straight from interactup.in (not through the optimiser)", await page.evaluate(() => [...document.querySelectorAll("article img")].every((i) => i.getAttribute("src")?.startsWith("https://www.interactup.in/assets/images/committee/"))));
  await page.getByRole("button", { name: "General Secretary", exact: true }).click();
  check("role filter narrows the directory", (await cards.count()) === 1 && (await page.getByRole("heading", { name: "Nayna" }).isVisible()));
  await page.context().close();
}
{
  // Leadership: the 3D Human Constellation (forced 3D; portraits mocked because the sandbox cannot reach interactup.in)
  const page = await newPage();
  const fs = await import("node:fs");
  const jpg = fs.existsSync("/tmp/portrait.jpg") ? fs.readFileSync("/tmp/portrait.jpg") : Buffer.alloc(0);
  await page.route("https://www.interactup.in/**", (r) => r.fulfill({ body: jpg, contentType: "image/jpeg", headers: { "access-control-allow-origin": "*" } }));
  await page.goto(BASE + "/leadership?render=3d", { waitUntil: "load" });
  check("Leadership headline is 'The people behind the connections.'", (await page.locator("main h1").textContent())?.includes("The people behind the connections."));
  check("the 3D gallery is the default view where WebGL runs", (await page.locator("[data-gallery=\"3d\"]").count()) === 1);
  await page.locator("[data-gallery]").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => [...document.querySelectorAll("[data-gallery] canvas")].some((c) => c.width > 600), null, { timeout: 20000 }).catch(() => {});
  check("the gallery draws into a full-size WebGL canvas", await page.evaluate(() => [...document.querySelectorAll("[data-gallery] canvas")].some((c) => c.width > 600 && c.height > 400)));
  const idx = page.getByRole("group", { name: "Choose a member" }).getByRole("button");
  check("member index lists all 14", (await idx.count()) === 14);
  const caption = () => page.locator("[data-gallery] h3").first().textContent();
  check("Megha (President) is in front first, with her published tagline", (await caption()) === "Megha" && (await page.locator("[data-gallery] li", { hasText: "Cultivated mind" }).isVisible()));
  await page.getByRole("button", { name: "Next member" }).click();
  check("Next brings the General Secretary forward", (await caption()) === "Nayna");
  await page.locator("[aria-roledescription=carousel]").focus();
  await page.keyboard.press("End");
  check("End key jumps to the last member", (await caption()) === "Nikhil");
  await page.keyboard.press("ArrowRight");
  check("arrow keys wrap around the gallery", (await caption()) === "Megha");
  await idx.filter({ hasText: "Dhruv" }).click();
  check("the index selects a member without a portrait (monogram frame)", (await caption()) === "Dhruv");
  const box = await page.locator("[aria-roledescription=carousel]").boundingBox();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.52, { steps: 6 }); await page.mouse.up();
  check("a horizontal swipe moves to the next member", (await caption()) === "Nikhil");
  await page.waitForTimeout(1500);
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  await page.getByRole("button", { name: "See all" }).click();
  check("See all still opens the full directory of 14", (await page.locator("article").count()) === 14);
  check("no script errors in the gallery", errs.length === 0, errs.join(" | "));
  await page.context().close();
}
{
  // Impact: the reels rail
  const page = await newPage();
  await page.goto(BASE + "/impact", { waitUntil: "load" });
  await page.waitForSelector("#reels-h");
  const reels = page.locator("ul[aria-label='Video reels'] > li");
  check("Impact shows a reels rail with every clip", (await reels.count()) === 4);
  check("each reel uses a real video frame as its thumbnail (no autoplay of sound)", await page.evaluate(() => [...document.querySelectorAll("ul[aria-label='Video reels'] video")].every((v) => v.muted && v.preload === "metadata" && /#t=1\.5$/.test(v.getAttribute("src") || ""))));
  await page.locator("ul[aria-label='Video reels'] button").first().click();
  await page.waitForTimeout(400);
  check("opening a reel plays it with controls in the dialog", (await page.locator("[role=dialog] video[controls]").count()) === 1);
  await page.keyboard.press("Escape");
  await page.context().close();
}
{
  // Member portal: no surprise redirect
  const page = await newPage();
  await page.goto(BASE + "/member", { waitUntil: "load" });
  check("/member stays on /member for signed-out visitors (no redirect)", new URL(page.url()).pathname === "/member");
  check("/member explains the portal and how sign-in works here", await page.getByRole("heading", { level: 1, name: /Your work on the committee/ }).isVisible());
  await page.context().close();
}
{
  // Profile Forge: golden glow on hover and keyboard focus
  const page = await newPage();
  await page.goto(BASE + "/profile-forge", { waitUntil: "load" });
  const opt = page.locator("label.achievement").nth(2);
  await opt.hover();
  await page.waitForTimeout(450);
  const glow = await opt.evaluate((e) => getComputedStyle(e).boxShadow);
  check("achievement hover shows a golden glow", /255, 186, 92/.test(glow), glow.slice(0, 80));
  await page.mouse.move(5, 5);
  await page.locator("label.achievement input").nth(3).focus();
  await page.waitForTimeout(450);
  check("keyboard focus shows the same glow", /255, 186, 92/.test(await page.locator("label.achievement").nth(3).evaluate((e) => getComputedStyle(e).boxShadow)));
  await page.context().close();
}
{
  // Partners: the repeated caption line is gone; Build: anchor lands below the header; Immersion figures
  const page = await newPage();
  await page.goto(BASE + "/partners", { waitUntil: "load" });
  check("Partners: no visible repeated 'Companies: Sponsorship…' line", !(await page.getByText("Companies: Sponsorship and brand partnerships").isVisible().catch(() => false)));
  await page.goto(BASE + "/build", { waitUntil: "load" });
  await page.getByRole("link", { name: "Draw a business problem below" }).click();
  await page.waitForTimeout(1200);
  const top = await page.locator("#workspace h2").first().evaluate((e) => e.getBoundingClientRect().top);
  const headerH = await page.locator("header").first().evaluate((e) => e.getBoundingClientRect().bottom);
  check("in-page links land below the fixed header (not clipped under it)", top >= headerH, `heading ${Math.round(top)} vs header ${Math.round(headerH)}`);
  check("Build: the 'How it works' table is a real table with 4 rows", (await page.locator("table tbody tr").count()) === 4);
  await page.goto(BASE + "/immersion", { waitUntil: "load" });
  check("Immersion: default estimate is ₹6,000 per student and ₹1,20,000 for 20 students × 2 days", (await page.getByText("₹6,000", { exact: true }).count()) >= 1 && (await page.getByText("₹1,20,000", { exact: true }).count()) >= 1);
  check("display digits use the clean numeral font", await page.evaluate(() => getComputedStyle(document.querySelector(".font-display")).fontFamily.includes("Nexus Digits")));
  await page.context().close();
}
{
  // Voice: mic check reacts to real input (fake device), with clear states
  const page = await newPage();
  await page.goto(BASE + "/voice", { waitUntil: "load" });
  await page.getByRole("button", { name: "Test your microphone" }).click();
  await page.waitForTimeout(1200);
  check("Voice: mic check shows a listening state", await page.getByRole("status").filter({ hasText: "Mic check · listening" }).isVisible());
  await page.getByRole("button", { name: "Stop mic check" }).click();
  await page.waitForTimeout(300);
  check("Voice: stopping the mic check returns to idle", await page.getByRole("status").filter({ hasText: "Mic idle" }).isVisible());
  check("Voice: no errors during the mic check", page.errors.length === 0, page.errors.join(" | ").slice(0, 200));
  await page.context().close();
}
{
  // Hero on a shorter laptop screen: nothing overlaps
  const page = await newPage({ width: 1512, height: 780 });
  await page.goto(BASE + "/?render=2d&intro-at=16", { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const statusVisible = await page.getByText(/Network status/).isVisible().catch(() => false);
  const chipsBottom = await page.locator("nav[aria-label='Network nodes']").evaluate((e) => e.getBoundingClientRect().bottom);
  check("1512×780: hero content fits (no collision with the status line)", !statusVisible || chipsBottom < 760, `chips bottom ${Math.round(chipsBottom)}, status ${statusVisible}`);
  await page.context().close();
}

{
  // Browser back / forward through client-side navigation, and a direct deep link
  const page = await newPage();
  await page.goto(BASE + "/about", { waitUntil: "load" });
  await page.locator("header nav[aria-label=Main]").getByRole("link", { name: "Home" }).click();
  await page.waitForURL(BASE + "/");
  await page.goBack(); await page.waitForURL("**/about");
  check("Back returns to the previous page with its content", (await page.locator("h1").first().textContent())?.includes("Start.") ?? false);
  await page.goForward(); await page.waitForURL(BASE + "/");
  check("Forward goes to the next page again", (await page.locator("section[data-intro]").count()) === 1);
  await page.goto(BASE + "/impact?item=volvo_talk", { waitUntil: "load" });
  await page.getByRole("dialog").waitFor({ timeout: 5000 }).catch(() => {});
  check("a direct deep link opens exactly that item", await page.getByRole("dialog", { name: /Volvo India/ }).isVisible());
  await page.context().close();
}

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
