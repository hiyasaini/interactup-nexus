import { COMMITMENT_OPTIONS, PRIORITY_OPTIONS, PROFILE_OPTIONS } from "@/features/people-network/matching";
import { INITIATIVES } from "@/data/initiatives";
import { NODES } from "@/data/navigation";

const short = (s: string) => s.split(/[,:]| and | or /)[0].replace("College / University", "College").trim().slice(0, 22);

/** Every label the graph can show, in one list (rendered as DOM by the page, positioned by the scene). */
export const PEOPLE_LABELS: { key: string; text: string; color: string }[] = [
  { key: "you", text: "YOU", color: "#F4F5FF" },
  ...PROFILE_OPTIONS.map((o) => ({ key: `profile:${o.id}`, text: short(o.label), color: "#38D9F5" })),
  ...PRIORITY_OPTIONS.map((o) => ({ key: `priority:${o.id}`, text: short(o.label), color: "#895BFF" })),
  ...COMMITMENT_OPTIONS.map((o) => ({ key: `commitment:${o.id}`, text: short(o.label), color: "#FF914D" })),
  ...NODES.filter((n) => n.key !== "origin").map((n) => ({ key: `interest:${n.key}`, text: n.label, color: n.color })),
  ...INITIATIVES.map((it) => ({ key: `initiative:${it.id}`, text: it.name, color: "#FFC477" })),
];
