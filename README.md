# InteractUp — NEXUS · The Living Network

> Every person is a node. Every interaction creates a connection. Every connection creates an opportunity.

A complete redesign of [interactup.in](https://www.interactup.in/) as a production web application:
a cinematic 3D homepage plus nine page-specific 3D scenes, 18 routes, 10 working interactive tools, a
synthesised sound design, a Supabase backend with Row Level Security, and a protected member portal
and admin console.

**Stack:** Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · Three.js +
React Three Fiber + Drei · GSAP ScrollTrigger · Motion · React Hook Form + Zod · Supabase (Postgres, Auth, Storage, RLS) ·
Web Audio, MediaRecorder and SpeechRecognition APIs · Playwright + axe + Lighthouse for testing.

---

## Quick start

```bash
npm install
cp .env.example .env.local      # optional: leave empty to run without a backend
npm run dev                     # http://localhost:3000
```

Without Supabase variables, every public page and tool works. Forms say **"Not sent — the database
isn't connected yet"** and offer the official WhatsApp/Google Form route instead. Nothing is faked.
The member portal and admin console show a setup notice. There is no demo login.

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` | TypeScript, no emit |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript rules) |
| `npm run test:e2e` | 126 browser tests (needs a running server; `BASE_URL=…`) |
| `npm run test:db` | 38 Row Level Security tests against a local Postgres (see `tests/db`) |

---

## Routes

| Route | Experience | Notes |
|---|---|---|
| `/` | **NEXUS Core**: cinematic opening (one person → connections → living neural network → six clusters → identity), Network Pulse, six nodes, Live Feed | WebGL; lightweight 2D canvas on phones; still frame for reduced motion |
| `/about` | **Origin**: mission, growth promise, pillars, initiative directory | |
| `/explore` | **NEXUS Explorer**: node navigator + plain-list fallback | Keyboard radio group |
| `/voice` | **Voice Studio**: 30-second speaking challenge | Recording never leaves the device |
| `/people` | **People Network**: Find Your Circle | Official mapping reproduced exactly |
| `/mind` | **Learning Nodes**: Mind Nutrients + 10-minute teach timer | |
| `/build` | **Build Lab**: startup submission with pitch deck, MVP checklist, challenges | Server action + Storage |
| `/impact` | **Impact Museum**: scroll timeline + searchable archive of 19 official items | |
| `/streak` | **Streak Vault**: certificate ladder simulator | Official rules; demo only |
| `/profile-forge` | **Profile Forge**: LinkedIn post + PNG graphic | Uses only the user's words |
| `/opportunities` | **Opportunity Radar**: search, filters, status, details dialog | Honest status labels |
| `/challenges` | **Challenge Engine**: timed prompts, checklist results, shareable card | No account needed |
| `/partners` | **Partner Connect**: students, colleges, companies, communities + enquiry | |
| `/immersion` | **University Immersion**: full programme, estimator, proposal | ₹3,000/student/day, official |
| `/connect` | **One Connect Hub**: a switchboard of all 9 official pathways, filterable by node or free-only, with a detail panel | Verified links |
| `/leadership` | **Leadership Network**: committee directory, privileges with caveats | Pending approval |
| `/member`, `/member/login` | Member portal | Supabase Auth |
| `/admin` | Admin console | Admins only; 404 for everyone else |

Search the whole site with **⌘K / Ctrl+K**. Sound is **enabled by default**. If the browser allows audio, the opening's sound design starts with it; if the
browser blocks autoplay, the opening holds on its first point of light and offers **Enter with sound** or
**Enter silently** — the site never pretends audio is playing (the header control shows the waiting state). An
explicit "off" is remembered and never overridden. All sound is synthesised in the browser (Web Audio).

## The NEXUS visual engine

| Where | 3D intensity | What you see | What it does |
|---|---|---|---|
| `/` | Maximum | An abstract neural network that grows on screen in six beats: one glowing particle → surrounding particles → connections forming → organic branching network around a luminous NEXUS core → camera pulls back to reveal six clusters linked by fine filaments → INTERACTUP identity and headline. The network swings into view in 3D as the camera pulls back; energy pulses with comet trails travel the connections; each cluster glows in its own colour; the core blooms as the identity arrives, then a gentle heartbeat ripples through the network every few seconds; volumetric haze and soft light shafts; foreground/background depth particles | Pointer lights up nearby nodes; click sends a wave of energy through the network; drag to turn; hover a cluster (or its chip) to light it and its filaments; click a cluster to open it; scrolling pulls the camera further back. Skip intro button; the full intro plays once per visit; `?intro-at=<seconds>` freezes any moment for screenshots |
| `/explore` | Maximum | Six clusters, each with its own geometry: ORIGIN blue core, VOICE sound rings + waveform bars, PEOPLE human nodes, MIND crystals, BUILD cubes, IMPACT expanding light trails | Select a cluster and the camera flies to it; links and pulses light up |
| `/voice` | High | Holographic microphone, sound rings, particle aura, status light | Driven by the **real microphone amplitude** (Web Audio RMS) — silent mic, still rings |
| `/people` | High | Graph of answers, interests and the nine initiatives | Your answers light up; recommendations animate YOU → priority → initiative |
| `/build` | Medium-high | Blueprint grid, floating wireframes, five prototypes on a path | IDEA → VALIDATION → MVP → COLLABORATION → PITCH; click a stage to fly there |
| `/mind` | Medium | Six calm crystals for the Mind Nutrients themes around a circle of seven learners | The teacher role passes around the circle; pick a theme for the 10-minute rehearsal |
| `/impact` | Medium-high | InteractUp's photographs floating in depth, joined by a light trail | GSAP ScrollTrigger pins the section and maps scroll to camera travel |
| `/streak` | Medium | Metallic bronze, silver and gold medals with real reflections | Current tier spins; level-ups fire a particle burst |
| `/opportunities` | Medium | Radar disc, scanning beam, rings, glowing markers | Markers flare as the beam passes; click one to open the opportunity |
| `/partners` | Medium-high | Four interconnected portals with vortices | Hover to energise, click to enter that audience's journey |
| `/member`, `/admin` | Minimal | — | Clean, functional interfaces |

Every scene is loaded only when needed, mounts when it nears the viewport, pauses when off-screen or in
a background tab, scales particle counts on phones, and falls back to an SVG/HTML version when there is
no GPU (including software-rendered WebGL), no WebGL, or reduced motion is preferred. All important
content is also in plain HTML. Append `?render=3d` or `?render=2d` to any URL to force a mode for demos.

Site-wide: a pointer-reactive constellation, live connection lines from the cursor to nearby controls,
click bursts, magnetic buttons, cards that light up under the pointer, decoding labels, a reactive
hero headline, page transitions, a reading-progress signal bar and subtle film grain.

---

## Backend setup (Supabase)

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/migrations/0001_nexus_schema.sql`, then `0002_seed_public_content.sql`
   (or `supabase link` + `supabase db push`).
3. **Project Settings → API**: copy the URL and the **anon** key into `.env.local` / Vercel:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   NEXT_PUBLIC_SITE_URL=https://your-domain
   ```
   The **service-role key is never used by the app**. Do not add it to Vercel.
4. **Authentication → Providers → Email**: keep Email enabled and **turn off "Allow new users to sign
   up"**. Members are invited by admins (Authentication → Users → Invite).
5. **Authentication → URL Configuration**: add `https://your-domain/auth/callback` as a redirect URL.
6. Promote the first admin once in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'founder@example.org';
   ```
7. Approve committee profiles for the public directory in **/admin → Directory** (they are seeded as hidden).

### Security model

- **RLS on every table.** Visitors can read only published content and can *insert* submissions they
  can never read back. Members read only their own private rows. Admin rights come from
  `profiles.role = 'admin'`, checked by `is_admin()`.
- **Column guards.** Triggers stop members changing their own role, status, tenure or demerit points;
  they can only add an appeal note.
- **Defence in depth.** `proxy.ts` redirects signed-out users away from `/member` and `/admin`; every
  page and server action re-checks the role on the server; the database enforces it a third time.
- **Audit log.** Every insert, update and delete on sensitive tables, plus every CSV export, is written
  to an append-only `audit_logs` table with the acting user.
- **Private by default.** Demerits, warnings and confidential peer reviews are visible only to the
  member concerned (non-confidential reviews only) and admins. Personal emails are never public.
- **Pitch decks** go to a private Storage bucket that only admins can read (PDF/PPT, ≤ 10 MB).
- **Forms** are validated twice (Zod in the browser and on the server), carry a honeypot field, and
  only report success after the database has accepted the row.
- CSV exports neutralise spreadsheet-formula injection.

---

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project → Import** the repository. Framework preset: Next.js (auto).
3. Add the three environment variables above (Production + Preview).
4. Deploy. Then set the Supabase redirect URL to your Vercel domain (step 5 above).

`next.config.ts` allows images from `www.interactup.in/assets/**` so the official archive photos load
through Next.js image optimisation. Replace them with approved, self-hosted originals before launch.

---

## Project structure

```
src/
  app/                 routes (one folder per route), proxy.ts, sitemap, robots, icon
  components/
    3d/                NexusHero (story, detection, captions); neural/graph.ts (deterministic network + timeline),
                       neural/NeuralScene.tsx (WebGL), neural/NeuralCanvas2D.tsx (phones / reduced motion)
    navigation/        header, search palette, logo
    layout/            footer, sound provider, page intro, backend notice
    sections/          Network Pulse, Live Feed, newsletter
    forms/ ui/         ActionForm, Dialog, Reveal, Tilt, SubmissionResult
  features/            one folder per tool (voice-studio, people-network, streak-vault, …)
  data/                verified content: links, initiatives, pathways, gallery, immersion, …
  lib/                 supabase clients, server actions, zod schemas
supabase/migrations/   schema + RLS + audit + storage, seed
tests/                 e2e.mjs, db/rls.test.mjs, shot.mjs (screenshots)
docs/                  AUDIT, TESTING, CHECKLIST, WALKTHROUGH
```

## Content integrity

All organisational content comes from the official site (see `docs/AUDIT.md`). Figures are labelled
"as stated by InteractUp". May 2026 announcements appear only in the archive. Competitions without
published dates say so. Committee names are marked "pending organisation approval" and shown without
photos. Financial benefits carry "terms not confirmed". Simulators are labelled as demos and never
issue certificates.

## Visual quality pass (Dec 2026)

- **Fluid layout** — one `.shell` container (up to 1840px, gutters `clamp(1.25rem, 4.2vw, 5rem)`) replaces the old
  fixed 1280px column; type scales up at ≥1800px; full-bleed bands for immersive scenes; `overflow-x: clip`.
- **Homepage split** — the network renders full-bleed but the camera (film offset + fitted distance) frames all six
  clusters in their own zone beside the headline; labels sit outside their cluster and never enter the text
  column. Tablets and phones stack: network block on top, text below.
- **3D materials** — shared lighting rig (environment light, key, coloured rim, fill), soft shadows where useful,
  and a selective bloom (threshold 0.9) so only emissive details glow. Rebuilt: Voice microphone (perforated chrome
  grille in glass, voice-reactive core, chrome band and stand, reflective floor), Build Lab prototype (one object
  that evolves IDEA → VALIDATION → MVP → COLLABORATION → PITCH), Mind crystals (six distinct glass/pearl cuts with
  inner light around a teaching circle). Upgraded Radar, Partners, Explorer, People, Streak.
- **Labels** — `engine/labels.ts` places DOM labels for 3D objects by priority and never lets them overlap.
- **Pages** — Voice (microphone centrepiece, diagnostics secondary), Impact (editorial chapters + archive, every
  item in a balanced 4:3 frame, no unverified statistics), Build (equal split, vertical stage rail), Mind
  (full-bleed constellation, separated theme picker), People (only meaningful labels, legend, "none are people").
- **Statistics** — InteractUp's self-reported figures (5,000+, 45+, 120+, 400+) could not be independently verified,
  so they are no longer shown as headline numbers; the May 2026 announcement is quoted with attribution. Counts
  shown elsewhere are of content this site actually maps (initiatives, pathways, archive items).

## Final polish (Dec 2026)

- **Navigation dropdowns** — positioned from their button against the viewport (fixed, clamped to both edges,
  height-capped with internal scroll only when needed). Root cause of the old bug: an unlayered
  `.menu-path { position: relative }` rule overrode Tailwind's `absolute`, pushing menus above the screen.
  The full navigation shows from 1280px; below that the menu button (which fits and scrolls on every size).
- **Impact Museum** — restored from Git (commit d1515c6/849f9b3^) to its earlier design: "Proof, not promises."
  hero, stated figures with attribution, the cinematic 3D photo journey, the scroll timeline and the archive.
  Usability fixes only: legible chapter title over the journey, a "Skip to the archive" link, fluid width,
  no bloom on photographs.
- **Opening (~12 s)** — four scenes on one cue sheet (`neural/graph.ts → CUES`): the first signal and pulse;
  particles, connections and travelling light; six clusters in sequence with the NEXUS core and a camera
  pull-back; then INTERACTUP → NEXUS — THE LIVING NETWORK → the headline line by line → "Discover people.
  Connect ideas. Create impact." → actions. Sound cues fire from the same render clock (low bed, pulse, sparkles,
  rising connection tones, a tone per cluster, identity shimmer, reveal resolution).
- **Intro lifecycle** — plays on every full load/refresh and when opening `/` directly; client-side navigation
  back to Home shows the finished network (module state, no storage flag); Skip and Escape go straight to the
  homepage; reduced motion gets a still frame; without WebGL the 2D canvas tells the same story.
- **Faster navigation** — measured with `tests/nav-timing.mjs` (click → new page fully visible):
  before 866–1209 ms (×4 CPU: 1.2–3.4 s), after 318–402 ms (×4 CPU: 0.64–0.99 s). Changes: idle prefetch of all
  navigation routes plus prefetch on menu hover/focus, a 0.2 s non-blurring page transition, shorter heading
  entrance animations, GSAP loaded only when the Impact journey is shown, and an immediate progress line on click.

## Release (8 Dec 2026) — design freeze

Creative direction, pages and features are frozen; this pass fixed defects and hardened quality.

- **Opening in development** — the intro marked itself "played" on mount, so React Strict Mode's instant
  remount in `next dev` treated the second mount as a return visit and skipped it. It is now marked played only
  when the visitor actually leaves Home.
- **Impact photographs** — frames whose material was first drawn without a texture never sampled it later and
  stayed white; the material is rebuilt when the photo arrives.
- **Partners at phone width** — the four portals become a 2×2 grid with a fitted camera.
- **Navigation priority** — every WebGL canvas pauses the moment an internal link is clicked
  (`engine/navigating.ts`); background prefetch runs one route per idle period.
- **Robustness** — opening clock keeps real-time pace on slow devices; audio engine is recreated after a
  remount; three.js shadow deprecation removed.
- **Accessibility** — SVG network buttons are named by their visible text; Connect labels meet 4.5:1.

### Release test commands

```bash
npm run build && npm start                         # production server on :3000 (tests default to it)
BASE_URL=http://localhost:3000 node tests/e2e.mjs          # 133 checks
BASE_URL=http://localhost:3000 node tests/e2e-release.mjs  # 34 checks
BASE_URL=http://localhost:3000 node tests/visual.mjs       # visual regression (UPDATE=1 rewrites baseline)
BASE_URL=http://localhost:3000 node tests/webgl-leak.mjs   # WebGL contexts + memory released
npm run dev & BASE_URL=http://localhost:3000 node tests/dev-audit.mjs   # Strict Mode / dev-only issues
```
Set `CHROME_PATH` if Playwright's bundled Chromium is not installed. Results: `docs/TESTING.md`.

## Final website polish (9 Dec 2026)

- **Opening & audio** — no choice screen. The opening always starts by itself; sound is on by default. If the
  browser blocks autoplay, a small "Tap anywhere for sound" pill appears and the visitor's first tap, click or key
  press anywhere starts the sound from that moment. Every caption and identity line has its own soft tone (cue sheet
  in `neural/graph.ts`, sounds in `SoundProvider`), lines are spaced for reading (~15.6 s total), each cue fires once,
  and a watchdog completes the opening if the render clock stalls. Muting is remembered.
- **Leadership** — official portraits and taglines from interactup.in/committee (`src/data/leadership.ts`).
- **Impact** — reels rail with real video-frame thumbnails and hover previews (`ImpactMuseum.tsx → ReelsRail`).
- **Voice** — mic check plus a spectrum halo and states driven by real analyser data (`VoiceScene.tsx`).
- **3D** — Learning Nodes crystals, a fitted Opportunity Radar, and a staged Partner Connect environment.
- **Member portal** — `/member` shows its own sign-in in place; only `/admin` redirects to sign-in.
- **Sitewide** — clean display digits (`public/fonts/nexus-digits.woff2`, Inter numerals, 3.9 KB), anchors that land
  below the header, styled dropdowns, consistent card focus/hover, golden achievement glow.

### Follow-up (9 Dec 2026, evening)
- **Narrated opening** — the four opening lines are read in a soft voice (pre-rendered offline with the open-source
  Piper TTS "Lessac" voice → `public/audio/intro-voice-0..3.mp3`, 64 KB in all), played through the same Web Audio
  engine as the music: it follows the same autoplay rule (first tap if the browser blocks audio), stops on mute or
  skip, and a line that cannot start on time is skipped rather than played late. Captions were retimed so each line
  is read in full; the identity reveal follows at 9.4 s (opening ≈ 16.8 s).
- **Leadership** — a carousel modelled on interactup.in/committee (tagline plate, portrait, warm name band, blurred
  neighbours, arrows, swipe, keyboard, dots) with "See all" for the full directory. Portraits load directly from
  interactup.in.
- Immersion step numbers solid and visible; Build caption in its own band below the 3D stage; Partner labels lower
  and light beads instead of square markers; Learning Nodes labels below the crystals and cleaner cuts; "YOU" written
  inside its orb (People); menu dots joined by the line.

### Follow-up (10 Dec 2026)
- Opening plays at 0.85× speed (`INTRO_SPEED` in `neural/graph.ts`, ≈ 20 s); narration re-rendered in a softer,
  warmer female voice (Piper · LibriTTS speaker 306, slower pace, gentle noise gate, warm EQ, quieter level).
- About pillars: numbered badges instead of outlined numerals. Partners: audience cards lifted clear of the section line.
- Learning Nodes: smaller crystals, wider spacing, the constellation no longer rotates so labels stay fixed.
- Voice: camera pulled back so the status chip and "Test your microphone" sit clear of the microphone.

### Final change (10 Dec 2026): Learning Nodes labels
- The teaching-circle caption now sits under the whole constellation instead of on the platform.
- Each crystal's label sits on its outer side, away from the network lines: flank crystals get theirs to the left or right, the back row above, the front crystal below. If there is no room at the side (narrow screens), the label goes above the crystal.

### Narration voice (10 Dec 2026, later)
- The four opening lines are now read by **Kokoro TTS, voice `af_bella`** (swapped from af_heart on request) (open-source neural voice, Apache-2.0
  model, rendered offline at 0.92 speed): a smooth, assistant-style female voice. Mastering: high-pass 80 Hz,
  low-pass 9 kHz, −2.5 dB at 3.5 kHz, +1.5 dB warmth at 220 Hz, gentle 2.2:1 compression, −20 LUFS.
  Clips: 1.9 / 3.0 / 2.0 / 2.3 s, each inside its caption slot. Siri itself is Apple's licensed voice and is not used.

### Leadership: The Human Constellation + faster pages (10 Dec 2026)
- **Narration** now uses Kokoro `af_bella` (on request).
- **/leadership** opens with "NEXUS · The Human Constellation / The people behind the connections." and a 3D
  gallery (`src/components/3d/scenes/ConstellationScene.tsx`): bevelled frames with thickness, the official portrait
  as a texture (cover-cropped to 3:4, 480 px wide, or 360 px on phones; loaded through the same-origin image optimiser, then the original with CORS;
  monogram for the three members without a published portrait), a thin glass sheet, an emissive accent strip
  (orange only on the selected frame), a curved arc where neighbours recede, turn and dim, and a NEXUS web behind
  with pulses that run into the selected frame on every change. Name, role, tagline and tenure are HTML.
  Previous/next, arrow keys, Home/End, swipe, clicking a frame and a compact member index all select a member;
  "See all" keeps the full directory. Devices without usable WebGL (and reduced-motion visitors) get the 2D
  committee carousel with the same data.
- **Speed**: section reveals are pure CSS (visible in the server HTML; no wait for JavaScript), the page-intro
  entrance is 0.3 s, every 3D scene mounts in the first idle moment after the page paints, compiles its shaders
  with `compileAsync` before its first frame and fades in, and the shared environment map is built at 128² instead of 256².
- Tests: e2e 136/136, e2e-release 79/79 (13 new gallery checks), visual 38/38 (leadership re-baselined), layout
  audit at 5 widths clean, WebGL leak PASS. `tests/load-probe.mjs` measures cold loads per route.

### Follow-up (10 Dec 2026, evening)
- **Explore**: each node's name now sits under its object (anchored top, below the cluster) instead of above it.
- **Impact journey sound**: scrolling the 3D photo journey plays a soft air-pass + glass note per photograph
  (pitch climbs with progress, alternating left/right), a warm open fifth when a chapter changes, and a rising swell
  at the milestone. Throttled (110 ms) so fast scrolling never rattles; silent when sound is off. Browsers only allow
  audio after a click, tap or key press on the site — scrolling with a mouse wheel alone cannot start it.
- **Mind**: the camera now fits the whole structure (platform, all six crystals, labels) inside the box at any size
  by projecting its extreme points; fog follows the camera distance so it never dims.
- Tests: e2e 136/136, e2e-release 79/79, visual 38/38. Probes: tests/probes/three-fixes.mjs (42 audio voices
  started while scrolling the journey), tests/probes/mindfit.mjs.

### Image fixes found while recording the walkthrough (10 Dec 2026, night)
- Official images now load from `https://interactup.in/…` directly (`www.` redirects there, costing a round trip);
  both hosts are allowed in `images.remotePatterns`.
- Next.js 16 only accepts image quality 75 by default: the Leadership gallery (q=78) and the Impact journey (q=70)
  were requesting rejected sizes. Both now use q=75.
- The Impact journey falls back to the original image (interactup.in sends `Access-Control-Allow-Origin: *`) if the
  optimiser is unavailable, as the Leadership gallery already did.
