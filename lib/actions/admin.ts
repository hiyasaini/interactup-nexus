"use server";

import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { getServerSupabase, getSession } from "@/lib/supabase/server";
import type { FormState } from "./member";

/**
 * Every admin action re-checks the caller's role on the server. The database
 * enforces the same rule again through RLS (is_admin()), and audit triggers
 * record who changed what.
 */
async function requireAdmin() {
  const s = await getSession();
  if (!s.configured) throw new Error("Backend not configured");
  if (!s.userId) redirect("/member/login?next=/admin");
  if (s.role !== "admin") notFound();
  return (await getServerSupabase())!;
}
const ok = (message: string): FormState => ({ ok: true, message });
const fail = (message: string): FormState => ({ ok: false, message });
const done = (m: string) => { revalidatePath("/admin"); return ok(m); };

export async function createTask(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const p = z.object({ title: z.string().trim().min(3).max(140), description: z.string().trim().max(1000), points: z.coerce.number().int().min(1).max(500), allowTeam: z.boolean() })
    .safeParse({ title: fd.get("title"), description: fd.get("description") ?? "", points: fd.get("points"), allowTeam: fd.get("allowTeam") === "on" });
  if (!p.success) return fail(p.error.issues[0].message);
  const { error } = await sb.from("appreciation_tasks").insert({ title: p.data.title, description: p.data.description || null, points: p.data.points, allow_team: p.data.allowTeam });
  return error ? fail(error.message) : done("Task created.");
}

export async function reviewClaim(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const id = String(fd.get("claimId")); const approve = fd.get("decision") === "approve";
  const { error } = await sb.rpc("approve_claim", { p_claim: id, p_approve: approve });
  return error ? fail(error.message) : done(approve ? "Claim approved and points awarded." : "Claim rejected.");
}

export async function awardPoints(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const p = z.object({ memberId: z.string().uuid("Choose a member"), points: z.coerce.number().int().min(-500).max(500).refine((n) => n !== 0, "Points can't be 0"), reason: z.string().trim().min(3).max(300) })
    .safeParse({ memberId: fd.get("memberId"), points: fd.get("points"), reason: fd.get("reason") });
  if (!p.success) return fail(p.error.issues[0].message);
  const { error } = await sb.from("appreciation_citations").insert({ member_id: p.data.memberId, points: p.data.points, reason: p.data.reason });
  return error ? fail(error.message) : done("Points recorded.");
}

export async function issueRecord(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const p = z.object({ memberId: z.string().uuid("Choose a member"), kind: z.enum(["demerit", "warning"]), points: z.coerce.number().int().min(0).max(100), reason: z.string().trim().min(5).max(500) })
    .safeParse({ memberId: fd.get("memberId"), kind: fd.get("kind"), points: fd.get("points") || 0, reason: fd.get("reason") });
  if (!p.success) return fail(p.error.issues[0].message);
  const { error } = await sb.from("accountability_records").insert({ member_id: p.data.memberId, kind: p.data.kind, points: p.data.kind === "warning" ? 0 : p.data.points, reason: p.data.reason });
  return error ? fail(error.message) : done(`${p.data.kind === "warning" ? "Warning" : "Demerit"} recorded privately.`);
}

export async function decideAppeal(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const status = fd.get("decision") === "uphold" ? "upheld" : "dismissed";
  const { error } = await sb.from("accountability_records").update({ appeal_status: status }).eq("id", String(fd.get("id")));
  return error ? fail(error.message) : done(`Appeal ${status}.`);
}

export async function publishAnnouncement(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const p = z.object({
    kind: z.string().trim().min(2).max(40), title: z.string().trim().min(3).max(140), body: z.string().trim().min(10).max(1500),
    expiresAt: z.string().refine((v) => !v || !Number.isNaN(Date.parse(v)), "Invalid expiry date"),
    linkLabel: z.string().trim().max(60), linkUrl: z.string().trim().refine((v) => !v || /^https:\/\//.test(v), "Links must start with https://"),
  }).safeParse(Object.fromEntries(["kind", "title", "body", "expiresAt", "linkLabel", "linkUrl"].map((k) => [k, String(fd.get(k) ?? "")])));
  if (!p.success) return fail(p.error.issues[0].message);
  const d = p.data;
  const { error } = await sb.from("announcements").insert({ kind: d.kind, title: d.title, body: d.body, expires_at: d.expiresAt || null, link_label: d.linkLabel || null, link_url: d.linkUrl || null, is_published: true });
  if (error) return fail(error.message);
  revalidatePath("/"); revalidatePath("/about");
  return done("Announcement published.");
}

export async function setMemberRole(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const s = await getSession();
  const id = String(fd.get("memberId")); const role = fd.get("role") === "admin" ? "admin" : "member";
  if (id === s.userId && role !== "admin") return fail("You can't remove your own admin role.");
  const { error } = await sb.from("profiles").update({ role, is_active: fd.get("active") !== "off" }).eq("id", id);
  return error ? fail(error.message) : done("Member updated.");
}

export async function setCommitteeVisibility(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const { error } = await sb.from("committee_members").update({ is_public: fd.get("public") === "on" }).eq("id", String(fd.get("id")));
  if (error) return fail(error.message);
  revalidatePath("/leadership");
  return done("Directory visibility updated.");
}

export async function addCommitteeMember(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const p = z.object({ name: z.string().trim().min(2).max(80), role: z.string().trim().min(2).max(60), tenure: z.string().trim().min(4).max(20) })
    .safeParse({ name: fd.get("name"), role: fd.get("role"), tenure: fd.get("tenure") });
  if (!p.success) return fail(p.error.issues[0].message);
  let { data: t } = await sb.from("tenures").select("id").eq("label", p.data.tenure).maybeSingle();
  if (!t) { const r = await sb.from("tenures").insert({ label: p.data.tenure }).select("id").single(); if (r.error) return fail(r.error.message); t = r.data; }
  const { error } = await sb.from("committee_members").insert({ display_name: p.data.name, role: p.data.role, tenure_id: t!.id, is_public: false });
  return error ? fail(error.message) : done("Added (hidden until approved for publishing).");
}

export async function decideOffer(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const status = fd.get("decision") === "issue" ? "issued" : "declined";
  const { error } = await sb.from("offer_letter_requests").update({ status, decided_at: new Date().toISOString() }).eq("id", String(fd.get("id")));
  return error ? fail(error.message) : done(`Request ${status}.`);
}

const REVIEW_TABLES = { startup_projects: ["new", "reviewing", "matched", "closed"], institutional_enquiries: ["new", "reviewing", "closed"], partner_enquiries: ["new", "reviewing", "closed"] } as const;
export async function setReviewStatus(_: FormState, fd: FormData): Promise<FormState> {
  const sb = await requireAdmin();
  const table = String(fd.get("table")) as keyof typeof REVIEW_TABLES;
  const status = String(fd.get("status"));
  if (!(table in REVIEW_TABLES) || !(REVIEW_TABLES[table] as readonly string[]).includes(status)) return fail("Invalid status.");
  const { error } = await sb.from(table).update({ review_status: status }).eq("id", String(fd.get("id")));
  return error ? fail(error.message) : done("Status updated.");
}
