-- ============================================================================
-- LFD Technologies, Supabase PostgreSQL schema, RLS, Storage & seed data
-- Apply in: Supabase Dashboard → SQL Editor (paste whole file, Run),
-- or via Supabase CLI: supabase db push
-- ============================================================================

-- ---------- Extensions ----------
create extension if not exists pgcrypto;

-- ============================================================================
-- TABLES
-- ============================================================================

-- Administrator profiles (linked 1:1 to auth.users; NO passwords stored here)
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null check (char_length(btrim(full_name)) > 0),
  email       text not null unique check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role        text not null default 'content_manager'
              check (role in ('super_admin', 'content_manager')),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Key/value website settings (company identity, contacts, socials, SEO…)
create table if not exists public.site_settings (
  id           uuid primary key default gen_random_uuid(),
  setting_key  text not null unique check (char_length(btrim(setting_key)) > 0),
  setting_value text not null default '',
  updated_at   timestamptz not null default now(),
  updated_by   uuid references public.profiles (id) on delete set null
);

create table if not exists public.pages (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title            text not null,
  content          text not null default '',
  meta_title       text not null default '',
  meta_description text not null default '',
  is_published     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table if not exists public.page_sections (
  id            uuid primary key default gen_random_uuid(),
  page_id       uuid not null references public.pages (id) on delete cascade,
  section_key   text not null,
  heading       text not null default '',
  description   text not null default '',
  image_url     text,
  content       text not null default '',
  display_order int not null default 0,
  is_visible    boolean not null default true,
  updated_at    timestamptz not null default now(),
  unique (page_id, section_key)
);

create table if not exists public.services (
  id                   uuid primary key default gen_random_uuid(),
  title                text not null check (char_length(btrim(title)) > 0),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description          text not null default '',
  detailed_description text not null default '',
  image_url            text,
  icon                 text not null default 'Briefcase',
  display_order        int not null default 0,
  is_published         boolean not null default false,
  is_featured          boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table if not exists public.portfolio_projects (
  id                   uuid primary key default gen_random_uuid(),
  title                text not null check (char_length(btrim(title)) > 0),
  slug                 text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description          text not null default '',
  detailed_description text not null default '',
  problem              text,
  features             text,
  category             text not null check (category in (
                         'Web Development',
                         'Business Management Systems',
                         'Healthcare Technology',
                         'Education Technology',
                         'Tourism and Travel',
                         'Other Digital Solutions'
                       )),
  live_url             text check (live_url is null or live_url ~* '^https?://'),
  thumbnail_url        text,
  technologies         text,
  is_featured          boolean not null default false,
  is_published         boolean not null default false,
  display_order        int not null default 0,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table if not exists public.portfolio_images (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.portfolio_projects (id) on delete cascade,
  image_url     text not null,
  alt_text      text not null default '',
  display_order int not null default 0,
  created_at    timestamptz not null default now()
);

create table if not exists public.testimonials (
  id               uuid primary key default gen_random_uuid(),
  customer_name    text not null check (char_length(btrim(customer_name)) > 0),
  customer_position text not null default '',
  testimonial      text not null check (char_length(btrim(testimonial)) > 0),
  image_url        text,
  is_approved      boolean not null default false,
  is_published     boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (not is_published or is_approved)
);

create table if not exists public.contact_enquiries (
  id                  uuid primary key default gen_random_uuid(),
  full_name           text not null check (char_length(btrim(full_name)) > 0),
  email               text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  phone               text not null check (char_length(btrim(phone)) > 0),
  service_interested  text,
  subject             text not null check (char_length(btrim(subject)) > 0),
  message             text not null check (char_length(btrim(message)) >= 10 and char_length(message) <= 5000),
  constraint enquiry_name_len check (char_length(full_name) <= 100),
  constraint enquiry_email_len check (char_length(email) <= 254),
  constraint enquiry_phone_len check (char_length(phone) <= 30),
  constraint enquiry_subject_len check (char_length(subject) <= 200),
  constraint enquiry_service_len check (service_interested is null or char_length(service_interested) <= 120),
  status              text not null default 'New'
                      check (status in ('New', 'Read', 'In Progress', 'Resolved')),
  admin_notes         text not null default '',
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id          uuid primary key default gen_random_uuid(),
  admin_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  entity_type text not null default '',
  entity_id   text,
  created_at  timestamptz not null default now()
);

-- Indexes for public listings / admin lookups
create index if not exists idx_services_published_order on public.services (is_published, display_order);
create index if not exists idx_projects_published_order on public.portfolio_projects (is_published, display_order);
create index if not exists idx_projects_category on public.portfolio_projects (category, is_published);
create index if not exists idx_sections_page_order on public.page_sections (page_id, display_order);
create index if not exists idx_images_project_order on public.portfolio_images (project_id, display_order);
create index if not exists idx_enquiries_status_date on public.contact_enquiries (status, created_at desc);
create index if not exists idx_logs_created on public.activity_logs (created_at desc);
create index if not exists idx_testimonials_public on public.testimonials (is_approved, is_published);
create index if not exists idx_logs_admin on public.activity_logs (admin_id);
create index if not exists idx_settings_updated_by on public.site_settings (updated_by);

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists trg_settings_updated on public.site_settings;
create trigger trg_settings_updated before update on public.site_settings
  for each row execute function public.set_updated_at();
drop trigger if exists trg_pages_updated on public.pages;
create trigger trg_pages_updated before update on public.pages
  for each row execute function public.set_updated_at();
drop trigger if exists trg_sections_updated on public.page_sections;
create trigger trg_sections_updated before update on public.page_sections
  for each row execute function public.set_updated_at();
drop trigger if exists trg_services_updated on public.services;
create trigger trg_services_updated before update on public.services
  for each row execute function public.set_updated_at();
drop trigger if exists trg_projects_updated on public.portfolio_projects;
create trigger trg_projects_updated before update on public.portfolio_projects
  for each row execute function public.set_updated_at();
drop trigger if exists trg_testimonials_updated on public.testimonials;
create trigger trg_testimonials_updated before update on public.testimonials
  for each row execute function public.set_updated_at();
drop trigger if exists trg_enquiries_updated on public.contact_enquiries;
create trigger trg_enquiries_updated before update on public.contact_enquiries
  for each row execute function public.set_updated_at();

-- ============================================================================
-- AUTHORISATION HELPERS (SECURITY DEFINER → role read bypassing RLS recursion)
-- Role is taken ONLY from public.profiles, never from user metadata.
-- ============================================================================
create or replace function public.current_admin_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true
      and role in ('super_admin', 'content_manager')
  );
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and is_active = true and role = 'super_admin'
  );
$$;

-- Guard: only a Super Admin may change roles; never demote/deactivate the
-- last active Super Admin; nobody may change their own role.
create or replace function public.guard_profile_privileges()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  -- Role changes require Super Admin (checked against the profiles table)
  if new.role is distinct from old.role and not public.is_super_admin() then
    raise exception 'Only a Super Admin may change administrator roles';
  end if;

  -- Prevent non-Super-Admins from touching other people's admin fields
  if old.id is distinct from auth.uid() and not public.is_super_admin() then
    raise exception 'Only a Super Admin may modify other administrators';
  end if;

  -- Keep at least one active Super Admin
  if old.role = 'super_admin' and old.is_active = true
     and (new.role <> 'super_admin' or new.is_active = false) then
    if not exists (
      select 1 from public.profiles
      where id <> old.id and role = 'super_admin' and is_active = true
    ) then
      raise exception 'Cannot demote or deactivate the last active Super Admin';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile on public.profiles;
create trigger trg_guard_profile before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table public.profiles            enable row level security;
alter table public.site_settings       enable row level security;
alter table public.pages               enable row level security;
alter table public.page_sections       enable row level security;
alter table public.services            enable row level security;
alter table public.portfolio_projects  enable row level security;
alter table public.portfolio_images    enable row level security;
alter table public.testimonials        enable row level security;
alter table public.contact_enquiries   enable row level security;
alter table public.activity_logs       enable row level security;

-- profiles: admins see own row; Super Admin sees/ manages all. No public access.
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
  using (public.is_admin() and (id = auth.uid() or public.is_super_admin()));
drop policy if exists "profiles_insert_super" on public.profiles;
create policy "profiles_insert_super" on public.profiles for insert to authenticated
  with check (public.is_super_admin());
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
  using (public.is_super_admin() or id = auth.uid())
  with check (public.is_super_admin() or id = auth.uid());
drop policy if exists "profiles_delete_super" on public.profiles;
create policy "profiles_delete_super" on public.profiles for delete to authenticated
  using (public.is_super_admin() and id <> auth.uid());

-- site_settings: public read (contains only public company info), Super Admin writes.
drop policy if exists "settings_public_read" on public.site_settings;
create policy "settings_public_read" on public.site_settings for select to anon, authenticated
  using (true);
drop policy if exists "settings_super_write" on public.site_settings;
create policy "settings_super_write" on public.site_settings for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- pages: public reads published; admins manage all.
drop policy if exists "pages_public_read" on public.pages;
create policy "pages_public_read" on public.pages for select to anon, authenticated
  using (is_published = true or public.is_admin());
drop policy if exists "pages_admin_write" on public.pages;
create policy "pages_admin_write" on public.pages for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- page_sections: public reads visible sections of published pages; admins manage all.
drop policy if exists "sections_public_read" on public.page_sections;
create policy "sections_public_read" on public.page_sections for select to anon, authenticated
  using (
    public.is_admin()
    or (
      is_visible = true
      and exists (select 1 from public.pages p where p.id = page_id and p.is_published = true)
    )
  );
drop policy if exists "sections_admin_write" on public.page_sections;
create policy "sections_admin_write" on public.page_sections for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- services: public reads published; admins manage all.
drop policy if exists "services_public_read" on public.services;
create policy "services_public_read" on public.services for select to anon, authenticated
  using (is_published = true or public.is_admin());
drop policy if exists "services_admin_write" on public.services;
create policy "services_admin_write" on public.services for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- portfolio projects: public reads published; admins manage all.
drop policy if exists "projects_public_read" on public.portfolio_projects;
create policy "projects_public_read" on public.portfolio_projects for select to anon, authenticated
  using (is_published = true or public.is_admin());
drop policy if exists "projects_admin_write" on public.portfolio_projects;
create policy "projects_admin_write" on public.portfolio_projects for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- portfolio images: public reads images of published projects; admins manage all.
drop policy if exists "project_images_public_read" on public.portfolio_images;
create policy "project_images_public_read" on public.portfolio_images for select to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.portfolio_projects p
      where p.id = project_id and p.is_published = true
    )
  );
drop policy if exists "project_images_admin_write" on public.portfolio_images;
create policy "project_images_admin_write" on public.portfolio_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- testimonials: public reads only approved + published; admins manage all.
drop policy if exists "testimonials_public_read" on public.testimonials;
create policy "testimonials_public_read" on public.testimonials for select to anon, authenticated
  using ((is_approved = true and is_published = true) or public.is_admin());
drop policy if exists "testimonials_admin_write" on public.testimonials;
create policy "testimonials_admin_write" on public.testimonials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- contact enquiries: PRIVATE. Public may only INSERT a new enquiry (status New,
-- no admin_notes trickery); only admins may read/update/delete.
drop policy if exists "enquiries_public_insert" on public.contact_enquiries;
create policy "enquiries_public_insert" on public.contact_enquiries for insert to anon, authenticated
  with check (status = 'New' and char_length(admin_notes) = 0);
drop policy if exists "enquiries_admin_read" on public.contact_enquiries;
create policy "enquiries_admin_read" on public.contact_enquiries for select to authenticated
  using (public.is_admin());
drop policy if exists "enquiries_admin_update" on public.contact_enquiries;
create policy "enquiries_admin_update" on public.contact_enquiries for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "enquiries_admin_delete" on public.contact_enquiries;
create policy "enquiries_admin_delete" on public.contact_enquiries for delete to authenticated
  using (public.is_admin());

-- activity logs: admins only; no public access.
drop policy if exists "logs_admin_read" on public.activity_logs;
create policy "logs_admin_read" on public.activity_logs for select to authenticated
  using (public.is_admin());
drop policy if exists "logs_admin_insert" on public.activity_logs;
create policy "logs_admin_insert" on public.activity_logs for insert to authenticated
  with check (public.is_admin() and (admin_id is null or admin_id = auth.uid()));

-- ---------- Data API grants (newer projects do not auto-expose tables) ----------
-- RLS above still restricts WHICH rows each role can touch; these grants only
-- make the tables reachable through the REST/Data API at all.
grant select on public.site_settings, public.pages, public.page_sections,
  public.services, public.portfolio_projects, public.portfolio_images,
  public.testimonials to anon, authenticated;
grant select, insert, update, delete on public.pages, public.page_sections,
  public.services, public.portfolio_projects, public.portfolio_images,
  public.testimonials to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.contact_enquiries to authenticated;
grant insert on public.contact_enquiries to anon;
grant select, insert on public.activity_logs to authenticated;
grant all on public.site_settings to authenticated; -- RLS limits writes to Super Admin

-- Helper functions: only reveal the caller's own admin status/role, and are
-- not meant to be public RPC endpoints.
revoke execute on function public.current_admin_role(), public.is_admin(), public.is_super_admin() from public;
grant execute on function public.current_admin_role(), public.is_admin(), public.is_super_admin() to anon, authenticated;
-- Trigger-only functions must never be callable as RPC endpoints
revoke execute on function public.guard_profile_privileges(), public.set_updated_at() from public, anon, authenticated;

-- ============================================================================
-- STORAGE BUCKETS + POLICIES
-- Public-read buckets for website imagery. Writes restricted to admins.
-- ============================================================================
insert into storage.buckets (id, name, public)
values
  ('site-assets',        'site-assets',        true),
  ('service-images',     'service-images',     true),
  ('portfolio-images',   'portfolio-images',   true),
  ('testimonial-images', 'testimonial-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "lfd_storage_public_read" on storage.objects;
create policy "lfd_storage_public_read" on storage.objects for select to anon, authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images'));

drop policy if exists "lfd_storage_admin_insert" on storage.objects;
create policy "lfd_storage_admin_insert" on storage.objects for insert to authenticated
  with check (
    bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images')
    and public.is_admin()
  );

drop policy if exists "lfd_storage_admin_update" on storage.objects;
create policy "lfd_storage_admin_update" on storage.objects for update to authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images') and public.is_admin())
  with check (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images') and public.is_admin());

drop policy if exists "lfd_storage_admin_delete" on storage.objects;
create policy "lfd_storage_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id in ('site-assets', 'service-images', 'portfolio-images', 'testimonial-images') and public.is_admin());

-- ============================================================================
-- SEED DATA, settings, pages, sections, 9 services, 5 real projects.
-- (No testimonials are seeded: never invent customer words.)
-- ============================================================================
insert into public.site_settings (setting_key, setting_value) values
  ('company_name',   'LFD Technologies'),
  ('tagline',        'Technology, Creativity and Digital Solutions'),
  ('description',    'LFD Technologies delivers practical digital solutions, software systems, creative design and professional IT services that help individuals, businesses and organisations achieve more.'),
  ('logo_url',       ''),
  ('favicon_url',    ''),
  ('phone',          '+256 700 000 000'),
  ('phone2',         ''),
  ('whatsapp',       '256700000000'),
  ('email',          'info@lfdtechnologies.com'),
  ('location',       'Kasese Municipality, Uganda'),
  ('address_note',   'Kasese Municipality, Uganda'),
  ('facebook_url',   '#'),
  ('instagram_url',  '#'),
  ('twitter_url',    '#'),
  ('linkedin_url',   '#'),
  ('youtube_url',    '#'),
  ('seo_title',      'LFD Technologies | Technology, Creativity & Digital Solutions'),
  ('seo_description','LFD Technologies delivers software systems, websites, creative design and professional IT services from Kasese Municipality, Uganda.'),
  ('footer_text',    'Practical technology solutions, creative design and reliable IT support, designed around your business needs.'),
  ('maps_embed_url', ''),
  ('hero_image_url', ''),
  ('about_image_url','')
on conflict (setting_key) do nothing;

insert into public.pages (slug, title, content, meta_title, meta_description, is_published) values
  ('home', 'Homepage',
   'Technology, Creativity and Digital Solutions for Your Business.',
   'LFD Technologies | Technology, Creativity & Digital Solutions',
   'LFD Technologies delivers software systems, websites, creative design and professional IT services from Kasese Municipality, Uganda.', true),
  ('about', 'About Us',
   'LFD Technologies is a multipurpose IT and digital solutions company based in Kasese Municipality, Uganda. We help individuals, businesses and organisations achieve more through practical technology, creative design and reliable support.' || chr(10) || chr(10) ||
   'From custom software systems and websites to graphics design, printing, photography and computer training, our work is built around one principle: solutions designed around your needs.',
   'About Us | LFD Technologies',
   'Learn about LFD Technologies, an IT and digital solutions company in Kasese Municipality, Uganda.', true),
  ('services', 'Services',
   'Professional IT, software, design and digital services.',
   'Our Services | LFD Technologies',
   'Explore the services offered by LFD Technologies.', true),
  ('portfolio', 'Portfolio, Turning Ideas Into Digital Solutions',
   'Explore some of the websites, software systems and digital solutions developed by LFD Technologies.',
   'Portfolio | LFD Technologies',
   'View projects developed by LFD Technologies.', true),
  ('contact', 'Contact Us',
   'Get in touch with LFD Technologies for a quote or enquiries.',
   'Contact Us | LFD Technologies',
   'Contact LFD Technologies in Kasese Municipality, Uganda.', true)
on conflict (slug) do nothing;

-- Homepage sections
insert into public.page_sections (page_id, section_key, heading, description, content, display_order, is_visible)
select p.id, v.section_key, v.heading, v.description, v.content, v.display_order, true
from public.pages p
cross join (values
  ('hero', 'Technology, Creativity and Digital Solutions for Your Business.',
    'LFD Technologies delivers practical digital solutions, software systems, creative design and professional IT services that help individuals, businesses and organisations achieve more.', '', 1),
  ('featured_services', 'Our Services', 'Practical digital and IT services for your business or organisation.', '', 2),
  ('about_preview', 'About LFD Technologies', 'A multipurpose IT and digital solutions company based in Kasese Municipality, Uganda.', '', 3),
  ('featured_projects', 'Featured Projects', 'Selected work from our portfolio.', '', 4),
  ('why_choose_us', 'Why Choose Us', '',
    'Practical technology solutions|Customer-focused services|Professional creativity|Reliable technical support|Solutions designed around business needs', 5),
  ('testimonials', 'What Our Customers Say', '', '', 6),
  ('cta', 'Let''s Build Something Great Together',
    'Tell us about your project or challenge, we''ll help you find a practical digital solution.', '', 7)
) as v(section_key, heading, description, content, display_order)
where p.slug = 'home'
on conflict (page_id, section_key) do nothing;

-- About sections
insert into public.page_sections (page_id, section_key, heading, description, content, display_order, is_visible)
select p.id, v.section_key, v.heading, v.description, v.content, v.display_order, true
from public.pages p
cross join (values
  ('mission', 'Our Mission',
    'To deliver practical, reliable and creative digital solutions that help individuals, businesses and organisations in Kasese and beyond achieve more through technology.', '', 1),
  ('vision', 'Our Vision',
    'To be a trusted technology partner, known for practical solutions, professional creativity and reliable support.', '', 2),
  ('values', 'Our Core Values', '',
    'Professionalism|Reliability|Creativity|Customer Focus|Practical Problem-Solving|Integrity', 3)
) as v(section_key, heading, description, content, display_order)
where p.slug = 'about'
on conflict (page_id, section_key) do nothing;

insert into public.services (title, slug, description, detailed_description, icon, display_order, is_published, is_featured) values
  ('Graphics Design', 'graphics-design',
   'Posters, flyers, banners, logos, business cards and complete branding materials that help your business stand out.',
   'Professional graphic design for print and digital: posters, flyers, banners, logos, business cards and full branding materials. Tell us what you need designed and we will create clean, professional artwork ready for print or online use.',
   'Palette', 1, true, true),
  ('Website Design', 'website-design',
   'Modern, responsive and user-friendly websites for businesses, organisations and individuals.',
   'We design and build modern, responsive websites that work well on phones, tablets and computers, suitable for businesses, organisations, schools, institutions and individuals.',
   'Globe', 2, true, true),
  ('Web Hosting', 'web-hosting',
   'Website hosting and domain-related services so your website stays online and accessible.',
   'Reliable website hosting and domain-related services, with guidance on choosing the right package for your website or system.',
   'Server', 3, true, true),
  ('Systems Design and Development', 'systems-design-development',
   'Custom business management systems, school management systems, POS systems and other software solutions.',
   'Custom software built around how your organisation works: business management systems, school management systems, point-of-sale (POS) systems and other tailored software solutions.',
   'Code2', 4, true, true),
  ('Photography', 'photography',
   'Professional photography services for events, products, organisations and personal occasions.',
   'Professional photography for events, products, institutions and personal occasions. Contact us to discuss your requirements and booking.',
   'Camera', 5, true, true),
  ('Stationery Printing and Photocopying', 'stationery-printing-photocopying',
   'Document printing, photocopying and stationery services.',
   'Document printing, photocopying and general stationery services for individuals, businesses and institutions.',
   'Printer', 6, true, true),
  ('Video Lyrics Creation', 'video-lyrics-creation',
   'Professional lyric videos and creative video content.',
   'Clean, well-timed lyric videos and creative video content for music and media projects.',
   'Video', 7, true, false),
  ('IT Remote Consultation', 'it-remote-consultation',
   'Technical support, troubleshooting, remote assistance and IT consultation.',
   'Remote technical support and IT consultation: troubleshooting, guidance and practical help getting your computer and software working again.',
   'Wrench', 8, true, false),
  ('Computer Training', 'computer-training',
   'Practical computer skills training for beginners and intermediate learners.',
   'Practical, hands-on computer training for beginners and intermediate learners, building real skills you can use at work and in business.',
   'GraduationCap', 9, true, false)
on conflict (slug) do nothing;

insert into public.portfolio_projects
  (title, slug, description, detailed_description, category, live_url, is_featured, is_published, display_order) values
  ('PharmCare Portal', 'pharmcare-portal',
   'A healthcare-related web portal developed as part of the company''s software development portfolio.',
   'PharmCare Portal is a healthcare-related web portal developed by LFD Technologies. Visit the live demonstration to explore the project.',
   'Healthcare Technology', 'https://pharmcare-portal.onrender.com/', true, true, 1),
  ('SmartPOS', 'smartpos',
   'A Point of Sale software project demonstrating business transaction and management software development.',
   'SmartPOS is a point-of-sale software project demonstrating business transaction and management software development. Visit the live demonstration to explore the project.',
   'Business Management Systems', 'https://smartpos-1.netlify.app/', true, true, 2),
  ('Report Engine', 'report-engine',
   'An academic report generation and school reporting solution.',
   'Report Engine is an academic report generation and school reporting solution developed by LFD Technologies. Visit the live demonstration to explore the project.',
   'Education Technology', 'https://report-engine.unaux.com/', true, true, 3),
  ('White F Tours & Travel', 'white-f-tours-travel',
   'A tourism and travel website project designed to present travel-related information and services.',
   'White F Tours & Travel is a tourism and travel website project designed to present travel-related information and services. Visit the live website to explore it.',
   'Tourism and Travel', 'https://tour-and-travel-theta-one.vercel.app/', true, true, 4),
  ('Combridge Polytechnic', 'combridge-polytechnic',
   'An institutional website project for an educational institution.',
   'Combridge Polytechnic is an institutional website project for an educational institution, developed by LFD Technologies. Visit the live website to explore it.',
   'Education Technology', 'https://www.combridgepolytechnic.com/', true, true, 5)
on conflict (slug) do nothing;

-- Every service ships with a custom image (replaceable from the dashboard)
update public.services set image_url = '/images/services/' || slug || '.svg'
where image_url is null or image_url = '';

-- ============================================================================
-- FIRST SUPER ADMIN (run AFTER creating the Auth user, see README §5)
-- Replace the placeholders below ONCE, then run this block separately:
--
--   insert into public.profiles (id, full_name, email, role, is_active)
--   values ('<AUTH_USER_UUID>', 'Your Full Name', 'you@example.com', 'super_admin', true)
--   on conflict (id) do update set role = 'super_admin', is_active = true;
-- ============================================================================
