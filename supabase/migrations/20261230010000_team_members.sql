-- Team members (public "Meet Our Team" sections), managed from the dashboard.
create table if not exists public.team_members (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null check (char_length(btrim(full_name)) > 0 and char_length(full_name) <= 120),
  role          text not null default '' check (char_length(role) <= 120),
  bio           text not null default '' check (char_length(bio) <= 2000),
  photo_url     text,
  email         text check (email is null or email = '' or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone         text not null default '' check (char_length(phone) <= 30),
  facebook_url  text not null default '',
  instagram_url text not null default '',
  twitter_url   text not null default '',
  linkedin_url  text not null default '',
  display_order int not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists idx_team_order on public.team_members (is_published, display_order);
drop trigger if exists trg_team_updated on public.team_members;
create trigger trg_team_updated before update on public.team_members
  for each row execute function public.set_updated_at();

alter table public.team_members enable row level security;
drop policy if exists "team_public_read" on public.team_members;
create policy "team_public_read" on public.team_members for select to anon, authenticated
  using (is_published = true or public.is_admin());
drop policy if exists "team_admin_write" on public.team_members;
create policy "team_admin_write" on public.team_members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.team_members to anon, authenticated;
grant select, insert, update, delete on public.team_members to authenticated;

-- Storage bucket for team photos + extend the existing storage policies
insert into storage.buckets (id, name, public)
values ('team-images', 'team-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "lfd_storage_public_read" on storage.objects;
create policy "lfd_storage_public_read" on storage.objects for select to anon, authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images', 'team-images'));
drop policy if exists "lfd_storage_admin_insert" on storage.objects;
create policy "lfd_storage_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images', 'team-images') and public.is_admin());
drop policy if exists "lfd_storage_admin_update" on storage.objects;
create policy "lfd_storage_admin_update" on storage.objects for update to authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images', 'team-images') and public.is_admin())
  with check (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images', 'team-images') and public.is_admin());
drop policy if exists "lfd_storage_admin_delete" on storage.objects;
create policy "lfd_storage_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images', 'team-images') and public.is_admin());

-- Editable team section headings for Home + About (no members seeded:
-- never invent people; add real members from the dashboard)
insert into public.page_sections (page_id, section_key, heading, description, content, display_order, is_visible)
select p.id, 'team', 'Meet Our Team', 'The people behind LFD Technologies.', '', 6, true
from public.pages p where p.slug = 'home'
on conflict (page_id, section_key) do nothing;
insert into public.page_sections (page_id, section_key, heading, description, content, display_order, is_visible)
select p.id, 'team', 'Meet Our Team', 'The people behind LFD Technologies.', '', 4, true
from public.pages p where p.slug = 'about'
on conflict (page_id, section_key) do nothing;
