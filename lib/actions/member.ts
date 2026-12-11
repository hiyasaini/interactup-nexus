"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerSupabase, getSession } from "@/lib/supabase/server";

export type FormState = { ok: boolean; message: string } | null;

async function requireMember() {
  const s = await getSession();
  if (!s.configured) throw new Error("Backend not configured");
  if (!s.userId) redirect("/member/login");
  const sb = (await getServerSupabase())!;
  return { s, sb };
}

const fail = (message: string): FormState => ({ ok: false, message });

export async function claimTask(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireMember();
  const parsed = z.object({ taskId: z.string().uuid(), note: z.string().trim().max(1000) }).safeParse({ taskId: fd.get("taskId"), note: fd.get("note") ?? "" });
  if (!parsed.success) return fail("Invalid task.");
  const { error } = await sb.from("task_claims").insert({ task_id: parsed.data.taskId, note: parsed.data.note || null });
  if (error) return fail(error.code === "23505" ? "You've already claimed this task." : "Could not submit the claim.");
  revalidatePath("/member");
  return { ok: true, message: "Claim submitted for review." };
}

export async function submitReview(_: FormState, fd: FormData): Promise<FormState> {
  const { sb, s } = await requireMember();
  const parsed = z.object({
    subjectId: z.string().uuid("Choose a member"),
    rating: z.coerce.number().int().min(1).max(5),
    feedback: z.string().trim().max(1500),
  }).safeParse({ subjectId: fd.get("subjectId"), rating: fd.get("rating"), feedback: fd.get("feedback") ?? "" });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  if (parsed.data.subjectId === s.userId) return fail("You can't review yourself.");
  const { error } = await sb.from("peer_reviews").insert({ subject_id: parsed.data.subjectId, rating: parsed.data.rating, feedback: parsed.data.feedback || null, is_confidential: true });
  if (error) return fail("Could not save the review.");
  revalidatePath("/member");
  return { ok: true, message: "Review submitted confidentially." };
}

export async function requestOfferLetter(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireMember();
  const note = String(fd.get("note") ?? "").trim().slice(0, 600);
  const { data: open } = await sb.from("offer_letter_requests").select("id").eq("status", "pending").limit(1);
  if (open?.length) return fail("You already have a pending request.");
  const { error } = await sb.from("offer_letter_requests").insert({ note: note || null });
  if (error) return fail("Could not submit the request.");
  revalidatePath("/member");
  return { ok: true, message: "Request sent to the admins." };
}

export async function fileAppeal(_: FormState, fd: FormData): Promise<FormState> {
  const { sb } = await requireMember();
  const parsed = z.object({ id: z.string().uuid(), note: z.string().trim().min(10, "Explain your appeal in at least 10 characters").max(1000) }).safeParse({ id: fd.get("id"), note: fd.get("note") });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { error } = await sb.from("accountability_records").update({ appeal_note: parsed.data.note, appeal_status: "open" }).eq("id", parsed.data.id);
  if (error) return fail("Could not file the appeal.");
  revalidatePath("/member");
  return { ok: true, message: "Appeal filed." };
}

export async function updateDisplayName(_: FormState, fd: FormData): Promise<FormState> {
  const { sb, s } = await requireMember();
  const name = String(fd.get("displayName") ?? "").trim();
  if (name.length < 2 || name.length > 60) return fail("Name must be 2–60 characters.");
  const { error } = await sb.from("profiles").update({ display_name: name }).eq("id", s.userId!);
  if (error) return fail("Could not update your name.");
  revalidatePath("/member");
  return { ok: true, message: "Saved." };
}

export async function signOut() {
  const sb = await getServerSupabase();
  await sb?.auth.signOut();
  redirect("/member/login");
}
