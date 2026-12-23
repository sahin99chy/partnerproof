-- Re-assert public proof/link RLS + grants idempotently. Live proof
-- snapshots were not appearing after placement creation; if the applied
-- schema drifted from the repo migration (policy/grant/default), this
-- restores exactly the intended access: anon reads a slug it was given,
-- owner inserts/updates/deletes own rows, owner_id defaults to auth.uid().
grant usage on schema public to anon, authenticated;

alter table public.public_proofs enable row level security;
alter table public.public_proofs alter column owner_id set default auth.uid();
drop policy if exists "proofs_public_select" on public.public_proofs;
drop policy if exists "proofs_own_insert" on public.public_proofs;
drop policy if exists "proofs_own_update" on public.public_proofs;
drop policy if exists "proofs_own_delete" on public.public_proofs;
create policy "proofs_public_select" on public.public_proofs for select to anon, authenticated using (true);
create policy "proofs_own_insert" on public.public_proofs for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "proofs_own_update" on public.public_proofs for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "proofs_own_delete" on public.public_proofs for delete to authenticated using ((select auth.uid()) = owner_id);
grant select (slug, data, updated_at) on public.public_proofs to anon;
grant select, insert, update, delete on public.public_proofs to authenticated;

alter table public.public_links enable row level security;
alter table public.public_links alter column owner_id set default auth.uid();
drop policy if exists "links_public_select" on public.public_links;
drop policy if exists "links_own_insert" on public.public_links;
drop policy if exists "links_own_update" on public.public_links;
drop policy if exists "links_own_delete" on public.public_links;
create policy "links_public_select" on public.public_links for select to anon, authenticated using (true);
create policy "links_own_insert" on public.public_links for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "links_own_update" on public.public_links for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "links_own_delete" on public.public_links for delete to authenticated using ((select auth.uid()) = owner_id);
grant select (code, destination, sponsor, click_count, last_click_at) on public.public_links to anon;
grant select, insert, update, delete on public.public_links to authenticated;
