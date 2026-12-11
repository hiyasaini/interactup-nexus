import { INITIATIVES, type Initiative } from "@/data/initiatives";

export type Profile = "student" | "mba-ca" | "founder" | "professional" | "creative";
export type Priority = "speaking" | "branding" | "friendship" | "valuation" | "business";
export type Commitment = "high" | "medium" | "low";

export const PROFILE_OPTIONS: { id: Profile; label: string }[] = [
  { id: "student", label: "College / University Student" },
  { id: "mba-ca", label: "MBA Student, CA, or Finance Professional" },
  { id: "founder", label: "Early Stage Founder or Entrepreneur" },
  { id: "professional", label: "General Corporate Working Professional" },
  { id: "creative", label: "Creative Writer, Actor, or Artist" },
];
export const PRIORITY_OPTIONS: { id: Priority; label: string }[] = [
  { id: "speaking", label: "Impromptu Speaking, Stage Fear and Fluency" },
  { id: "branding", label: "Personal Branding and LinkedIn Networks" },
  { id: "friendship", label: "Mental Wellness, Support and True Friends" },
  { id: "valuation", label: "Corporate Casing, Excel and Valuation Modelling" },
  { id: "business", label: "Pitching Startups and Raising Venture Funding" },
];
export const COMMITMENT_OPTIONS: { id: Commitment; label: string }[] = [
  { id: "high", label: "Highly consistent: Active weekly meetings" },
  { id: "medium", label: "Flexible: Bi-weekly workshops and panels" },
  { id: "low", label: "Casual: Weekend debates and open DMs" },
];

/**
 * Layer 1 — the official mapping (app.js → renderQuizResults), reproduced exactly:
 *   priority speaking   → fluency, weekend showcases, theatre
 *   priority branding   → LinkedIn branding, Mind Nutrients
 *   priority friendship → Connect Circle, InteractUp Social, theatre
 *   otherwise by profile: student → fluency, weekend, connect circle
 *                         mba-ca → LinkedIn, Mind Nutrients
 *                         founder → start-up group, Blueprint, LinkedIn
 *                         other → Connect Circle, weekend showcases
 */
export function officialMatches(profile: Profile, priority: Priority): string[] {
  if (priority === "speaking") return ["fluency-sessions", "weekend-sessions", "theatre-group"];
  if (priority === "branding") return ["linkedin-branding", "mind-nutrients"];
  if (priority === "friendship") return ["connect-circle", "interactup-social", "theatre-group"];
  if (profile === "student") return ["fluency-sessions", "weekend-sessions", "connect-circle"];
  if (profile === "mba-ca") return ["linkedin-branding", "mind-nutrients"];
  if (profile === "founder") return ["startup-group", "blueprint-syndicate", "linkedin-branding"];
  return ["connect-circle", "weekend-sessions"];
}

/**
 * Layer 2 (NEXUS) — adds priority-specific extras the official mapping leaves to the
 * profile fallback, then orders by how well each initiative's cadence fits the chosen
 * weekly commitment. Every result is a real initiative with its official link.
 */
const PRIORITY_EXTRAS: Partial<Record<Priority, string[]>> = {
  valuation: ["mind-nutrients"],
  business: ["startup-group", "blueprint-syndicate"],
};

const COMMIT_LEVEL: Record<Commitment, number> = { high: 2, medium: 1, low: 0 };

export interface Match {
  initiative: Initiative;
  reasons: string[];
  fit: number; // 0..100
}

export function recommend(profile: Profile, priority: Priority, commitment: Commitment, interests: string[] = []): Match[] {
  const official = officialMatches(profile, priority);
  const extras = (PRIORITY_EXTRAS[priority] ?? []).filter((id) => !official.includes(id));
  const ids = [...official, ...extras];
  const want = COMMIT_LEVEL[commitment];
  const pLabel = PRIORITY_OPTIONS.find((p) => p.id === priority)!.label;
  const prLabel = PROFILE_OPTIONS.find((p) => p.id === profile)!.label;

  return ids
    .map((id, idx) => {
      const initiative = INITIATIVES.find((i) => i.id === id)!;
      const reasons: string[] = [];
      let fit = 70 - idx * 6;
      if (official.includes(id)) reasons.push(`Recommended by InteractUp's own matcher for “${["speaking", "branding", "friendship"].includes(priority) ? pLabel : prLabel}”.`);
      else reasons.push(`Added because it directly serves “${pLabel}”.`);
      const gap = Math.abs(initiative.commitment - want);
      if (gap === 0) { fit += 20; reasons.push(`Its cadence (${initiative.cadence.toLowerCase()}) matches the time you said you have.`); }
      else if (gap === 1) { fit += 8; reasons.push(`Cadence is ${initiative.cadence.toLowerCase()} — close to your availability.`); }
      else reasons.push(`Cadence is ${initiative.cadence.toLowerCase()}, which asks more or less than you planned.`);
      const hit = interests.filter((t) => initiative.node === t);
      if (hit.length) { fit += 8; reasons.push("Matches an interest you selected."); }
      if (initiative.paid) reasons.push(`Note: ${initiative.cost}.`);
      return { initiative, reasons, fit: Math.max(30, Math.min(99, fit)) };
    })
    .sort((a, b) => b.fit - a.fit);
}
