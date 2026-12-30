-- Hero slider slides (homepage), managed from the admin dashboard.
create table if not exists public.hero_slides (
  id             uuid primary key default gen_random_uuid(),
  title          text not null default '',
  subtitle       text not null default '',
  description    text not null default '',
  image_url      text,
  primary_text   text not null default '',
  primary_link   text not null default '/services',
  secondary_text text not null default '',
  secondary_link text not null default '/contact',
  display_order  int not null default 0,
  is_published   boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists idx_hero_slides_order on public.hero_slides (is_published, display_order);
drop trigger if exists trg_hero_slides_updated on public.hero_slides;
create trigger trg_hero_slides_updated before update on public.hero_slides
  for each row execute function public.set_updated_at();

alter table public.hero_slides enable row level security;
drop policy if exists "hero_public_read" on public.hero_slides;
create policy "hero_public_read" on public.hero_slides for select to anon, authenticated
  using (is_published = true or public.is_admin());
drop policy if exists "hero_admin_write" on public.hero_slides;
create policy "hero_admin_write" on public.hero_slides for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
grant select on public.hero_slides to anon, authenticated;
grant select, insert, update, delete on public.hero_slides to authenticated;

insert into public.hero_slides (title, subtitle, description, image_url, primary_text, primary_link, secondary_text, secondary_link, display_order, is_published) values
  ('Technology, Creativity and Digital Solutions for Your Business.', 'Kasese Municipality, Uganda',
   'Practical digital solutions, software systems, creative design and professional IT services that help individuals, businesses and organisations achieve more.',
   '/images/hero/hero-1.svg', 'Explore Our Services', '/services', 'Get in Touch', '/contact', 1, true),
  ('Software Systems Built Around Your Business', 'Systems Design and Development',
   'Custom business management systems, school systems, POS and tailored software, designed around how your organisation works.',
   '/images/hero/hero-2.svg', 'View Our Work', '/portfolio', 'Discuss a System', '/contact', 2, true),
  ('Websites and Design That Represent You Well', 'Website Design and Graphics',
   'Modern websites, branding and creative design for businesses, institutions and individuals.',
   '/images/hero/hero-3.svg', 'Explore Our Services', '/services', 'Get a Quote', '/contact', 3, true)
on conflict do nothing;
