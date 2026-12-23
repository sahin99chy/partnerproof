-- PartnerProof workspace: one JSONB document per signed-in operator.
-- RLS is the security boundary; publishable key alone reaches only anon policies.
create table public.workspaces (
  owner_id text primary key default auth.uid() references auth."user"(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.workspaces enable row level security;
create policy "workspaces_own_select" on public.workspaces for select to authenticated using ((select auth.uid()) = owner_id);
create policy "workspaces_own_insert" on public.workspaces for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "workspaces_own_update" on public.workspaces for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "workspaces_own_delete" on public.workspaces for delete to authenticated using ((select auth.uid()) = owner_id);
grant select, insert, update, delete on public.workspaces to authenticated;

-- Share-by-link sponsor proof snapshots. Anon can read a slug it was given;
-- only the owner can write. Snapshot excludes notes/contact/payment internals
-- beyond what the proof page already shows (price only when opted in).
create table public.public_proofs (
  slug text primary key,
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index public_proofs_owner_idx on public.public_proofs (owner_id);
alter table public.public_proofs enable row level security;
create policy "proofs_public_select" on public.public_proofs for select to anon, authenticated using (true);
create policy "proofs_own_insert" on public.public_proofs for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "proofs_own_update" on public.public_proofs for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "proofs_own_delete" on public.public_proofs for delete to authenticated using ((select auth.uid()) = owner_id);
grant select (slug, data, updated_at) on public.public_proofs to anon;
grant select, insert, update, delete on public.public_proofs to authenticated;

-- Public media-kit reserve/waitlist requests. Anon inserts only, never reads.
create table public.public_bookings (
  id bigint generated always as identity primary key,
  data jsonb not null,
  created_at timestamptz not null default now()
);
alter table public.public_bookings enable row level security;
create policy "bookings_public_insert" on public.public_bookings for insert to anon, authenticated with check (true);
grant insert (data) on public.public_bookings to anon, authenticated;

-- Tracked redirect links. Anon resolves a code; clicks counted by function.
create table public.public_links (
  code text primary key,
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  destination text not null,
  sponsor text not null default '',
  click_count bigint not null default 0,
  last_click_at timestamptz,
  updated_at timestamptz not null default now()
);
create index public_links_owner_idx on public.public_links (owner_id);
alter table public.public_links enable row level security;
create policy "links_public_select" on public.public_links for select to anon, authenticated using (true);
create policy "links_own_insert" on public.public_links for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "links_own_update" on public.public_links for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "links_own_delete" on public.public_links for delete to authenticated using ((select auth.uid()) = owner_id);
grant select (code, destination, sponsor, click_count, last_click_at) on public.public_links to anon;
grant select, insert, update, delete on public.public_links to authenticated;

create or replace function public.record_public_click(link_code text)
returns text language sql security definer set search_path = public as $$
  update public.public_links
     set click_count = click_count + 1, last_click_at = now()
   where code = link_code
  returning destination;
$$;
revoke all on function public.record_public_click(text) from public;
grant execute on function public.record_public_click(text) to anon, authenticated;
