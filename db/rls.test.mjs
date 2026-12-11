// Row Level Security tests against a real PostgreSQL with the NEXUS migrations applied.
// Usage: DATABASE_URL=postgres://postgres:postgres@localhost:5432/nexus_test node tests/db/rls.test.mjs
import pg from "pg";

const db = new pg.Client({ connectionString: process.env.DATABASE_URL || "postgres://postgres:postgres@localhost:5432/nexus_test" });
await db.connect();

const ADMIN = "00000000-0000-0000-0000-00000000000a";
const M1 = "00000000-0000-0000-0000-0000000000b1";
const M2 = "00000000-0000-0000-0000-0000000000b2";
let pass = 0, fail = 0;

async function as(who, fn) {
  await db.query("begin");
  try {
    if (who === "anon") { await db.query("set local role anon"); await db.query("select set_config('request.jwt.claim.sub', '', true)"); }
    else { await db.query("set local role authenticated"); await db.query("select set_config('request.jwt.claim.sub', $1, true)", [who]); }
    return await fn();
  } finally { await db.query("rollback"); }
}
async function asCommit(who, fn) {
  await db.query("begin");
  try {
    await db.query("set local role authenticated"); await db.query("select set_config('request.jwt.claim.sub', $1, true)", [who]);
    const r = await fn(); await db.query("commit"); return r;
  } catch (e) { await db.query("rollback"); throw e; }
}
function check(name, ok, info = "") { ok ? pass++ : fail++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && info ? "  → " + info : ""}`); }
async function denied(name, fn) {
  try { const r = await fn(); check(name, r?.rowCount === 0, `expected no rows, got ${r?.rowCount}`); }
  catch (e) { check(name, true); }
}
async function throws(name, fn) { try { await fn(); check(name, false, "no error raised"); } catch { check(name, true); } }

// ---------- fixtures (as superuser) ----------
await db.query("delete from auth.users");
for (const [id, email] of [[ADMIN, "admin@example.org"], [M1, "m1@example.org"], [M2, "m2@example.org"]])
  await db.query("insert into auth.users (id, email) values ($1, $2)", [id, email]);
await db.query("update public.profiles set role='admin' where id=$1", [ADMIN]);
const { rows: [task] } = await db.query("insert into public.appreciation_tasks (title, points, created_by) values ('Design promo posts', 50, $1) returning id", [ADMIN]);
await db.query("insert into public.accountability_records (member_id, kind, points, reason, issued_by) values ($1, 'demerit', 4, 'Missed tracker', $2)", [M1, ADMIN]);
await db.query("insert into public.peer_reviews (reviewer_id, subject_id, rating, feedback, is_confidential) values ($1, $2, 3, 'confidential note', true)", [M2, M1]);
await db.query("insert into public.announcements (title, body, is_published) values ('Published', 'x', true), ('Draft', 'y', false)");
await db.query("insert into public.partner_enquiries (audience, name, email, interest, message) values ('Company','Acme','a@b.co','sponsor','A message that is long enough to pass.')");

// ---------- anonymous visitor ----------
await as("anon", async () => {
  const a = await db.query("select title from public.announcements");
  check("anon sees only published announcements", a.rows.length === 1 && a.rows[0].title === "Published");
  const c = await db.query("select * from public.committee_members");
  check("anon cannot see unapproved committee members", c.rowCount === 0);
});
await as("anon", async () => {
  const r = await db.query("insert into public.partner_enquiries (audience, name, email, interest, message) values ('Student','Riya','r@x.in','talks','I would like to help with Leader Talks next month.')").catch((e) => e);
  check("anon can submit a partner enquiry", !(r instanceof Error), r?.message);
});
await as("anon", async () => denied("anon cannot read partner enquiries", () => db.query("select * from public.partner_enquiries")));
await as("anon", async () => denied("anon cannot read profiles", () => db.query("select * from public.profiles")));
await as("anon", async () => denied("anon cannot read demerits", () => db.query("select * from public.accountability_records")));
await as("anon", async () => denied("anon cannot read peer reviews", () => db.query("select * from public.peer_reviews")));
await as("anon", async () => denied("anon cannot read audit logs", () => db.query("select * from public.audit_logs")));
await as("anon", async () => throws("anon cannot publish an announcement", () => db.query("insert into public.announcements (title, body, is_published) values ('x','y',true)")));
await as("anon", async () => throws("anon cannot call leaderboard()", () => db.query("select * from public.leaderboard()")));
await as("anon", async () => {
  const r = await db.query("insert into public.startup_projects (founder_name,email,project_name,problem,solution,target_audience,stage,review_status) values ('A B','a@b.co','Proj','p','s','t','Idea','matched')").catch((e) => e);
  check("anon cannot pre-set a submission's review status", r instanceof Error);
});

// ---------- member ----------
await as(M1, async () => {
  const p = await db.query("select id from public.profiles");
  check("member reads only their own profile", p.rowCount === 1 && p.rows[0].id === M1);
  const d = await db.query("select * from public.accountability_records");
  check("member sees their own demerit", d.rowCount === 1);
  const r = await db.query("select * from public.peer_reviews");
  check("member cannot see a confidential review about them", r.rowCount === 0);
  const t = await db.query("select * from public.appreciation_tasks");
  check("member sees open tasks", t.rowCount === 1);
  const lb = await db.query("select * from public.leaderboard()");
  check("member can read the leaderboard", lb.rowCount === 3);
});
await as(M2, async () => {
  const d = await db.query("select * from public.accountability_records");
  check("another member cannot see M1's demerit", d.rowCount === 0);
  const r = await db.query("select * from public.peer_reviews");
  check("reviewer sees the review they submitted", r.rowCount === 1);
});
await as(M1, async () => throws("member cannot promote themselves to admin", () => db.query("update public.profiles set role='admin' where id=$1", [M1])));
await as(M1, async () => {
  const r = await db.query("update public.profiles set display_name='Meera' where id=$1", [M1]);
  check("member can change their display name", r.rowCount === 1);
});
await as(M1, async () => throws("member cannot reduce their own demerit points", () => db.query("update public.accountability_records set points=0 where member_id=$1", [M1])));
await as(M1, async () => {
  const r = await db.query("update public.accountability_records set appeal_note='I was at an exam', appeal_status='open' where member_id=$1", [M1]);
  check("member can file an appeal note", r.rowCount === 1);
});
await as(M1, async () => throws("member cannot award themselves points", () => db.query("insert into public.appreciation_citations (member_id, points, reason) values ($1, 500, 'me')", [M1])));
await as(M1, async () => throws("member cannot claim a task for someone else", () => db.query("insert into public.task_claims (task_id, member_id) values ($1, $2)", [task.id, M2])));
await as(M1, async () => throws("member cannot approve claims", () => db.query("select public.approve_claim(gen_random_uuid(), true)")));
await as(M1, async () => throws("member cannot review themselves", () => db.query("insert into public.peer_reviews (subject_id, rating) values ($1, 5)", [M1])));
await as(M1, async () => denied("member cannot read partner enquiries", () => db.query("select * from public.partner_enquiries")));
await as(M1, async () => denied("member cannot read audit logs", () => db.query("select * from public.audit_logs")));

// Claim → approval flow (committed so the admin step can see it)
const { rows: [claim] } = await asCommit(M1, () => db.query("insert into public.task_claims (task_id, note) values ($1, 'Done — posted 5 flyers') returning id", [task.id]));
check("member can claim an open task", !!claim?.id);

// ---------- admin ----------
await as(ADMIN, async () => {
  const e = await db.query("select * from public.partner_enquiries");
  check("admin reads partner enquiries", e.rowCount >= 1);
  const r = await db.query("select * from public.peer_reviews");
  check("admin reads confidential reviews", r.rowCount === 1);
  await db.query("select public.approve_claim($1, true)", [claim.id]);
  const c = await db.query("select points from public.appreciation_citations where member_id=$1", [M1]);
  check("approving a claim awards its points", c.rows[0]?.points === 50);
  await throws("a claim cannot be approved twice", () => db.query("select public.approve_claim($1, true)", [claim.id]));
});
await as(ADMIN, async () => {
  await db.query("insert into public.accountability_records (member_id, kind, reason) values ($1, 'warning', 'Late for session')", [M2]);
  const a = await db.query("select action, table_name, actor_id from public.audit_logs where table_name='accountability_records' order by id desc limit 1");
  check("admin mutations are written to the audit log with the actor", a.rows[0]?.actor_id === ADMIN && a.rows[0]?.action === "INSERT");
});
await as(ADMIN, async () => {
  const r = await db.query("update public.profiles set role='admin' where id=$1", [M2]);
  check("admin can change roles", r.rowCount === 1);
});
await as(M1, async () => throws("member cannot log a fake export", () => db.query("select public.log_export('profiles', 1)")));
await as(ADMIN, async () => {
  await db.query("select public.log_export('profiles', 3)");
  const r = await db.query("select actor_id from public.audit_logs where action='EXPORT'");
  check("admin exports are recorded in the audit log", r.rows[0]?.actor_id === ADMIN);
});
await as(ADMIN, async () => throws("even admins cannot edit the audit log", () => db.query("delete from public.audit_logs").then((r) => { if (r.rowCount === 0) throw new Error("no rows"); })));

await db.query("delete from public.task_claims; delete from public.appreciation_citations;");
await db.end();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
