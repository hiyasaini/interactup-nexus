# Feature, preservation and limitation checklist

✅ built and tested · 🟡 built, needs external configuration or real-device testing · ⛔ not done

## Original functionality preserved

| Original feature | NEXUS | Status |
|---|---|---|
| About, mission, growth promise, 3 pillars, free positioning | `/about` | ✅ |
| Initiative directory (9 defined initiatives) | `/about#initiatives`, `/people` | ✅ |
| Speak Booth (topic, mic, 30 s, waveform, transcription, WPM, fillers, fluency, relevance, retry, WhatsApp share) | `/voice` | ✅ (relevance shown as a labelled heuristic) |
| Event gallery: Leader Talks, Debates, Reels, Workshops (19 items) | `/impact` | ✅ |
| Certificate streak ladder (Newcomer → Gold 1, pause on loss, reclaim, reset, feed) | `/streak` | ✅ exact official rules |
| LinkedIn portfolio builder (5 accomplishments, copy, share) | `/profile-forge` | ✅ + tones + PNG |
| Find Your Circle (3 questions, official mapping) | `/people` | ✅ + explanations |
| Announcements & newsletters | Live Feed on `/`, `/about` | ✅ May 2026 posts archived |
| National Core Committee directory, tenures, benefits | `/leadership` | 🟡 names pending approval; no photos |
| Startup Launchpad (guidelines, MVP, co-founder matching, pitching, deck) | `/build` | ✅ (🟡 storage needs Supabase) |
| Mind Nutrients (6–7, 10 minutes, invite-only, topics) | `/mind` | ✅ |
| Centralised application portal (9 pathways) | `/connect` | ✅ all links verified (switchboard layout; e2e checks all 9 URLs) |
| Competitions (3) | `/opportunities` | ✅ marked "dates not published" |
| University Immersion (all sections, estimator, proposal) | `/immersion` | ✅ |
| Member portal (profile, points, demerits, leaderboard, tasks, claims, reviews, logs, Career Vault, offer letter) | `/member` | 🟡 built + RLS tested; needs Supabase |
| Admin console (members, tenures, directory, tasks, claims, points, warnings, demerits, reviews, competitions/content, vault, exports, applications) | `/admin` | 🟡 built + RLS tested; needs Supabase |
| WhatsApp pathways (community, speaking group, contact) | site-wide | ✅ |

## New NEXUS features

| Feature | Status |
|---|---|
| Cinematic homepage opening: abstract living neural network (not an anatomical brain) grows in six beats from one particle to six clusters, then the INTERACTUP identity; story captions; skip; once per visit; interactive (pointer glow, click wave, drag, cluster hover/select); 2D canvas on phones; still frame for reduced motion | ✅ |
| NEXUS Explorer 3D: six distinct cluster identities, camera fly-to, lit links | ✅ |
| Voice Studio 3D: holographic mic driven by real microphone amplitude | ✅ |
| People Network 3D graph with animated recommendation paths | ✅ |
| Build Lab 3D blueprint with the five venture stages | ✅ |
| Learning Nodes 3D crystals + circle-of-seven teaching model | ✅ |
| Impact Museum 3D photo journey driven by GSAP ScrollTrigger | ✅ (photos load on a live deployment) |
| Streak Vault metallic 3D medals with level-up bursts | ✅ |
| Opportunity Radar 3D disc with clickable markers | ✅ |
| Partner Connect four 3D portals | ✅ |
| Graceful fallback (no WebGL, software WebGL, reduced motion) + low-power mode | ✅ |
| NEXUS Explorer + plain-list navigation | ✅ |
| Network Pulse (verified structure only, no fake activity) | ✅ |
| Challenge Engine (6 categories, timer, checklist, shareable PNG) | ✅ |
| Opportunity Radar (search, category, audience, status, dialog, empty/loading states) | ✅ |
| Partner Connect (4 audiences + enquiry form) | ✅ (🟡 storage needs Supabase) |
| 10-minute teach timer | ✅ |
| Site search (⌘K) | ✅ |
| Synthesised sound design (one musical scale, shared reverb): every press like the original site, node notes, navigation sweeps, unlock arpeggios, ambient soundtrack; **on from the first click** (ambient opt-in), with a remembered toggle and volume | ✅ |
| Site-wide interaction layer: reactive constellation, cursor links to controls, click bursts, magnetic buttons, card spotlights, decoding labels, reactive hero title, page transitions, progress bar, film grain | ✅ |
| Audit log, CSV export, appeal workflow, opt-in matching table | ✅ schema / 🟡 UI for matching not built |

## Known limitations

- **3D on real phones** has not been profiled. Low-power devices get a lighter scene; devices without a
  GPU get the 2D constellation.
- **Gallery media** loads from interactup.in. If that host changes, the archive breaks. Approved
  originals should be self-hosted.
- **Speech recognition** works in Chrome and Edge only. Safari and Firefox users record and type a
  transcript.
- **"Topic relevance"** is a keyword-overlap heuristic, labelled as such. It does not judge quality.
- **Blender/GLB/Spline/Rive assets** were not used: every 3D object (microphone, medals, portals,
  crystals, prototypes) is built procedurally in code, so there are no model files to download.
- **Clash Display** isn't distributed on npm; Syne (self-hosted via Fontsource) is used for the giant
  editorial headlines instead.
- **Member-to-member matching** has its database table and RLS, but no interface. It should only be
  switched on with a privacy notice and explicit consent.
- **Rate limiting** relies on Supabase defaults plus a honeypot. Add a CAPTCHA (for example Turnstile)
  if spam appears.
- **Fonts** use Space Grotesk and Inter (self-hosted via Fontsource). Clash Display was optional and not used.
- **GSAP ScrollTrigger** drives the Impact Museum's pinned 3D journey; Motion handles component-level
  animation. GSAP loads only on that page.
- **Lighthouse** numbers are from the 2D fallback path (see TESTING.md). Simulated LCP on some pages is
  3–4 s although observed LCP is under 1 s.
- **Sound default**: changed at the client's request (8 Dec 2026): interface sounds are on from the first
  click, as on the original site (the brief had asked for off). Nothing plays before a gesture; the ambient
  soundtrack stays opt-in; one click in the header switches sounds off and the choice is remembered.

## Needs InteractUp's input

Approved committee photos and bios; current dates for competitions and chapters; written terms for any
financial benefit; social media links; names of the remaining "14+" initiatives; vector logo files.

## Hackathon submission checklist

- [x] Source code (Next.js, TypeScript) — this repository
- [x] Audit of the official site — `docs/AUDIT.md`
- [x] SQL migrations with RLS — `supabase/migrations/`
- [x] `.env.example`
- [x] README with setup and Vercel deployment
- [x] Testing report — `docs/TESTING.md`
- [x] Walkthrough video script — `docs/WALKTHROUGH.md`
- [x] Feature and limitation checklist — this file
- [ ] Push to GitHub (your account)
- [ ] Deploy to Vercel and add the live URL here
- [ ] (Optional) connect Supabase and repeat the RLS tests on it
- [ ] Record the walkthrough video
- [ ] Check the Round 1 rules for any extra items (team details, slides, form)

## UI polish pass (design review)
- [x] Home: Voice Studio teaser button no longer overlaps copy; waveform sits at the card's foot
- [x] Home: node-index arrows aligned to the right column on desktop
- [x] `/connect`: nine identical cards replaced by a switchboard (filters, list, sticky detail panel; inline detail on mobile)
- [x] `/about`: pillar numerals raised to readable contrast
- [x] Mobile `/connect`: no horizontal overflow at 390px

## Visual quality and experience overhaul
- [x] Fluid full-width layout (no fixed 1280px column); checked at 1440/1920/2048/tablet/phone, no horizontal scroll
- [x] Homepage split composition: headline zone + unobstructed network zone; stacked on tablet/phone
- [x] Rich 3D: PBR metal/glass/pearl, emissive details, environment light, rim light, soft shadows, selective bloom
- [x] Voice microphone, Build prototype and Mind crystals rebuilt; Radar, Partners, Explorer, People, Streak upgraded
- [x] Labels never overlap (priority-based placement); none clipped
- [x] Distinct cluster personalities on the homepage network
- [x] Intro: darkness → point of light → sound invitation → first pulse → connections → expansion → six coloured
      clusters → camera reveal → identity → headline; skippable, once per visit, reduced-motion safe
- [x] Audio off by default; explicit "Enter with sound"; intro cues; graceful fallback if audio is unavailable
- [x] Unverified statistics removed from headline positions; quoted with attribution only
- [x] Impact Museum: editorial chapters, chapter navigation, balanced media frames

## Final experience, navigation and cinematic polish
- [x] Every dropdown opens fully inside the viewport (tested 1920→1024 wide, 560→1080 tall); header never overflows
- [x] Impact Museum restored to its earlier design from Git; only usability fixes applied
- [x] ~12 s cinematic opening in four scenes with a progressive identity reveal
- [x] Synchronised original sound design; sound on by default; honest autoplay gate with "Enter silently"; mute persisted
- [x] Intro replays on refresh / direct visit, not on internal navigation; skip goes straight in; reduced motion respected
- [x] Navigation measured and made ~2.5× faster; immediate click feedback
- [x] All routes audited at 1920×1080, 1440×900, 1024×768, 768×1024 and 390×844

## Final release — design freeze and production quality (8 Dec 2026)
- [x] Checkpoint: `git tag release-checkpoint` on the last delivered version before any change
- [x] Opening skipped under `next dev` (React Strict Mode double mount) — fixed; verified in dev and production
- [x] Impact photo frames rendered white (material compiled without a texture) — fixed
- [x] Partners portals clipped at phone width — 2×2 grid with fitted camera on narrow stages
- [x] Leaving a 3D page: canvases stop drawing the instant an internal link is clicked
- [x] Background prefetch spread over idle periods (mobile Lighthouse `/` 71 → 78–83, `/impact` 55 → 71–72)
- [x] Opening story clock keeps real-time pace down to 4 fps (sound stays in sync on weak devices)
- [x] Audio engine rebuilt after a remount instead of reusing a closed context
- [x] Removed three.js deprecation (PCFSoftShadowMap) warning
- [x] Accessibility: SVG network buttons named by their visible text; Connect node labels ≥ 4.5:1 contrast
- [x] New tests: release e2e (34), visual regression (38), WebGL/memory release, dev-mode audit
- [ ] Real-device checks that cannot run here: real autoplay blocking in Chrome/Safari/Firefox, speaker
      listening test of the sound mix, GPU profiling of the 3D scenes on mid-range phones

## Final website polish (9 Dec 2026)
- [x] Build Lab and The Table — structured stage rail and panel, caption no longer clipped, "How it works" as a real table, styled dropdowns
- [x] Impact Page and Video Thumbnail Rail — reels rail with real frame thumbnails, hover preview, real durations; archive shows whole posters and video frames
- [x] Voice / Mic Experience — mic check, spectrum halo from real audio, idle / ready / listening / processing / result states, envelope replay
- [x] Leadership Page — official portraits and taglines, featured leads, portrait grid, hover motion
- [x] Grow / Learning Node — richer crystals, halos, floor rings, no blown-out whites; labels readable and stable
- [x] Profile Forge Achievement Glow — golden glow on hover, focus, press and selection
- [x] Opportunity Radar 3D Object — camera fitted to the container; bevelled base; never leaves its frame
- [x] Partner Connect — stage floor, light pools, horizon, floating portals; repeated sponsorship line removed
- [x] University Immersion Metrics — figures verified against the official site; digits rendered clearly sitewide
- [x] About / Interactive Section — hero no longer half-fades or collides on short screens; About headline completes its reveal
- [x] Member Portal / Login — no surprise redirect; one designed front door; admin still protected
- [x] Home, Discover and All Cards — anchors land below the header; consistent card depth and focus states
- [x] Opening Animation — starts by itself, ~15.6 s, readable line timing, watchdog completion
- [x] Audio Synchronisation — every caption and identity line has its own tone, fired from the render clock, once
- [x] Audio Preference Persistence — muting (header or opening pill) remembered; never forced on
- [x] Navigation Performance — measured; prefetch staggered; WebGL pauses on click
- [x] Refresh Behaviour — replays on refresh / direct visit; no replay on internal navigation
- [x] Responsive Design — 19 routes × 5 sizes, no overflow
- [x] Technical Testing — tsc, eslint, build, 136 + 61 browser checks, visual, WebGL, dev mode, RLS, Lighthouse
- [ ] Needs a real browser: reel thumbnails (sandbox cannot decode video), the sound mix on speakers, official photos
