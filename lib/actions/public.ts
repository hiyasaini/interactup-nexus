"use server";

import { getServerSupabase } from "@/lib/supabase/server";
import {
  DECK_TYPES,
  MAX_DECK_BYTES,
  institutionSchema,
  newsletterSchema,
  partnerSchema,
  startupSchema,
} from "@/lib/validation/schemas";

export type ActionResult =
  | { status: "ok"; reference: string }
  | { status: "not-configured" }
  | { status: "invalid"; fieldErrors: Record<string, string> }
  | { status: "error"; message: string };

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const i of issues) out[String(i.path[0] ?? "form")] ??= i.message;
  return out;
}

/** A filled honeypot means a bot: pretend nothing happened, store nothing. */
const isBot = (v: unknown) => typeof v === "string" && v.length > 0;

export async function submitStartup(form: FormData): Promise<ActionResult> {
  if (isBot(form.get("website"))) return { status: "error", message: "Submission rejected." };
  const parsed = startupSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    projectName: form.get("projectName"),
    problem: form.get("problem"),
    solution: form.get("solution"),
    audience: form.get("audience"),
    stage: form.get("stage"),
    skills: JSON.parse(String(form.get("skills") ?? "[]")),
    collaborators: form.get("collaborators"),
    pitch: form.get("pitch"),
    consent: form.get("consent") === "true",
  });
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };

  const deck = form.get("deck");
  if (deck instanceof File && deck.size > 0) {
    if (deck.size > MAX_DECK_BYTES) return { status: "invalid", fieldErrors: { deck: "Pitch deck must be 10 MB or smaller" } };
    if (!DECK_TYPES.includes(deck.type)) return { status: "invalid", fieldErrors: { deck: "Upload a PDF or PowerPoint file" } };
  }

  const sb = await getServerSupabase();
  if (!sb) return { status: "not-configured" };

  const reference = crypto.randomUUID();
  let deckPath: string | null = null;
  if (deck instanceof File && deck.size > 0) {
    const ext = deck.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "pdf";
    deckPath = `${reference}.${ext}`;
    const up = await sb.storage.from("pitch-decks").upload(deckPath, deck, { contentType: deck.type, upsert: false });
    if (up.error) return { status: "error", message: "The pitch deck could not be uploaded. Try again without it, or share it later." };
  }

  const d = parsed.data;
  const { error } = await sb.from("startup_projects").insert({
    id: reference,
    founder_name: d.name,
    email: d.email,
    project_name: d.projectName,
    problem: d.problem,
    solution: d.solution,
    target_audience: d.audience,
    stage: d.stage,
    skills_needed: d.skills,
    desired_collaborators: d.collaborators,
    pitch: d.pitch,
    deck_path: deckPath,
  });
  if (error) return { status: "error", message: "We couldn't save your submission. Please try again in a moment." };
  return { status: "ok", reference: reference.slice(0, 8).toUpperCase() };
}

export async function submitInstitution(input: unknown): Promise<ActionResult> {
  const raw = input as Record<string, unknown>;
  if (isBot(raw?.website)) return { status: "error", message: "Submission rejected." };
  const parsed = institutionSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };
  const sb = await getServerSupabase();
  if (!sb) return { status: "not-configured" };
  const d = parsed.data;
  const reference = crypto.randomUUID();
  const { error } = await sb.from("institutional_enquiries").insert({
    id: reference,
    institution: d.institution,
    coordinator: d.coordinator,
    email: d.email,
    phone: d.phone,
    cohort_size: d.cohortSize,
    days: d.days,
    preferred_month: d.preferredMonth,
    notes: d.notes || null,
  });
  if (error) return { status: "error", message: "We couldn't save your request. Please use WhatsApp below instead." };
  return { status: "ok", reference: reference.slice(0, 8).toUpperCase() };
}

export async function submitPartner(input: unknown): Promise<ActionResult> {
  const raw = input as Record<string, unknown>;
  if (isBot(raw?.website)) return { status: "error", message: "Submission rejected." };
  const parsed = partnerSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };
  const sb = await getServerSupabase();
  if (!sb) return { status: "not-configured" };
  const d = parsed.data;
  const reference = crypto.randomUUID();
  const { error } = await sb.from("partner_enquiries").insert({
    id: reference,
    audience: d.audience,
    name: d.name,
    organisation: d.organisation || null,
    email: d.email,
    interest: d.interest,
    message: d.message,
  });
  if (error) return { status: "error", message: "We couldn't save your enquiry. Please use WhatsApp instead." };
  return { status: "ok", reference: reference.slice(0, 8).toUpperCase() };
}

export async function subscribeNewsletter(input: unknown): Promise<ActionResult> {
  const parsed = newsletterSchema.safeParse(input);
  if (!parsed.success) return { status: "invalid", fieldErrors: fieldErrors(parsed.error.issues) };
  const sb = await getServerSupabase();
  if (!sb) return { status: "not-configured" };
  const { error } = await sb.from("newsletter_subscriptions").insert({ email: parsed.data.email });
  // Duplicate email → treat as already subscribed without revealing whether it exists.
  if (error && error.code !== "23505") return { status: "error", message: "Subscription failed. Please try again." };
  return { status: "ok", reference: "SUBSCRIBED" };
}
