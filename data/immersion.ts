/** Content of https://www.interactup.in/immersion.html (verified 7 Dec 2026). */

export const IMMERSION_RATE_PER_STUDENT_DAY = 3000; // ₹, "starting from", all-inclusive
export const IMMERSION_MIN_COHORT = 20;
export const IMMERSION_DAY_PRESETS = [2, 4, 7] as const;

export const PEDAGOGY = [
  { step: "Applied Simulation", text: "Ambiguous briefs, live markets and constrained resources." },
  { step: "Facilitated Debrief", text: "External trainers review decisions, biases and team dynamics." },
  { step: "360° Observation", text: "Continuous tracking of leadership, composure and analytical clarity." },
  { step: "Faculty Insights", text: "A qualitative cohort summary of strengths and growth areas for the institution." },
];

export const COMPETENCIES = [
  "Leadership & Decision-Making",
  "Teamwork & Collaboration",
  "Critical Thinking & Logic",
  "Communication & Negotiation",
  "Creativity & Innovation",
  "Adaptability & Composure",
  "Entrepreneurial Initiative",
  "Analytical & Data Reasoning",
  "Digital & Technical Fluency",
  "Ethical Judgement",
  "Executive Stage Presence",
  "Crisis & Resource Management",
];

export const BEHAVIOURAL_DIMENSIONS = [
  "Leadership & Ownership",
  "Confidence & Expression",
  "Initiative & Risk-Taking",
  "Emotional Intelligence",
  "Negotiation & Tact",
  "Pressure Decisions",
  "Team Accountability",
];

export const WORKSHOPS = [
  { name: "Personality & Leadership Workshops", text: "Led by external trainers, focused on self-awareness and executive presence." },
  { name: "AdMack", text: "Turn an unexpected product brief into a persuasive advertising campaign." },
  { name: "Business Pitch", text: "Turn a raw concept into a structured pitch under time constraints." },
  { name: "The Spotlight Arena & Creative Showdown", text: "Spontaneous public speaking plus unconventional team execution challenges." },
];

export const MARKET_SKILLS = [
  "Entrepreneurial Opportunity Spotting",
  "Quantitative Pricing & Margins",
  "Live Stakeholder Negotiation",
  "Resource & Capital Optimisation",
  "Customer & Market Discovery",
  "Digital & Pitch Analytics",
];

export type GameCat = "strategy" | "technical" | "leadership";
export const MIND_GAMES: { title: string; cat: GameCat; focus: string; fit: string; desc: string }[] = [
  { title: "The Sealed Brief", cat: "strategy", focus: "Information-Based Strategy", fit: "All Disciplines", desc: "Teams decode incomplete briefs under shifting constraints to formulate a coherent, defensible strategy." },
  { title: "Blind Commander", cat: "leadership", focus: "Communication & Coordination", fit: "Management & Engineering", desc: "Tests clarity, trust and precision when instructions must flow without direct visual contact." },
  { title: "Survival Simulation", cat: "strategy", focus: "Resource Management", fit: "All Disciplines", desc: "Rapid prioritisation of scarce assets when every allocation carries a trade-off." },
  { title: "Build Under Pressure", cat: "technical", focus: "Creative & Technical Execution", fit: "Engineering & Design", desc: "Rapid ideation with hands-on structural or workflow prototyping against a ticking clock." },
  { title: "The Great Negotiation", cat: "leadership", focus: "Strategic Decision-Making", fit: "Management, Law & Policy", desc: "Multi-party negotiation balancing competition, alliances and InteractUp Credits." },
  { title: "The Final Code", cat: "strategy", focus: "Observation & Logic", fit: "All Disciplines", desc: "An analytical puzzle requiring observation, pattern recognition and teamwork." },
  { title: "The Market Pulse", cat: "technical", focus: "Quantitative & Pricing", fit: "Commerce & Management", desc: "A data-driven market simulation testing unit economics, demand forecasting and margins." },
  { title: "Digital & Tech Sprint", cat: "technical", focus: "Applied Technical Thinking", fit: "Computer Science & STEM", desc: "Teams architect a rapid digital workflow or AI-assisted solution for a real urban challenge." },
  { title: "Crisis Room Simulation", cat: "leadership", focus: "Crisis Leadership", fit: "Management & Media", desc: "Simulated PR, operational and stakeholder emergencies requiring calm, decisive action." },
  { title: "Boardroom Ethics Dilemma", cat: "leadership", focus: "Ethical Judgement", fit: "Law, Policy & MBA", desc: "Principled decision-making when commercial incentives clash with stakeholder trust." },
];

export const DELHI = [
  { name: "India Gate", tag: "National Landmark", text: "Civic monument along Kartavya Path for historical context and evening reflection." },
  { name: "Qutub Minar", tag: "UNESCO World Heritage", text: "12th-century sandstone tower and archaeological complex." },
  { name: "Humayun's Tomb", tag: "UNESCO World Heritage", text: "Mughal garden-tomb architecture with rich design perspective." },
  { name: "Lotus Temple", tag: "Architectural Icon", text: "White marble landmark surrounded by reflecting pools." },
  { name: "Red Fort (Lal Qila)", tag: "UNESCO World Heritage", text: "Historic Mughal citadel (subject to itinerary timing)." },
  { name: "Connaught Place", tag: "Commercial Hub", text: "Business, retail and architectural centre of New Delhi." },
  { name: "Janpath Market", tag: "Street Market", text: "A street market suited to real-world negotiation and observation." },
  { name: "Pradhanmantri Sangrahalaya", tag: "Intellectual Hub", text: "Interactive museum on modern Indian governance and leadership." },
  { name: "National Museum", tag: "Cultural Archive", text: "Galleries spanning five millennia of art and history." },
  { name: "Dilli Haat", tag: "Craft & Enterprise", text: "Open-air craft bazaar of regional artisans and micro-enterprise." },
  { name: "Lodhi Garden", tag: "Heritage Park", text: "15th-century park suited to outdoor reflection and group work." },
  { name: "Purana Qila & Rajghat", tag: "Historical Circuit", text: "Additional heritage and memorial destinations." },
];

export const ITINERARY = [
  {
    day: "Day 1",
    title: "Arrival, Workshops & Market Kickoff",
    items: [
      "Early-morning arrival in New Delhi & accommodation check-in",
      "Orientation, icebreakers and team-building challenges",
      "Expert-led interactive workshop & personality-based activities",
      "Strategic competitions and the initial Real Delhi Market Challenge",
      "Evening live singer performance with interactive jamming",
    ],
  },
  {
    day: "Day 2",
    title: "Market Mastery, Mind Games & Grand Finale",
    items: [
      "Market-based challenge execution & team competitions",
      "Curated mind games, technical sprints and decision-making arenas",
      "Guided Delhi sightseeing across key landmarks",
      "Open-stage student talent showcase",
      "Grand Finale with awards, prizes & InteractUp Credits",
    ],
  },
  {
    day: "Day 3",
    title: "Morning Check-Out (2-day cohorts)",
    items: ["Accommodation check-out by 11:00 AM", "Departure with faculty cohort debrief and post-immersion pathways"],
  },
  {
    day: "Days 3–7+",
    title: "Extendable Deep-Immersion Modules",
    items: [
      "Corporate, startup or NCR industry visits tailored to your department",
      "Multi-round hackathons, policy debates or quantitative case competitions",
      "Additional Delhi circuits (Pradhanmantri Sangrahalaya, National Museum, Dilli Haat)",
      "Final-day Grand Finale, faculty feedback debrief and departure",
    ],
  },
];

export const INCLUDED = [
  "Student accommodation arrangements",
  "Meals throughout the programme",
  "Structured immersion & market challenges",
  "Expert-led workshops & facilitators",
  "Behavioural tracking & InteractUp Credits",
  "Curated mind games & technical sprints",
  "Guided Delhi sightseeing itinerary",
  "On-ground coordination & all materials",
];

export const OUTCOMES = [
  "Stronger confidence and public communication",
  "Practical teamwork and leadership",
  "Sharper analytical decision-making",
  "Adaptability in unfamiliar environments",
  "Entrepreneurial and quantitative thinking",
  "Clear awareness of personal strengths",
  "Cross-campus and metropolitan exposure",
  "Access to future summits and arenas (subject to eligibility and selection)",
];

export function estimateCohort(students: number, days: number) {
  const perStudent = IMMERSION_RATE_PER_STUDENT_DAY * days;
  return { perStudent, cohort: perStudent * students };
}

export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
