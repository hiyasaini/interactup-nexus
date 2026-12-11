# Phase 1 — Source audit of the official InteractUp website

Audited: 7 December 2026, using a real browser (JavaScript rendered) plus the site's
own `app.js` bundle and `immersion.html`.

Sources:
- https://www.interactup.in/ (single-page app; sections are hash views, not routes)
- https://www.interactup.in/immersion.html (separate HTML page)
- https://www.interactup.in/app.js (all homepage data and logic)

> The homepage has **no internal routes** other than `immersion.html`. Every other
> "page" is a hash view (`#booth`, `#streak`, …) inside one document.

## 1. Source inventory

| Section (official) | What exists today | Type | Audience | Official URL / anchor | NEXUS destination |
|---|---|---|---|---|---|
| Home Lounge | Hero "You don't have to be great to start…", 3 pillars, stats (14+ initiatives, 5000+ members, 100% free), competition cards, impact teaser | Informational | All | `#home` | `/` , `/about` |
| Growth promise / pillars | Supportive Peer Network; Fearless Impromptu Expression; Wellness & Authentic Bonds | Informational | All | `#home` | `/about` (ORIGIN) |
| Initiatives (data) | 9 initiatives with cost, duration, description, details, benefits, apply URL | Informational + external forms | Students, professionals, founders, creatives | `app.js → initiativesData` | `/connect`, `/people`, `/opportunities` |
| Speak Booth | 30-second challenge, 10 topics, mic, waveform, SpeechRecognition, fluency/relevance/WPM/filler scorecard, WhatsApp share | Live tool | Students | `#booth` | `/voice` (VOICE STUDIO) |
| Event Gallery | 19 items: 4 reels (mp4), 7 Leader Talks, 4 Debates & Battles, 4 Workshops & Meetups (png) with filters | Archive | All | `#gallery`, `/assets/gallery/*` | `/impact` (IMPACT MUSEUM) |
| Streak Arena | Ladder simulator: Newcomer → Bronze 2 → Bronze 1 → Silver 2 → Silver 1 → Gold 2 → Gold 1 (max). Win promotes one level; loss resets streak and sets "reclaim" — level kept, next win reclaims without promotion; Reset | Simulator | Students | `#streak` | `/streak` (STREAK VAULT) |
| LinkedIn portfolio builder | 5 accomplishment options, 1-sentence description, generate, copy, share | Tool | Students, professionals | `#streak` (post-formatter) | `/profile-forge` |
| Find Your Circle | 3 questions; mapping by priority (speaking / branding / friendship) else by profile | Tool | All | `#matchmaker` | `/people` (PEOPLE NETWORK) |
| Announcements | 3 items dated May 2026 (fluency slots; Bangalore meetup "next weekend"; 5,000 members milestone) | Informational (time-sensitive) | All | `#announcements` | Live Feed on `/` and `/about` — **marked archived** |
| National Core Committee | Directory says "Tenure Rosters & Profiles Under Curation"; tenure 2026–2027 names + roles appear in the portfolio-builder dropdown; benefits charter | Informational | Members, volunteers | `#committee` | `/leadership` |
| Startup Launchpad | Check-in guidelines, MVP testing, co-founder matchmaking, venture pitching, pitch deck form | Informational + external form | Founders | `#startup`, https://forms.gle/HYiU5XBBmQqhFTzx6 | `/build` (BUILD LAB) |
| Mind Nutrients | Groups of 6–7, study independently, teach in 10 minutes, invite-only | Informational + external form | Students, professionals | `#nutrients`, https://forms.gle/HPDf9FKAobU9k91t7 | `/mind` (LEARNING NODES) |
| Centralised Application Portal | 9 pathways (see §2) | External forms | All | `#portal` | `/connect` (ONE CONNECT HUB) |
| Active Competitions | 3 competitions in site data (badges: Active Competition, Live Workshop, Ongoing Challenge), no dates | Informational + external | Students | `#home` cards | `/opportunities` (RADAR) |
| Impact & Brand | "5,000+ students across 45+ premier colleges • 120+ public speaking & debate showcases" | Informational (organisation's claim) | All | `#impact` | `/impact`, `/about` |
| Member Portal | Login modal; profile, role, demerit pill, leaderboard, tasks, ratings, activity, demerits, logs, Career Vault, offer-letter request | Private app (Firebase) | Committee members | modal | `/member` |
| Admin Console | Modal reached via `#admin`/`#team` hash: points, demerits, warnings, committee/tenures, tasks & claims, ratings | Private app | Admins | modal | `/admin` |
| University Immersion | Full programme page (see §3) | Informational + estimator + WhatsApp proposal | Colleges | `/immersion.html` | `/immersion` |

## 2. Application pathways (verified hrefs from `app.js → renderPortal`)

| # | Pathway | Official description | URL |
|---|---|---|---|
| 1 | InteractUp WhatsApp Official | Main entry point to communicate, interact and join weekend debates | https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0 |
| 2 | Connect Circle Registration | Curated emotional wellness circles of 10–12 peers | https://forms.gle/EJ5njy2RpcLyCZdo7 |
| 3 | Certified Fluency Coaching | Place in Shweta Shukla's weekly 4-person coaching | https://forms.gle/SZy3e6jAoV2F4b1NA |
| 4 | LinkedIn Personal Branding | Paid lifetime access (site lists ₹2,500) | https://lnkd.in/dD9iUi76 |
| 5 | Mind Nutrients Peer Network | Invite-only weekly micro-sharing network | https://forms.gle/HPDf9FKAobU9k91t7 |
| 6 | Blueprint Syndicate Partners | Co-create business ideas, co-lead projects | https://forms.gle/HYiU5XBBmQqhFTzx6 |
| 7 | Weirdo Theatre Collective | Writing, script-reading, live acting meetups | https://forms.gle/PW6s6u4vn4RMKpxs8 |
| 8 | Professionals Group (MBA) | MBA/CA city networking meetups | https://forms.gle/VrsZXdP883nYTSEh6 |
| 9 | Professionals Group (Non-MBA) | Local corporate chapters and referrals | https://forms.gle/LbWEk6DzjZNLBHP2A |

Other verified links: speaking-challenge WhatsApp group
https://chat.whatsapp.com/DP8whg5bU2RAB50nalQCEU?mode=ac_t · WhatsApp contact
https://wa.me/918383848516 · Start-Up Group (pre-filled WhatsApp) · Immersion
"Open WhatsApp Now" https://api.whatsapp.com/send?phone=918383848516.

Note: the official Blueprint Syndicate pathway and the Startup "Submit Pitch Deck" button
point to the **same** Google Form. Preserved as-is and flagged for the organisation.

## 3. University Immersion Programme (immersion.html)

- Hero: 2–7 days (flexible) · cohort 20+ students · New Delhi · from ₹3,000 / student / day.
- Pedagogy: Applied Simulation → Facilitated Debrief → 360° Observation → Faculty Insights.
- 12 competencies; 7 behavioural dimensions; InteractUp Credits (fictional in-programme currency).
- Workshops: Personality & Leadership Workshops, AdMack, Business Pitch, Spotlight Arena & Creative Showdown.
- Real Delhi Market Challenge (6 skills) and 10 Mind Games with category, focus, fit and description.
- Delhi exposure: 12 named destinations; evenings: live music, open stage, grand finale.
- Post-immersion: International Youth Summit (Dec edition), Special Winners' Arena — subject to eligibility.
- Itinerary: Day 1, Day 2, Day 3 check-out by 11:00 AM, extendable days 3–7+.
- Estimator: per student = ₹3,000 × days; cohort = per student × cohort size; default 20 students, 2/4/7 days. Quotes vary with accommodation tier, custom workshops, NCR visits.
- Proposal: fields University, Coordinator, Official email, Phone/WhatsApp, Cohort size, Preferred month → continues to WhatsApp (no server endpoint).

## 4. Verification status and decisions

| Item | Status | How NEXUS handles it |
|---|---|---|
| 5,000+ members, 14+ initiatives, 45+ colleges, 120+ showcases, 400+ casing outlines, 300+ students helped | Claimed by InteractUp, not independently verified | Shown with "as stated by InteractUp" attribution |
| May 2026 announcements | Time-sensitive; "next weekend" and "2 slots left" cannot be current in Dec 2026 | Shown in Live Feed as **Archived · May 2026**, never as active |
| Three competitions | Present in site data, **no dates** published | Radar status "Listed — dates not published" with the official link |
| Committee 2026–27 names and roles | Visible on the public site but directory says "under curation"; no photos, no descriptions | First name + role only, badge "pending organisation approval", no photos |
| Board Share & 20-year Profit Endowment, Community Fund, offer letters, LOR | Described on site; terms not independently confirmed | Listed as "described by InteractUp — not a guarantee; terms to be confirmed by the organisation" |
| Gallery photographs and reels | Hosted by InteractUp at `/assets/gallery/` | Loaded from the official host (not re-hosted); request approved originals before launch |
| Streak ladder | Verified in code | Reproduced exactly; demo only, no certificates issued |
| Find Your Circle mapping | Verified in code | Reproduced as the base layer; NEXUS adds commitment-based ordering and explains it |
| Pricing ₹3,000/student/day | Verified on immersion page | Used as "starting from"; final quotes customised |

## 5. Security observations on the current site (for the organisation)

- The member portal and admin console are client-side modals backed by a Firebase project;
  the Firebase web config and admin passcode handling live in the public `app.js`.
  Accountability data (demerits, warnings, ratings) structures are in the public bundle.
- `READ_ONLY_SHOWCASE_MODE` and hash-triggered admin prompts are front-end-only controls.
- NEXUS does **not** reproduce this mechanism. It uses Supabase Auth, server-side checks in
  route handlers/server actions, and Row Level Security (see `supabase/migrations`).
  Passcodes, config values and personal data from the old bundle were not copied.

## 6. Missing information (needs the organisation)

- Dates and current status for competitions, chapters and fluency slots.
- Approved photographs and bios for committee members.
- Names/descriptions for all "14+" initiatives (only 9 are defined in the site data).
- Social links (footer shows "@INTERACTUP" with no URL).
- Written terms for any financial or career benefit.
- Any approved logo files in vector form (only `logo.png` is public).
