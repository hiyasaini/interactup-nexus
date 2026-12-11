-- Seed only verified public content from interactup.in (7 Dec 2026).
-- Committee members are inserted as NOT public until InteractUp approves them.

insert into public.tenures (label, is_current) values ('2026–2027', true) on conflict (label) do nothing;

insert into public.committee_members (display_name, role, tenure_id, is_public, sort_order)
select n, r, (select id from public.tenures where label = '2026–2027'), false, s
from (values
  ('Megha','President',1),('Nayna','General Secretary',2),('Ananya','Core Member',10),('Ankur','Core Member',11),
  ('Deven','Core Member',12),('Dhruv','Core Member',13),('Farahan','Core Member',14),('Indhuja','Core Member',15),
  ('Nikhil','Core Member',16),('Nishita','Core Member',17),('Sai','Core Member',18),('Somyaditya','Core Member',19),
  ('Tauheed','Core Member',20),('Vedika','Core Member',21)
) as v(n, r, s);

insert into public.career_vault_items (title, body, terms_confirmed, sort_order, is_published) values
 ('Executive Offer Letter', 'An appointment letter certifying tenure, role and community credentials.', false, 1, true),
 ('Certificate of Tenure Completion', 'Awarded on successful completion of a tenure, with a verification code.', false, 2, true),
 ('Letter of Recommendation', 'Written on the basis of performance, initiative and appreciation standing during tenure.', false, 3, true),
 ('Executive Alum Guild', 'Access to the alumni directory and future alumni initiatives.', false, 4, true),
 ('Board Share & 20-Year Profit Endowment', 'Described on the current site. Terms have not been published; not a guarantee.', false, 5, true),
 ('Community Fund', 'Described on the current site as distributed at tenure end by contribution ratio. Terms not published; not a guarantee.', false, 6, true);
