import { OFFICIAL } from "./links";

export type NodeKey = "origin" | "voice" | "people" | "mind" | "build" | "impact";

export interface Initiative {
  id: string;
  name: string;
  node: NodeKey;
  cost: string;
  paid: boolean;
  cadence: string;
  /** 0 casual … 2 highly consistent; used to order matches by availability. */
  commitment: 0 | 1 | 2;
  summary: string;
  details: string;
  benefits: string[];
  applyUrl: string;
  audiences: Audience[];
}

export type Audience = "students" | "professionals" | "founders" | "creatives";

/** The nine initiatives defined in the official site data (app.js → initiativesData). */
export const INITIATIVES: Initiative[] = [
  {
    id: "connect-circle",
    name: "Connect Circle",
    node: "people",
    cost: "Free",
    paid: false,
    cadence: "Bi-weekly",
    commitment: 1,
    summary:
      "A peer-to-peer circle focused on emotional support, social wellness and deep human bonds — turning strangers into a supportive family.",
    details:
      "Curated batches of 10–12 peers sharing university experiences, life bottlenecks and weekly wins in a safe, judgment-free virtual circle. Designed for mental wellness.",
    benefits: ["Curated peer connects", "Bi-weekly online wellness catch-ups", "Offline social meetups", "100% free"],
    applyUrl: OFFICIAL.connectCircleForm,
    audiences: ["students", "professionals", "creatives"],
  },
  {
    id: "fluency-sessions",
    name: "Fluency Sessions",
    node: "voice",
    cost: "Free coaching",
    paid: false,
    cadence: "Weekly batches",
    commitment: 2,
    summary:
      "Small-group sessions led by certified trainer Mrs. Shweta Shukla to reduce public speaking anxiety and stage fear.",
    details:
      "Structured impromptu debates. Batch size is limited to 4 participants so every speaker gets personal diagnostic feedback.",
    benefits: ["Mon / Wed / Fri training slots", "Impromptu speaking games", "Body language tutoring", "Winner badges"],
    applyUrl: OFFICIAL.fluencyForm,
    audiences: ["students", "professionals"],
  },
  {
    id: "linkedin-branding",
    name: "LinkedIn Personal Branding",
    node: "people",
    cost: "Paid · ₹2,500 (as listed)",
    paid: true,
    cadence: "Lifetime access",
    commitment: 1,
    summary:
      "A collaborative mastermind group to build organic LinkedIn visibility and confident personal brands.",
    details:
      "Weekly content prompts, profile audit directories and organic amplification lists. Requires mutual support and engagement.",
    benefits: ["Profile header audits", "Feed-support network", "Joint mastermind sessions"],
    applyUrl: OFFICIAL.linkedinBranding,
    audiences: ["students", "professionals", "founders"],
  },
  {
    id: "mind-nutrients",
    name: "Mind Nutrients",
    node: "mind",
    cost: "Invite only",
    paid: false,
    cadence: "Weekly sessions",
    commitment: 2,
    summary:
      "An invite-only peer-learning network where builders take turns teaching complex modern topics to the group.",
    details:
      "Close-knit circles of 6–7 members. Every week, each member studies a new concept and teaches it in 10 minutes.",
    benefits: ["6 topics in about an hour each week", "Presentation practice", "Structured thinking under a timer"],
    applyUrl: OFFICIAL.mindNutrientsForm,
    audiences: ["students", "professionals", "founders"],
  },
  {
    id: "startup-group",
    name: "Start-Up Group",
    node: "build",
    cost: "Free",
    paid: false,
    cadence: "Weekly check-ins",
    commitment: 2,
    summary: "A launchpad for early-stage student founders to tackle operational blocks, brainstorm and co-build.",
    details:
      "Test ideas in real time, brainstorm marketing strategies, build minimum viable products and get support from fellow builders.",
    benefits: ["Co-founder matchmaking", "Fundraising strategy worksheets", "Accountability partners"],
    applyUrl: OFFICIAL.startupGroupWhatsapp,
    audiences: ["founders", "students"],
  },
  {
    id: "blueprint-syndicate",
    name: "Blueprint Syndicate",
    node: "build",
    cost: "Free partner programme",
    paid: false,
    cadence: "Execution-based",
    commitment: 1,
    summary: "Join the core team as partners to co-create, structure and launch new community projects.",
    details: "Hands-on ownership: project management, team leading, visual marketing and operations design.",
    benefits: ["Core-team operations experience", "Portfolio projects", "Leadership mentorship"],
    applyUrl: OFFICIAL.pitchDeckForm,
    audiences: ["founders", "students", "professionals"],
  },
  {
    id: "theatre-group",
    name: "Weirdo Theatre Collective",
    node: "voice",
    cost: "Free",
    paid: false,
    cadence: "Weekend practice",
    commitment: 0,
    summary: "A creative theatre collective for scriptwriters, actors and artists to express their voices.",
    details:
      "Open to absolute beginners. Creative expression, verbal projection and storytelling through virtual script-reading rounds.",
    benefits: ["Virtual script workshops", "Performance rounds", "Body language exercises"],
    applyUrl: OFFICIAL.theatreForm,
    audiences: ["creatives", "students"],
  },
  {
    id: "interactup-social",
    name: "InteractUp Social",
    node: "impact",
    cost: "Free impact group",
    paid: false,
    cadence: "Monthly projects",
    commitment: 0,
    summary: "The grassroots social welfare arm: donation drives, youth mental health support and community service.",
    details: "Join young changemakers to address local challenges while building empathy and leadership.",
    benefits: ["Volunteer chapters", "Leadership roles", "Community welfare badges"],
    applyUrl: OFFICIAL.whatsappCommunity,
    audiences: ["students", "professionals", "creatives"],
  },
  {
    id: "weekend-sessions",
    name: "Weekend Active Showcases",
    node: "voice",
    cost: "Free community",
    paid: false,
    cadence: "Every weekend",
    commitment: 0,
    summary: "Weekend debates, speech contests and open fluency rounds — the gateway to the community's Inner Circle.",
    details:
      "Speaking games on Saturday and Sunday. Consistent attendance is how members progress into mentorship circles and offline meetups.",
    benefits: ["Weekly speech and debate challenges", "Guest speaker workshops", "Winner certificates"],
    applyUrl: OFFICIAL.whatsappCommunity,
    audiences: ["students", "professionals", "creatives", "founders"],
  },
];

export const byId = (id: string) => INITIATIVES.find((i) => i.id === id);
