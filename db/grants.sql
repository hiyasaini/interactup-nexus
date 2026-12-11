-- Supabase grants table privileges to anon/authenticated by default; RLS does the filtering.
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant select, insert on storage.objects to anon, authenticated;
