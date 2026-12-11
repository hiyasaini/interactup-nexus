import type { NodeKey } from "./initiatives";

export interface NavLink {
  href: string;
  label: string;
  desc: string;
}
export interface NavGroup {
  label: string;
  href?: string;
  links?: NavLink[];
}

export const NAV: NavGroup[] = [
  { label: "Home", href: "/" },
  {
    label: "Discover",
    links: [
      { href: "/explore", label: "NEXUS Explorer", desc: "Navigate the network node by node" },
      { href: "/impact", label: "Impact Museum", desc: "Talks, debates, reels and meetups" },
      { href: "/leadership", label: "Leadership Network", desc: "National Core Committee" },
    ],
  },
  {
    label: "Experience",
    links: [
      { href: "/voice", label: "Voice Studio", desc: "The 30-second speaking challenge" },
      { href: "/challenges", label: "Challenge Engine", desc: "Pitch, defend, explain — against the clock" },
      { href: "/streak", label: "Streak Vault", desc: "How the certificate ladder works" },
    ],
  },
  {
    label: "Grow",
    links: [
      { href: "/people", label: "People Network", desc: "Find your circle in three questions" },
      { href: "/mind", label: "Learning Nodes", desc: "Mind Nutrients peer teaching" },
      { href: "/build", label: "Build Lab", desc: "Startup launchpad and co-founder matching" },
      { href: "/profile-forge", label: "Profile Forge", desc: "Turn real wins into a LinkedIn post" },
    ],
  },
  {
    label: "Opportunities",
    links: [
      { href: "/opportunities", label: "Opportunity Radar", desc: "Competitions, workshops, programmes" },
      { href: "/connect", label: "One Connect Hub", desc: "All nine official application pathways" },
    ],
  },
  {
    label: "Partners",
    links: [
      { href: "/partners", label: "Partner Connect", desc: "Students, colleges, companies, communities" },
      { href: "/immersion", label: "University Immersion", desc: "New Delhi programme and cohort estimator" },
    ],
  },
  { label: "About", href: "/about" },
];

export interface NexusNode {
  key: NodeKey;
  label: string;
  tagline: string;
  href: string;
  color: string;
  includes: string[];
}

export const NODES: NexusNode[] = [
  { key: "origin", label: "ORIGIN", tagline: "Who we are, why we exist and our growth promise.", href: "/about", color: "#4F8BFF", includes: ["About", "Mission", "Growth promise"] },
  { key: "voice", label: "VOICE", tagline: "Speak fearlessly: the 30-second booth, debates and fluency.", href: "/voice", color: "#38D9F5", includes: ["Voice Studio", "Fluency Sessions", "Weekend Showcases"] },
  { key: "people", label: "PEOPLE", tagline: "Find your circle, build real friendships and networks.", href: "/people", color: "#895BFF", includes: ["Find Your Circle", "Connect Circle", "Professionals Groups"] },
  { key: "mind", label: "MIND", tagline: "Learn by teaching: Mind Nutrients and wellness.", href: "/mind", color: "#B48CFF", includes: ["Mind Nutrients", "10-minute teaching"] },
  { key: "build", label: "BUILD", tagline: "Startups, co-founders, pitches and challenges.", href: "/build", color: "#FF914D", includes: ["Build Lab", "Start-Up Group", "Blueprint Syndicate"] },
  { key: "impact", label: "IMPACT", tagline: "Stories, archive, leadership and achievements.", href: "/impact", color: "#FFC27A", includes: ["Impact Museum", "Leadership", "InteractUp Social"] },
];

export const ALL_ROUTES: NavLink[] = [
  { href: "/", label: "Home — NEXUS Core", desc: "The living network" },
  { href: "/about", label: "Origin — About InteractUp", desc: "Mission and growth promise" },
  ...NAV.flatMap((g) => g.links ?? []),
  { href: "/member", label: "Member Portal", desc: "For committee members (sign-in required)" },
];
