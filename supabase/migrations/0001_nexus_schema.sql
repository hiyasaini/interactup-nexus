-- =====================================================================
-- InteractUp NEXUS — schema, Row Level Security, audit logging, storage
-- Run in Supabase SQL editor or with `supabase db push`.
-- Principles:
--   * RLS is ENABLED on every table. No table is readable by default.
--   * anon (public visitors) can read published public content and can
--     INSERT allowed submissions, but never read submissions back.
--   * members can read/update only their own private rows.
--   * admins are profiles with role = 'admin'; every admin mutation is audited.
--   * The service-role key is never needed by the web app.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create type public.app_role as enum ('member', 'admin');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  email text,                                  -- private: only self + admins
  role public.app_role not null default 'member',
  committee_role text,
  tenure_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- SECURITY DEFINER so policies can check the caller's role without recursion.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and is_active);
$$;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active);
$$;

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- New auth users get a member profile automatically.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Audit log (append-only)
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,               -- INSERT | UPDATE | DELETE
  table_name text not null,
  record_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_logs (created_at desc);

create or replace function public.audit_row() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_logs (actor_id, action, table_name, record_id, details)
  values (
    auth.uid(), tg_op, tg_table_name,
    coalesce((case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end)->>'id', null),
    case when tg_op = 'UPDATE' then jsonb_build_object('before', to_jsonb(old), 'after', to_jsonb(new))
         when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end
  );
  return coalesce(new, old);
end $$;

-- ---------------------------------------------------------------------
-- Organisation content
-- ---------------------------------------------------------------------
create table public.tenures (
  id uuid primary key default gen_random_uuid(),
  label text not null unique,              -- e.g. '2026–2027'
  starts_on date, ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles add constraint profiles_tenure_fk foreign key (tenure_id) references public.tenures(id) on delete set null;

create table public.committee_members (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  tenure_id uuid references public.tenures(id) on delete set null,
  display_name text not null,
  role text not null default 'Core Member',
  bio text,
  photo_url text,                           -- only approved photos
  is_public boolean not null default false, -- publish only after approval
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.committee_members (tenure_id, sort_order);

create table public.initiatives (
  id text primary key,
  name text not null,
  node text not null check (node in ('origin','voice','people','mind','build','impact')),
  summary text not null,
  cost text not null,
  cadence text not null,
  apply_url text,
  is_published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  audiences text[] not null default '{}',
  status text not null check (status in ('Ongoing (as listed)','Listed — dates not published','By enquiry','Invite only')),
  date_label text not null,
  mode text not null,
  summary text not null,
  details text not null,
  cta_label text not null,
  cta_url text not null,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz,
  location text,
  description text,
  registration_url text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.impact_stories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('talks','battles','videos','workshops','milestone')),
  description text,
  media_url text,
  media_type text check (media_type in ('image','video')),
  happened_on date,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'Update',
  title text not null,
  body text not null,
  published_at timestamptz not null default now(),
  expires_at timestamptz,               -- shown as current only until this time
  link_label text,
  link_url text,
  is_published boolean not null default false,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.announcements (is_published, published_at desc);

-- ---------------------------------------------------------------------
-- Public submissions (insert-only for visitors)
-- ---------------------------------------------------------------------
create table public.startup_projects (
  id uuid primary key default gen_random_uuid(),
  founder_name text not null check (char_length(founder_name) between 2 and 80),
  email text not null check (position('@' in email) > 1),
  project_name text not null check (char_length(project_name) between 2 and 80),
  problem text not null check (char_length(problem) <= 1200),
  solution text not null check (char_length(solution) <= 1200),
  target_audience text not null,
  stage text not null,
  skills_needed text[] not null default '{}',
  desired_collaborators text,
  pitch text,
  deck_path text,
  review_status text not null default 'new' check (review_status in ('new','reviewing','matched','closed')),
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  pathway text not null,
  applicant_name text not null,
  email text not null,
  payload jsonb not null default '{}',
  review_status text not null default 'new' check (review_status in ('new','reviewing','accepted','declined')),
  created_at timestamptz not null default now()
);

create table public.institutional_enquiries (
  id uuid primary key default gen_random_uuid(),
  institution text not null,
  coordinator text not null,
  email text not null,
  phone text not null,
  cohort_size int not null check (cohort_size >= 20),
  days int not null check (days between 2 and 7),
  preferred_month text not null,
  notes text,
  review_status text not null default 'new',
  created_at timestamptz not null default now()
);

create table public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  audience text not null,
  name text not null,
  organisation text,
  email text not null,
  interest text not null,
  message text not null check (char_length(message) <= 1500),
  review_status text not null default 'new',
  created_at timestamptz not null default now()
);

create table public.newsletter_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Member system
-- ---------------------------------------------------------------------
create table public.appreciation_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  points int not null check (points between 1 and 500),
  allow_team boolean not null default false,
  status text not null default 'open' check (status in ('open','closed')),
  created_by uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);

create table public.task_claims (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.appreciation_tasks(id) on delete cascade,
  member_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  note text check (char_length(note) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (task_id, member_id)
);

create table public.appreciation_citations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  points int not null check (points between -500 and 500),
  reason text not null,
  claim_id uuid references public.task_claims(id) on delete set null,
  issued_by uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.appreciation_citations (member_id);

-- Private accountability: demerits and warnings
create table public.accountability_records (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('demerit','warning')),
  points int not null default 0 check (points >= 0),
  reason text not null,
  appeal_note text,
  appeal_status text check (appeal_status in ('open','upheld','dismissed')),
  issued_by uuid default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.accountability_records (member_id);

create table public.peer_reviews (
  id uuid primary key default gen_random_uuid(),
  reviewer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.profiles(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  feedback text check (char_length(feedback) <= 1500),
  is_confidential boolean not null default true,
  created_at timestamptz not null default now(),
  check (reviewer_id <> subject_id)
);

create table public.achievement_records (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  verification_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 10)),
  issued_at timestamptz not null default now(),
  issued_by uuid default auth.uid() references public.profiles(id)
);

create table public.offer_letter_requests (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  note text check (char_length(note) <= 600),
  status text not null default 'pending' check (status in ('pending','issued','declined')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table public.career_vault_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  terms_confirmed boolean not null default false, -- shown as "terms not confirmed" until true
  sort_order int not null default 100,
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.member_notifications (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Opt-in people matching (future): visible only to other opted-in members
create table public.match_profiles (
  member_id uuid primary key references public.profiles(id) on delete cascade,
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  availability text,
  consent_given_at timestamptz not null default now()
);

-- Admin-only: record a data export in the audit trail
create or replace function public.log_export(p_table text, p_rows int)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  insert into public.audit_logs (actor_id, action, table_name, details)
  values (auth.uid(), 'EXPORT', p_table, jsonb_build_object('rows', p_rows));
end $$;
revoke all on function public.log_export(text, int) from public, anon;
grant execute on function public.log_export(text, int) to authenticated;

-- ---------------------------------------------------------------------
-- Leaderboard: names + totals only, for signed-in members
-- ---------------------------------------------------------------------
create or replace function public.leaderboard()
returns table (member_id uuid, display_name text, points bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.display_name, coalesce(sum(c.points), 0)::bigint
  from public.profiles p
  left join public.appreciation_citations c on c.member_id = p.id
  where public.is_member() and p.is_active
  group by p.id, p.display_name
  order by 3 desc, 2 asc
  limit 50;
$$;
revoke all on function public.leaderboard() from public, anon;
grant execute on function public.leaderboard() to authenticated;

-- Admin-only: approve a claim and award its points atomically
create or replace function public.approve_claim(p_claim uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare c record;
begin
  if not public.is_admin() then raise exception 'not authorised'; end if;
  select tc.*, t.points, t.title into c from public.task_claims tc join public.appreciation_tasks t on t.id = tc.task_id where tc.id = p_claim for update;
  if not found then raise exception 'claim not found'; end if;
  if c.status <> 'pending' then raise exception 'claim already reviewed'; end if;
  update public.task_claims set status = case when p_approve then 'approved' else 'rejected' end, reviewed_by = auth.uid(), reviewed_at = now() where id = p_claim;
  if p_approve then
    insert into public.appreciation_citations (member_id, points, reason, claim_id) values (c.member_id, c.points, 'Task: ' || c.title, p_claim);
  end if;
end $$;
revoke all on function public.approve_claim(uuid, boolean) from public, anon;
grant execute on function public.approve_claim(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.audit_logs enable row level security;
alter table public.tenures enable row level security;
alter table public.committee_members enable row level security;
alter table public.initiatives enable row level security;
alter table public.opportunities enable row level security;
alter table public.events enable row level security;
alter table public.impact_stories enable row level security;
alter table public.announcements enable row level security;
alter table public.startup_projects enable row level security;
alter table public.applications enable row level security;
alter table public.institutional_enquiries enable row level security;
alter table public.partner_enquiries enable row level security;
alter table public.newsletter_subscriptions enable row level security;
alter table public.appreciation_tasks enable row level security;
alter table public.task_claims enable row level security;
alter table public.appreciation_citations enable row level security;
alter table public.accountability_records enable row level security;
alter table public.peer_reviews enable row level security;
alter table public.achievement_records enable row level security;
alter table public.offer_letter_requests enable row level security;
alter table public.career_vault_items enable row level security;
alter table public.member_notifications enable row level security;
alter table public.match_profiles enable row level security;

-- profiles: read self or admin; update own display name only; admins manage
create policy "profiles: self read" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles: self update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles: admin update" on public.profiles for update using (public.is_admin()) with check (public.is_admin());

-- audit log: admins read; writes only through the SECURITY DEFINER trigger
create policy "audit: admin read" on public.audit_logs for select using (public.is_admin());

-- public content
create policy "tenures: public read" on public.tenures for select using (true);
create policy "tenures: admin write" on public.tenures for all using (public.is_admin()) with check (public.is_admin());
create policy "committee: public read approved" on public.committee_members for select using (is_public or public.is_admin());
create policy "committee: admin write" on public.committee_members for all using (public.is_admin()) with check (public.is_admin());
create policy "initiatives: public read" on public.initiatives for select using (is_published or public.is_admin());
create policy "initiatives: admin write" on public.initiatives for all using (public.is_admin()) with check (public.is_admin());
create policy "opportunities: public read" on public.opportunities for select using (is_published or public.is_admin());
create policy "opportunities: admin write" on public.opportunities for all using (public.is_admin()) with check (public.is_admin());
create policy "events: public read" on public.events for select using (is_published or public.is_admin());
create policy "events: admin write" on public.events for all using (public.is_admin()) with check (public.is_admin());
create policy "stories: public read" on public.impact_stories for select using (is_published or public.is_admin());
create policy "stories: admin write" on public.impact_stories for all using (public.is_admin()) with check (public.is_admin());
create policy "announcements: public read" on public.announcements for select using (is_published or public.is_admin());
create policy "announcements: admin write" on public.announcements for all using (public.is_admin()) with check (public.is_admin());

-- submissions: anyone may insert; only admins read/update; nobody else reads
create policy "startups: insert" on public.startup_projects for insert to anon, authenticated with check (review_status = 'new');
create policy "startups: admin" on public.startup_projects for select using (public.is_admin());
create policy "startups: admin update" on public.startup_projects for update using (public.is_admin());
create policy "applications: insert" on public.applications for insert to anon, authenticated with check (review_status = 'new');
create policy "applications: admin" on public.applications for select using (public.is_admin());
create policy "applications: admin update" on public.applications for update using (public.is_admin());
create policy "institutions: insert" on public.institutional_enquiries for insert to anon, authenticated with check (review_status = 'new');
create policy "institutions: admin" on public.institutional_enquiries for select using (public.is_admin());
create policy "institutions: admin update" on public.institutional_enquiries for update using (public.is_admin());
create policy "partners: insert" on public.partner_enquiries for insert to anon, authenticated with check (review_status = 'new');
create policy "partners: admin" on public.partner_enquiries for select using (public.is_admin());
create policy "partners: admin update" on public.partner_enquiries for update using (public.is_admin());
create policy "newsletter: insert" on public.newsletter_subscriptions for insert to anon, authenticated with check (true);
create policy "newsletter: admin" on public.newsletter_subscriptions for select using (public.is_admin());

-- tasks & claims
create policy "tasks: members read" on public.appreciation_tasks for select using (public.is_member());
create policy "tasks: admin write" on public.appreciation_tasks for all using (public.is_admin()) with check (public.is_admin());
create policy "claims: own read" on public.task_claims for select using (member_id = auth.uid() or public.is_admin());
create policy "claims: own insert" on public.task_claims for insert with check (
  public.is_member() and member_id = auth.uid() and status = 'pending'
  and exists (select 1 from public.appreciation_tasks t where t.id = task_id and t.status = 'open'));
create policy "claims: admin update" on public.task_claims for update using (public.is_admin());

-- citations (recognition history): own + admin; writes admin only
create policy "citations: own read" on public.appreciation_citations for select using (member_id = auth.uid() or public.is_admin());
create policy "citations: admin write" on public.appreciation_citations for all using (public.is_admin()) with check (public.is_admin());

-- accountability: strictly private to the member and admins
create policy "accountability: own read" on public.accountability_records for select using (member_id = auth.uid() or public.is_admin());
create policy "accountability: own appeal" on public.accountability_records for update using (member_id = auth.uid())
  with check (member_id = auth.uid());

-- Column guards: RLS controls *rows*; these triggers control *columns* for non-admins.
create or replace function public.guard_profile_update() returns trigger
language plpgsql set search_path = public as $$ -- SECURITY INVOKER on purpose: current_user must be the API role
begin
  -- Applies to API users only; the SQL editor / migrations (postgres role) can bootstrap the first admin.
  if current_user in ('anon', 'authenticated') and not public.is_admin() and (new.role is distinct from old.role or new.is_active is distinct from old.is_active
     or new.email is distinct from old.email or new.committee_role is distinct from old.committee_role
     or new.tenure_id is distinct from old.tenure_id) then
    raise exception 'only admins can change role, status, email, committee role or tenure';
  end if;
  return new;
end $$;
create trigger guard_profiles before update on public.profiles for each row execute function public.guard_profile_update();

create or replace function public.guard_appeal_update() returns trigger
language plpgsql set search_path = public as $$ -- SECURITY INVOKER on purpose
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    if new.kind is distinct from old.kind or new.points is distinct from old.points or new.reason is distinct from old.reason
       or new.member_id is distinct from old.member_id or new.issued_by is distinct from old.issued_by
       or new.created_at is distinct from old.created_at or coalesce(new.appeal_status, 'open') <> 'open' then
      raise exception 'members can only add an appeal note';
    end if;
  end if;
  return new;
end $$;
create trigger guard_appeals before update on public.accountability_records for each row execute function public.guard_appeal_update();
create policy "accountability: admin write" on public.accountability_records for all using (public.is_admin()) with check (public.is_admin());

-- peer reviews: reviewers see what they submitted; subjects never see confidential reviews; admins see all
create policy "reviews: reviewer read" on public.peer_reviews for select using (reviewer_id = auth.uid() or public.is_admin());
create policy "reviews: subject read non-confidential" on public.peer_reviews for select using (subject_id = auth.uid() and not is_confidential);
create policy "reviews: member insert" on public.peer_reviews for insert with check (public.is_member() and reviewer_id = auth.uid());
create policy "reviews: admin delete" on public.peer_reviews for delete using (public.is_admin());

create policy "achievements: own read" on public.achievement_records for select using (member_id = auth.uid() or public.is_admin());
create policy "achievements: admin write" on public.achievement_records for all using (public.is_admin()) with check (public.is_admin());

create policy "offers: own read" on public.offer_letter_requests for select using (member_id = auth.uid() or public.is_admin());
create policy "offers: own insert" on public.offer_letter_requests for insert with check (public.is_member() and member_id = auth.uid() and status = 'pending');
create policy "offers: admin update" on public.offer_letter_requests for update using (public.is_admin());

create policy "vault: members read" on public.career_vault_items for select using ((is_published and public.is_member()) or public.is_admin());
create policy "vault: admin write" on public.career_vault_items for all using (public.is_admin()) with check (public.is_admin());

create policy "notifications: own" on public.member_notifications for select using (member_id = auth.uid());
create policy "notifications: own mark read" on public.member_notifications for update using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "notifications: admin write" on public.member_notifications for insert with check (public.is_admin());

create policy "match: own manage" on public.match_profiles for all using (member_id = auth.uid()) with check (member_id = auth.uid());
create policy "match: opted-in members read" on public.match_profiles for select using (
  exists (select 1 from public.match_profiles me where me.member_id = auth.uid()));

-- members may see display names of other active members (for reviews/leaderboard UI)
create or replace function public.member_directory()
returns table (id uuid, display_name text)
language sql stable security definer set search_path = public as $$
  select id, display_name from public.profiles where public.is_member() and is_active order by display_name;
$$;
revoke all on function public.member_directory() from public, anon;
grant execute on function public.member_directory() to authenticated;

-- ---------------------------------------------------------------------
-- Audit triggers on every admin-managed / sensitive table
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','tenures','committee_members','initiatives','opportunities','events','impact_stories','announcements',
    'appreciation_tasks','task_claims','appreciation_citations','accountability_records','achievement_records',
    'offer_letter_requests','career_vault_items','startup_projects','institutional_enquiries','partner_enquiries','applications'
  ] loop
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function public.audit_row()', t);
  end loop;
end $$;

create trigger touch_profiles before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch_committee before update on public.committee_members for each row execute function public.touch_updated_at();
create trigger touch_opps before update on public.opportunities for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Storage: private bucket for pitch decks (insert by anyone, read by admins)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pitch-decks', 'pitch-decks', false, 10485760,
  array['application/pdf','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-powerpoint'])
on conflict (id) do nothing;

create policy "pitch decks: upload" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'pitch-decks');
create policy "pitch decks: admin read" on storage.objects for select
  using (bucket_id = 'pitch-decks' and public.is_admin());
