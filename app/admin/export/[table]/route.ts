import { NextResponse, type NextRequest } from "next/server";
import { getServerSupabase, getSession } from "@/lib/supabase/server";

const ALLOWED = new Set([
  "profiles", "appreciation_citations", "accountability_records", "task_claims", "startup_projects",
  "institutional_enquiries", "partner_enquiries", "newsletter_subscriptions", "audit_logs",
]);

function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    let s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // neutralise spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

/** Admin-only CSV export. The role is checked here and again by RLS. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ table: string }> }) {
  const { table } = await ctx.params;
  const s = await getSession();
  if (!s.configured || !s.userId || s.role !== "admin") return new NextResponse("Not found", { status: 404 });
  if (!ALLOWED.has(table)) return new NextResponse("Not found", { status: 404 });
  const sb = (await getServerSupabase())!;
  const { data, error } = await sb.from(table).select("*").limit(10000);
  if (error) return new NextResponse("Export failed", { status: 500 });
  // Record the export in the audit trail (log_export is admin-only and SECURITY DEFINER).
  const logged = await sb.rpc("log_export", { p_table: table, p_rows: data.length });
  if (logged.error) return new NextResponse("Export could not be audited", { status: 500 });
  return new NextResponse(toCsv(data as Record<string, unknown>[]), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="interactup-${table}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
