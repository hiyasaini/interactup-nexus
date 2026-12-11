import { OFFICIAL } from "./links";

export type OppCategory =
  | "Public speaking"
  | "Debates"
  | "Competitions"
  | "Workshops"
  | "Wellness sessions"
  | "Networking"
  | "Startup challenges"
  | "Volunteering"
  | "Institutional programmes"
  | "Partner opportunities";

export type OppStatus =
  /** Listed by InteractUp as ongoing/recurring; join through the official channel. */
  | "Ongoing (as listed)"
  /** Listed on the official site but no date is published. */
  | "Listed — dates not published"
  /** Enquiry-based programme, scheduled per cohort. */
  | "By enquiry"
  | "Invite only";

export interface Opportunity {
  id: string;
  title: string;
  category: OppCategory;
  audiences: ("Students" | "Professionals" | "Founders" | "Creatives" | "Colleges" | "Companies")[];
  status: OppStatus;
  date: string; // never invented
  mode: "Online" | "Offline" | "Online & offline" | "New Delhi (offline)";
  summary: string;
  details: string;
  cta: { label: string; href: string };
  source: string;
}

const NO_DATE = "No date published — confirm on WhatsApp";

export const OPPORTUNITIES: Opportunity[] = [
  {
    id: "debate-impromptu",
    title: "Impromptu Debates & Stage Presence",
    category: "Competitions",
    audiences: ["Students", "Professionals", "Creatives"],
    status: "Listed — dates not published",
    date: NO_DATE,
    mode: "Online",
    summary: "Get a surprise topic, share your ideas in 2 minutes and compete for a winner badge.",
    details:
      "A short, supportive impromptu speaking challenge from the official competitions list. The official site badges it \"Active Competition\" but publishes no date.",
    cta: { label: "Register via official WhatsApp", href: OFFICIAL.whatsappCommunity },
    source: "interactup.in · Active Competitions",
  },
  {
    id: "wellness-mixer",
    title: "Connect Circle Wellness Mixer",
    category: "Wellness sessions",
    audiences: ["Students", "Professionals", "Creatives"],
    status: "Listed — dates not published",
    date: NO_DATE,
    mode: "Online",
    summary: "A curated wellness session: share stories, play bonding games, meet people who support your goals.",
    details: "Listed on the official site as a \"Live Workshop\". Registration uses the Connect Circle form.",
    cta: { label: "Connect Circle form", href: OFFICIAL.connectCircleForm },
    source: "interactup.in · Active Competitions",
  },
  {
    id: "casing-challenge",
    title: "Collaborative Soft Skills Casing Challenge",
    category: "Competitions",
    audiences: ["Students", "Professionals"],
    status: "Listed — dates not published",
    date: NO_DATE,
    mode: "Online",
    summary: "Solve practical business and social problems in friendly groups of 3.",
    details: "Listed as an \"Ongoing Challenge\". Builds team leadership, communication and collaboration.",
    cta: { label: "Join via official WhatsApp", href: OFFICIAL.whatsappCommunity },
    source: "interactup.in · Active Competitions",
  },
  {
    id: "weekend-showcases",
    title: "Weekend Active Showcases",
    category: "Debates",
    audiences: ["Students", "Professionals", "Creatives", "Founders"],
    status: "Ongoing (as listed)",
    date: "Every weekend (as listed)",
    mode: "Online",
    summary: "Weekend debates, speech contests and open fluency rounds.",
    details: "Saturday and Sunday speaking games. Consistent attendance leads into mentorship circles and offline meetups.",
    cta: { label: "Official WhatsApp", href: OFFICIAL.whatsappCommunity },
    source: "interactup.in · initiatives",
  },
  {
    id: "fluency-coaching",
    title: "Certified Fluency Coaching",
    category: "Public speaking",
    audiences: ["Students", "Professionals"],
    status: "Ongoing (as listed)",
    date: "Weekly batches · Mon / Wed / Fri (as listed)",
    mode: "Online",
    summary: "4-person batches led by Mrs. Shweta Shukla for stage fear and fluency.",
    details: "Batch size is limited to 4 for personal diagnostic feedback. Seat availability changes — apply to check.",
    cta: { label: "Apply on the official form", href: OFFICIAL.fluencyForm },
    source: "interactup.in · application portal",
  },
  {
    id: "speaking-community",
    title: "30-Second Speaking Challenge Community",
    category: "Public speaking",
    audiences: ["Students", "Professionals", "Creatives"],
    status: "Ongoing (as listed)",
    date: "Open community",
    mode: "Online",
    summary: "Share your Voice Studio attempts and practise with peers.",
    details: "The WhatsApp group linked from the official Speak Booth.",
    cta: { label: "Join the speaking community", href: OFFICIAL.speakingChallengeCommunity },
    source: "interactup.in · Speak Booth",
  },
  {
    id: "theatre",
    title: "Weirdo Theatre Collective",
    category: "Workshops",
    audiences: ["Creatives", "Students"],
    status: "Ongoing (as listed)",
    date: "Weekend practice (as listed)",
    mode: "Online",
    summary: "Script-reading, writing and live acting meetups. Beginners welcome.",
    details: "Virtual script workshops, performance rounds and body-language exercises.",
    cta: { label: "Theatre form", href: OFFICIAL.theatreForm },
    source: "interactup.in · application portal",
  },
  {
    id: "mind-nutrients",
    title: "Mind Nutrients Peer Network",
    category: "Workshops",
    audiences: ["Students", "Professionals", "Founders"],
    status: "Invite only",
    date: "Weekly sessions (as listed)",
    mode: "Online",
    summary: "Groups of 6–7; each member teaches a topic in 10 minutes.",
    details: "Applications are reviewed; batches are invite-only.",
    cta: { label: "Apply for an invite", href: OFFICIAL.mindNutrientsForm },
    source: "interactup.in · Mind Nutrients",
  },
  {
    id: "startup-group",
    title: "Start-Up Group & Co-founder Matching",
    category: "Startup challenges",
    audiences: ["Founders", "Students"],
    status: "Ongoing (as listed)",
    date: "Weekly check-ins (as listed)",
    mode: "Online",
    summary: "Weekly peer check-ins, MVP testing, co-founder matchmaking and venture pitching.",
    details: "Submit your idea outline and the skills you need on the official pitch form.",
    cta: { label: "Submit pitch on official form", href: OFFICIAL.pitchDeckForm },
    source: "interactup.in · Startup Launchpad",
  },
  {
    id: "social",
    title: "InteractUp Social — volunteering",
    category: "Volunteering",
    audiences: ["Students", "Professionals", "Creatives"],
    status: "Ongoing (as listed)",
    date: "Monthly projects (as listed)",
    mode: "Online & offline",
    summary: "Donation drives, youth mental-health support and community service.",
    details: "The grassroots social-welfare arm of InteractUp.",
    cta: { label: "Official WhatsApp", href: OFFICIAL.whatsappCommunity },
    source: "interactup.in · initiatives",
  },
  {
    id: "pro-networking",
    title: "Professionals Groups (MBA / Non-MBA)",
    category: "Networking",
    audiences: ["Professionals"],
    status: "Ongoing (as listed)",
    date: "City meetups — dates announced on WhatsApp",
    mode: "Offline",
    summary: "Local city networking meetups and corporate chapters.",
    details: "Two separate forms for MBA/CA and non-MBA professionals.",
    cta: { label: "MBA / CA form", href: OFFICIAL.professionalsMbaForm },
    source: "interactup.in · application portal",
  },
  {
    id: "immersion",
    title: "University Immersion Programme — New Delhi",
    category: "Institutional programmes",
    audiences: ["Colleges"],
    status: "By enquiry",
    date: "Scheduled per cohort (2–7 days)",
    mode: "New Delhi (offline)",
    summary: "Multi-day experiential programme: live market challenge, mind games, workshops, Delhi exposure.",
    details: "From ₹3,000 per student per day, all-inclusive; final quotes are customised.",
    cta: { label: "Open programme page", href: "/immersion" },
    source: "interactup.in/immersion.html",
  },
  {
    id: "partner",
    title: "Brand & corporate partnerships",
    category: "Partner opportunities",
    audiences: ["Companies"],
    status: "By enquiry",
    date: "Year-round",
    mode: "Online & offline",
    summary: "Sponsorship, speaker sessions and collaborations with a student community.",
    details: "The official site handles partnership queries over WhatsApp.",
    cta: { label: "Partner enquiry", href: "/partners#companies" },
    source: "interactup.in · application portal (partnership queries)",
  },
];
