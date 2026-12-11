/**
 * National Core Committee, tenure 2026–2027.
 *
 * Source: https://www.interactup.in/committee — names, roles, portraits and taglines exactly as
 * InteractUp publishes them (checked 9 Dec 2026). Ankur, Tauheed and Dhruv have no portrait on the
 * official site, so none is shown. No surnames or contact details are published here.
 * In production the directory reads `committee_members` where `is_public = true`.
 */
export interface CommitteeMember {
  id: string;
  name: string;
  role: "President" | "General Secretary" | "Core Member";
  tenure: string;
  verified: false;
  /** The member's tagline on the official committee page, e.g. "Meticulous Planner | Operational Anchor". */
  tagline?: string;
  /** Official portrait (https://www.interactup.in/assets/images/committee/…), when one is published. */
  photo?: string | null;
}

const T = "2026–2027";
const PHOTO = (file: string) => `https://www.interactup.in/assets/images/committee/${file}.png`;
const m = (name: string, role: CommitteeMember["role"], tagline: string, photo = true): CommitteeMember => ({
  id: name.toLowerCase(),
  name,
  role,
  tenure: T,
  verified: false,
  tagline,
  photo: photo ? PHOTO(name.toLowerCase()) : null,
});

/** In the official site's order. */
export const COMMITTEE: CommitteeMember[] = [
  m("Megha", "President", "Energetic | People-oriented | Cultivated mind"),
  m("Nayna", "General Secretary", "Stoic | Levelheaded optimistic voice | Resolute leader"),
  m("Farahan", "Core Member", "Curious Initiator | Vocal Visionary"),
  m("Nishita", "Core Member", "Driven Dreamer | Articulate Organizer"),
  m("Indhuja", "Core Member", "Dynamic Explorer | Tech Catalyst"),
  m("Deven", "Core Member", "Resourceful Strategist | Inspiring Collaborator"),
  m("Sai", "Core Member", "Meticulous Planner | Operational Anchor"),
  m("Ananya", "Core Member", "Eloquent Communicator | Community Builder"),
  m("Somyaditya", "Core Member", "Proactive Networker | Growth Catalyst"),
  m("Vedika", "Core Member", "Empathetic Mentor | Creative Thinker"),
  m("Ankur", "Core Member", "Dedicated Student Leader | Empowering Peers", false),
  m("Tauheed", "Core Member", "Active Contributor | Youth Engagement Catalyst", false),
  m("Dhruv", "Core Member", "Strategic Thinker | Initiative Driver", false),
  m("Nikhil", "Core Member", "Energetic | People-oriented | Cultivated mind"),
];

export const TENURES = [T];

/** Privileges as described on the official site. Nothing here is a guarantee. */
export const PRIVILEGES: { title: string; text: string; kind: "career" | "financial" | "network" }[] = [
  { title: "Executive Offer Letter", text: "An appointment letter certifying tenure, role and community credentials.", kind: "career" },
  { title: "Certificate of Tenure Completion", text: "Awarded on successful completion of a tenure, with a verification code.", kind: "career" },
  { title: "Letter of Recommendation", text: "Written on the basis of performance, initiative and appreciation standing during tenure.", kind: "career" },
  { title: "Executive Alum Guild", text: "Access to the closed alumni directory and future alumni initiatives.", kind: "network" },
  { title: "Board Share & 20-Year Profit Endowment", text: "Described on the current site as annual distributions from a Special Board Fund, allocated by points, contribution, position and standing.", kind: "financial" },
  { title: "Community Fund", text: "Described on the current site as a yearly pool distributed at the end of tenure in the ratio of contribution.", kind: "financial" },
];
