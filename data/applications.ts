import { OFFICIAL } from "./links";

export interface Pathway {
  id: string;
  name: string;
  description: string;
  eligibility: string;
  cost: string;
  url: string;
  kind: "WhatsApp" | "Google Form" | "LinkedIn link";
  node: "origin" | "voice" | "people" | "mind" | "build" | "impact";
}

/** The nine pathways of the official Centralised Application Portal (app.js → renderPortal). */
export const PATHWAYS: Pathway[] = [
  {
    id: "whatsapp",
    name: "InteractUp WhatsApp Official",
    description: "The main entry point to communicate, interact and join weekend debates.",
    eligibility: "Open to everyone",
    cost: "Free",
    url: OFFICIAL.whatsappCommunity,
    kind: "WhatsApp",
    node: "origin",
  },
  {
    id: "connect-circle",
    name: "Connect Circle Registration",
    description: "Join curated emotional-wellness circles of 10–12 peers.",
    eligibility: "Students and young professionals",
    cost: "Free",
    url: OFFICIAL.connectCircleForm,
    kind: "Google Form",
    node: "people",
  },
  {
    id: "fluency",
    name: "Certified Fluency Coaching",
    description: "Request a place in Mrs. Shweta Shukla's weekly 4-person coaching batches.",
    eligibility: "Anyone working on stage fear or fluency · limited seats",
    cost: "Free coaching",
    url: OFFICIAL.fluencyForm,
    kind: "Google Form",
    node: "voice",
  },
  {
    id: "linkedin",
    name: "LinkedIn Personal Branding",
    description: "Paid lifetime access to a mutual-support group for growing reach on LinkedIn.",
    eligibility: "Students, professionals and founders",
    cost: "Paid · ₹2,500 as listed on the official site",
    url: OFFICIAL.linkedinBranding,
    kind: "LinkedIn link",
    node: "people",
  },
  {
    id: "mind-nutrients",
    name: "Mind Nutrients Peer Network",
    description: "Apply to the invite-only weekly micro-teaching network.",
    eligibility: "Invite only · application reviewed",
    cost: "Free",
    url: OFFICIAL.mindNutrientsForm,
    kind: "Google Form",
    node: "mind",
  },
  {
    id: "blueprint",
    name: "Blueprint Syndicate Partners",
    description: "Apply to co-create business ideas and co-lead startup projects.",
    eligibility: "Builders who want hands-on ownership",
    cost: "Free partner programme",
    url: OFFICIAL.pitchDeckForm,
    kind: "Google Form",
    node: "build",
  },
  {
    id: "theatre",
    name: "Weirdo Theatre Collective",
    description: "Volunteer for writing, script-reading and live acting meetups.",
    eligibility: "Writers, actors, artists — beginners welcome",
    cost: "Free",
    url: OFFICIAL.theatreForm,
    kind: "Google Form",
    node: "voice",
  },
  {
    id: "pro-mba",
    name: "Professionals Group (MBA)",
    description: "Join local MBA/CA city networking meetups.",
    eligibility: "MBA students and graduates, CAs",
    cost: "Free",
    url: OFFICIAL.professionalsMbaForm,
    kind: "Google Form",
    node: "people",
  },
  {
    id: "pro-non-mba",
    name: "Professionals Group (Non-MBA)",
    description: "Unlock local corporate chapters and referrals.",
    eligibility: "Working professionals outside MBA/CA tracks",
    cost: "Free",
    url: OFFICIAL.professionalsNonMbaForm,
    kind: "Google Form",
    node: "people",
  },
];
