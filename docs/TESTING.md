# Testing report

**Final polish run: 9 December 2026**, clean production build (`rm -rf .next && next build && next start`),
Chromium 1243 headless. Every result below comes from a run on that build.

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`, strict) · ESLint (`eslint .`) · `next build` | ✅ 0 errors · 0 errors · succeeds |
| Browser tests (`tests/e2e.mjs`) | ✅ **136 / 136** |
| Release tests (`tests/e2e-release.mjs`) | ✅ **66 / 66** (after the evening follow-up: carousel, narration) |
| Visual regression (`tests/visual.mjs`, 19 routes × 1440 & 390; baseline rewritten for the new design) | ✅ **38 / 38** |
| WebGL / memory release (`tests/webgl-leak.mjs`) | ✅ 2 live contexts after 20 created; heap 21 → 22 MB |
| Layout audit, 19 routes × 1920×1080 · 1440×900 · 1024×768 · 768×1024 · 390×844 | ✅ no horizontal overflow, no console errors |
| Development mode (Strict Mode): `tests/dev-audit.mjs`, `tests/dev-intro.mjs` | ✅ 0 dev-only messages; opening plays; no replay after internal navigation |
| Database RLS (`npm run test:db`, PostgreSQL 16) | ✅ **38 / 38** |
| Navigation (`tests/nav-timing.mjs`) | h1 in 21–87 ms, page fully visible 324–394 ms; click → route change 53 ms with the opening running |

Lighthouse (mobile emulation): `/` 85 · 97 · 100 · 100 — `/leadership` 100 · 100 · 96 · 100 — `/build` 91 · 100 · 100 · 100 —
`/voice` 94 · 100 · 100 · 100 — `/impact` 78 · 100 · 96 · 100 — `/member` 97 · 100 · 100 · 63 (SEO is low only because
the portal is deliberately `noindex`). Desktop `/` 100 · 97 · 100 · 100. Best-practices 96 on `/impact` and `/leadership`
comes from the sandbox: `www.interactup.in` is unreachable here, so the image optimiser logs errors for official photos.

**What the new checks cover:** the opening with autoplay blocked (no choice screen; "Tap anywhere for sound"; the
first click anywhere starts the sound; nothing sounds before that; following lines each sound) and allowed (sound from
the start; mute control; the opening completes by itself; every identity line fully shown; >30 cues across the
sequence); Leadership (14 members, 11 official portraits, taglines, role filter); Impact reels rail (4 reels, real
frame thumbnails, dialog playback); `/member` without redirect; Profile Forge golden glow on hover and focus; Partners
without the repeated caption; anchors landing below the header; the Build table; Immersion figures (₹6,000 /
₹1,20,000); the display-digit font; the Voice mic check (listening ↔ idle, fake microphone); the hero on a
1512×780 screen; browser back/forward and a deep link.

**Not verifiable in this sandbox:** this Chromium build cannot decode any video (H.264, VP8 or VP9), so reel
thumbnails and hover previews were checked structurally, not visually. Audio was verified by counting the cues
the page schedules; nobody has listened to the mix on speakers. Official portraits and photos are unreachable here.

---

## Earlier release run (8 December 2026)

**Release run: 8 December 2026**, against a clean production build (`rm -rf .next && next build && next start`),
Chromium 1243 headless. Every number below comes from a run on that final build; nothing is carried over.

## Summary

| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`, strict) | ✅ 0 errors |
| ESLint (`eslint .`) | ✅ 0 errors |
| Production build (`next build`) | ✅ succeeds; every page's script chunks verified to exist (HTTP 200) |
| Browser tests (`tests/e2e.mjs`) | ✅ **133 / 133 passed** |
| Release tests (`tests/e2e-release.mjs`) | ✅ **34 / 34 passed** |
| Visual regression (`tests/visual.mjs`, 19 routes × 1440 & 390) | ✅ **38 / 38 within 1 %** of baseline |
| WebGL / memory release (`tests/webgl-leak.mjs`) | ✅ 20 contexts created over two laps of 10 routes, 2 live at the end, heap 21 → 22 MB |
| Layout audit (`tests/layout-audit.mjs`, 19 routes × 1920×1080, 1440×900, 1024×768, 768×1024, 390×844) | ✅ no horizontal overflow, no console errors |
| Development mode (`tests/dev-audit.mjs` + `tests/dev-intro.mjs` under `next dev`, React Strict Mode) | ✅ 19 routes with 3D on, no dev-only errors or warnings; opening plays to the end |
| Database RLS tests (`tests/db/rls.test.mjs`, PostgreSQL 16) | ✅ **38 / 38 passed** |
| axe-core (WCAG 2 A/AA, every route, inside `e2e.mjs`) | ✅ 0 serious or critical violations |

## Lighthouse — release run (mobile emulation unless stated; two runs per route)

| Route | Performance | Accessibility | Best practices | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` desktop | 100 | 97 | 100 | 100 | 0.3 s | 20 ms | 0 |
| `/` | 78 · 82 · 83 | 97 | 100 | 100 | 0.9 s | 690–1040 ms | 0 |
| `/voice` | 91 · 93 | 100 | 100 | 100 | 0.9 s | 330–380 ms | 0 |
| `/build` | 88 · 94 | 100 | 100 | 100 | 0.9 s | 290–480 ms | 0 |
| `/connect` | 94 · 95 | 100 | 100 | 100 | 0.9 s | 250–290 ms | 0 |
| `/explore` | 79 · 86 | 100 | 100 | 100 | 3.6–3.8 s | 250–420 ms | 0 |
| `/impact` | 71 · 72 | 99 | 96 ¹ | 100 | 4.1–4.2 s | 570–590 ms | 0 |

Before this release pass the same routes scored `/` 71, `/impact` 55, `/voice` 78, `/build` 80, `/explore` 69
(mobile). The gain comes from spreading the background route prefetch over idle periods (one route per idle
callback instead of 18 at once).

¹ `/impact` best practices: the sandbox cannot reach `www.interactup.in`, so the image optimiser returns 500 for
the official photographs and the browser logs it. On a deployment with internet access the photos load.
Remaining homepage accessibility finding: Lighthouse samples headings while their scroll-reveal fade is at
≈0 % opacity and reports contrast 1.01; axe in `e2e.mjs` (after reveals finish) reports no contrast issues.

### Earlier measurements (kept for reference)

## Lighthouse (mobile emulation, measured after the 3D redesign — superseded by the release run above)

The homepage row was re-measured after the neural-network opening was added (Dec 2026). The opening
animates for ~4.5 s on purpose, so on Lighthouse's 4×-throttled phone CPU it costs blocking time that the
earlier still fallback did not; it was cut from 1.2–1.3 s to 0.6–1.1 s by pre-rendered glow sprites, a
30 fps cap and 1× pixel density on phones, and by revealing text with opacity/transform only (no blur).
Visitors who prefer reduced motion get a still frame with no animation cost. `tests/perf-probe.mjs`
measures long tasks under 4× throttling.

| Route | Performance | Accessibility | Best practices | SEO | LCP simulated (observed) | CLS | TBT |
|---|---|---|---|---|---|---|---|
| `/` (animated opening) | 83 · desktop 98 | 97 | 100 | 100 | 1.2 s · desktop 0.3 s | 0 | 710 ms · desktop 50 ms |
| `/build` | 97 | 100 | 100 | 100 | 0.9 s (0.19 s) | 0 | 190 ms |
| `/explore` | 87 | 100 | 100 | 100 | 3.5 s (0.58 s) | 0 | 220 ms |
| `/opportunities` | 86 | 98 | 100 | 100 | 3.5 s (0.36 s) | 0 | 240 ms |
| `/immersion` | 81 | 97 | 100 | 100 | 4.0 s (0.62 s) | 0 | 310 ms |

"Observed" is what the test browser actually measured. "Simulated" is Lighthouse's model of a slow phone
on slow 4G with a 4× slower CPU, which charges the page for all JavaScript that loads before first paint.
Scores vary by ±5 between runs; one homepage run scored 69.

**Caveats.**
- Lighthouse's headless Chrome has no GPU and uses SwiftShader (software WebGL). NEXUS detects software
  rendering and serves the 2D fallbacks, so these numbers measure the **2D path**. The 3D scenes were
  checked separately with `?render=3d` (all mount, no errors) but should be profiled on real phones.
- Optimisations applied in this phase: forms (React Hook Form + Zod, ~200 KB) load only when scrolled near;
  the site-wide effects layer loads as a separate chunk after hydration and starts on idle; touch devices
  get a still constellation; every 3D scene is its own lazily loaded chunk.

## What the release tests cover (`tests/e2e-release.mjs`)

- **Mind**: six learning themes as a radiogroup; one selected at a time; the planner follows the theme;
  suggested topics select; the practice timer starts, pauses and resets.
- **Build**: five venture stages; Back/Next disabled at the ends; Next walks five distinct stages; the tab
  follows; clicking a tab jumps; the startup form shows validation errors and marks fields `aria-invalid`.
- **Microphone denied**: Voice Studio explains the block, offers the typed fallback, and can retry.
- **Tablet / phone navigation** at 768×1024, 390×844 and 1024×768: the menu fits the viewport, scrolls
  internally, causes no overflow, navigates and closes.
- **Opening with autoplay allowed**: plays without the gate; sound cues keep firing as the story advances;
  muting mid-opening stops all further cues while the picture continues.
- **Navigation never waits for the opening**: measured inside the page, click → new route in < 400 ms while
  the opening is playing (27 ms in the release run).
- `tests/e2e.mjs` additionally covers the autoplay-blocked gate ("Enter with sound" / "Enter silently"), the
  honest sound indicator, skip, no replay on internal navigation, replay on refresh, reduced motion,
  remembered sound preference, and every dropdown at 1440×900 and 1280×600.

## What the browser tests cover

- **3D** (with `?render=3d`): every scene (`/`, `/explore`, `/voice`, `/people`, `/build`, `/mind`,
  `/impact`, `/streak`, `/opportunities`, `/partners`) mounts a WebGL canvas and runs without errors;
  choosing a cluster in the explorer updates its panel.
- **Sound**: interface sounds are on by default and the very first press synthesises sound; switching
  them off silences them; the choice is remembered; switching back on restores them.
- **Transitions**: the interaction layer mounts; navigating applies the page transition without errors.

- All 19 routes open directly with HTTP 200, exactly one `<h1>`, no console errors, and pass axe.
- Unknown routes return 404.
- ⌘K search finds and navigates to a page.
- **People Network**: founder + "pitching" returns Start-Up Group, Blueprint Syndicate and LinkedIn
  Branding (the official mapping); every match links to an official form or WhatsApp; restart works.
- **Streak Vault**: two wins reach Bronze 1; a loss keeps the level; the next win reclaims without
  promotion; the following win promotes to Silver 2; progress survives a reload.
- **Immersion estimator**: 20 × 2 days = ₹1,20,000; 20 × 7 = ₹4,20,000; 45 × 7 = ₹9,45,000.
- **Proposal form**: shows validation errors; without a backend it says "Not sent" (never a false
  success); the WhatsApp fallback carries the entered details.
- **Opportunity Radar**: empty state; details dialog shows "dates not published"; Escape closes it.
- **Challenge Engine**: start, type, submit and see results.
- **Profile Forge**: refuses to generate without the user's sentence; output contains it verbatim and
  no invented numbers.
- **Voice Studio**: with a fake microphone, the countdown starts recording, Stop produces a report,
  and a manual transcript recalculates filler words.
- **Impact Museum**: filter to 7 Leader Talks; an item opens a dialog.
- **Admin** without a backend shows the setup notice and no controls.
- Keyboard: the first Tab focuses "Skip to content".
- Mobile (390 px): the menu navigates; no horizontal overflow.

## What the RLS tests cover

Visitors: see only published announcements; can't see unapproved committee members; can submit an
enquiry but can't read any back; can't read profiles, demerits, reviews or audit logs; can't publish;
can't call member functions; can't pre-set a review status.
Members: read only their own profile and demerits; can't see confidential reviews about them; can't
promote themselves, reduce demerits, award points, claim for others, approve claims, review themselves,
read enquiries or audit logs, or log fake exports; can rename themselves, appeal, and claim a task.
Admins: read enquiries and confidential reviews; approving a claim awards its points exactly once; every
change and export is written to the audit log with the actor; nobody can delete audit entries.

The RLS tests use a small local stand-in for Supabase's `auth` and `storage` schemas
(`tests/db/supabase_stub.sql`). They should be repeated once against a real Supabase project.

## Bugs found by testing and fixed

1. Column-guard triggers ran as their owner, so members **could promote themselves to admin and wipe
   their own demerits**. They now run as the caller. (Found by the RLS tests.)
2. Database functions were executable by `PUBLIC`; now granted to `authenticated` only.
3. The guard would have blocked the SQL editor from creating the first admin; API roles only now.
4. Invalid list markup on `/connect`, nested interactive SVG on `/`, and an unlabelled progress element
   on `/people` (found by axe).
5. Layout shift (CLS 0.18) on `/immersion` from a root loading state; removed.
6. React hydration mismatch from floating-point SVG coordinates; rounded.
7. drei `<Html>` labels caused React root unmount warnings; replaced with projected DOM labels.
8. A dialog's effect re-ran on every parent render (could steal focus); fixed with a ref.
9. Click bursts could start a frame "in the past" and draw a negative radius; clamped.
10. Decoding labels used `aria-label` on plain text; switched to visually hidden text.
11. The 3D container was announced as an image while holding controls; now a labelled group.

## Not tested here (needs real devices or credentials)

- A real Supabase project end to end (auth emails, Storage upload, magic links).
- Real microphones and SpeechRecognition (the test uses Chromium's fake device; transcription is not
  available headless).
- The 3D scenes on physical phones and on Safari/Firefox (automated checks used software WebGL).
- Screen readers (VoiceOver, NVDA) — automated checks only.

## Homepage opening

- `node tests/intro-shot.mjs 1440 3d` and `node tests/intro-shot.mjs 390 2d` freeze each story beat
  with `?intro-at=<seconds>` and save frames to `tests/screens/` (plus a click-wave frame and a
  scrolled frame). `opening_sequence_desktop.png` and `opening_sequence_mobile.png` are contact sheets.
- e2e covers: first caption shown, Skip intro button, skip → identity + headline, intro plays once per
  visit, reduced motion → formed network and headline immediately.

## Layout audit (visual quality pass)

`node tests/layout-audit.mjs "<widths>" <routes…>` loads each page with 3D on and the intro skipped, scrolls it,
saves viewport and full-page screenshots, and fails on horizontal scrolling or any element outside the viewport
(unless clipped by an ancestor). Run at **1440, 1920, 2048, 820 (tablet) and 390 (phone)** across `/`, `/about`,
`/explore`, `/voice`, `/people`, `/mind`, `/build`, `/impact`, `/streak`, `/opportunities`, `/partners`,
`/connect`, `/immersion`, `/challenges`, `/profile-forge`, `/leadership`: **no problems found**.
`tests/stage-shot.mjs` and `tests/people-shot.mjs` capture individual 3D stages for material review.

Note: in the sandbox used for testing, interactup.in is not reachable, so archive photographs render as broken
images in the screenshots; in a normal browser they load from InteractUp's own host as before.

## Final polish checks

- `tests/nav-shot.mjs <w> <h> <route>` opens every header dropdown and reports its box against the viewport —
  all five menus fit at 1920×1080, 1440×900, 1280×720, 1280×560 and 1024×768.
- `tests/header-check.mjs` — no header overflow at 1920/1440/1280/1024/768/390; the mobile menu fits and scrolls.
- `tests/gate-check.mjs` — simulates a browser that blocks audio until the first click: gate shown, "Enter with
  sound" starts the story and the header reports sound honestly, completion, Home via navigation (no replay),
  refresh (replay).
- `tests/nav-timing.mjs [cpuSlowdown]` — click-to-visible navigation timing (numbers in README).
- e2e covers the dropdown viewport checks, the intro lifecycle, the sound gate and the sound default.
