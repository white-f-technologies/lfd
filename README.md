# LFD Technologies, Corporate Website, Admin Dashboard & CMS

A complete, production-ready web platform for **LFD Technologies** (Kasese Municipality, Uganda):

- **Public website**, Home, About, Services (+ detail pages), Portfolio (+ project detail pages), Contact
- **Secure admin dashboard** at `/admin`, overview, page management, services, portfolio, media library, enquiries, testimonials, website settings, administrator management
- **Supabase backend**, PostgreSQL, Auth, Storage, Row Level Security (RLS)

Everything on the public site is managed from the dashboard: publishing a service, adding a project, changing the phone number or uploading a hero image updates the live website immediately, with no code changes.

---

## 1. Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + TypeScript + Vite, Tailwind CSS, React Router 6, Lucide icons |
| Backend | Supabase (PostgreSQL, Authentication, Storage, RLS) |
| Hosting (suggested) | Vercel or Netlify (static build) + Supabase |

---

## 2. Quick start (local demo mode, no Supabase needed)

The app runs immediately with built-in editable seed content stored in your browser (localStorage), so you can evaluate every screen and workflow before connecting Supabase.

```bash
npm install
npm run dev
```

- Website: http://localhost:5173
- Admin login: http://localhost:5173/admin/login
  - **Email:** `admin@lfdtechnologies.com`
  - **Password:** `Admin@LFD2026` ⚠️ *DEV builds only, the demo login is compiled out of production builds (fail-closed: a missing Supabase config can never expose it). In production, authentication is handled entirely by Supabase Auth (see §5).*

> Local demo data persists per-browser. To reset it, clear `localStorage` for the site (or run `localStorage.removeItem('lfd_cms_v1')` in DevTools).

## 3. Connect Supabase (production mode)

### 3.1 Create the project & apply the schema

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** → paste the entire contents of
   [`supabase/migrations/20260101000000_lfd_schema.sql`](supabase/migrations/20260101000000_lfd_schema.sql) → **Run**.
   This creates all 10 tables, indexes, checks, `updated_at` triggers, RLS policies, the 4 storage buckets (`site-assets`, `service-images`, `portfolio-images`, `testimonial-images`), and seeds settings, pages/sections, the 9 services and the 5 real portfolio projects.
   - *Alternative (CLI):* `supabase link --project-ref <REF>` then `supabase db push`.
3. Go to **Project Settings → API** and copy the Project URL and the **publishable (anon) key**.

### 3.2 Configure environment variables

```bash
cp .env.example .env   # then edit .env
```

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-anon-key
```

> 🔒 **Never** put the `service_role` (secret) key in frontend code or `.env` for this app. The browser only ever uses the publishable key; all authorisation is enforced by RLS.

Restart `npm run dev` (or redeploy). The dashboard header and overview will show **“Connected to Supabase”**, and all CRUD writes go to PostgreSQL/Storage.

### 3.3 Disable public sign-ups

In **Authentication → Providers → Email**, you may keep email sign-in enabled for password resets, but **administrator accounts are never created through the website**, there is no registration page. Optionally disable “Allow new users to sign up” in **Authentication → Settings** after creating your admins, for defence in depth.

## 4. Database schema (summary)

| Table | Purpose |
|---|---|
| `profiles` | Admin accounts linked to `auth.users` (`super_admin` / `content_manager`, `is_active`). No passwords. |
| `site_settings` | Key/value settings (logo, contacts, socials, SEO, footer…). |
| `pages`, `page_sections` | Page content + editable, show/hide-able sections with SEO fields. |
| `services` | Title, slug, descriptions, image/icon, order, published/featured flags. |
| `portfolio_projects`, `portfolio_images` | Projects with live URL, category, technologies, featured/published, gallery images. |
| `testimonials` | Customer, position, text, photo; `is_approved` + `is_published` gate public display. |
| `contact_enquiries` | Private contact-form submissions with status (`New/Read/In Progress/Resolved`) + internal notes. |
| `activity_logs` | Audit trail of administrative changes. |

Full DDL, constraints, indexes and triggers are in the migration file.

## 5. Create the first Super Admin (secure setup)

Do **not** use any in-app registration. Instead:

1. **Supabase Dashboard → Authentication → Users → Add user**
   - Email: the admin's email · Password: a strong unique password · ✅ *Auto Confirm User*
2. Copy the new user's **UUID**.
3. In **SQL Editor**, run (replace values):

   ```sql
   insert into public.profiles (id, full_name, email, role, is_active)
   values ('<AUTH_USER_UUID>', 'Your Full Name', 'you@example.com', 'super_admin', true)
   on conflict (id) do update set role = 'super_admin', is_active = true;
   ```

4. Sign in at `/admin/login`. The app reads the role **only** from `public.profiles` (never from user metadata), so nobody can promote themselves.

**Additional administrators:** repeat steps 1–3 (role `content_manager` or `super_admin`), or, while signed in as Super Admin, use **Dashboard → Administrators → Add Administrator** and paste the Auth user's UUID. Deactivation, role changes and the “last Super Admin” protection are enforced by a database trigger.

## 6. Security model (RLS summary)

RLS is enabled on **every** table. The browser is never trusted:

- **Public (anon):** read published pages/sections, published services & projects (+ their images), approved+published testimonials, public `site_settings`. Can **insert** a contact enquiry only with `status = 'New'` and empty admin notes. **Cannot** read enquiries, profiles or logs.
- **Content Manager:** full content CRUD (pages, sections, services, projects, images, testimonials, enquiries, media uploads). **Cannot** write `site_settings`, manage `profiles`, or change any role (`guard_profile_privileges` trigger + policies).
- **Super Admin:** everything, including settings and administrator management.
- **Storage:** buckets are public-read for published imagery; insert/update/delete restricted to active admins. The app also validates image type/size (max 5 MB) before upload.

After applying the schema, verify in **SQL Editor** (as `anon` via the API) that selecting from `contact_enquiries` returns no rows, see §10.

## 7. Content management guide

| Dashboard section | What it controls |
|---|---|
| **Dashboard Overview** | Live counts (enquiries, services, projects, testimonials), 7-day enquiry chart, recent enquiries & activity. |
| **Page Management** | Homepage/About/Services/Portfolio/Contact headings & text, section visibility, SEO titles/descriptions, publication. |
| **Services** | Full CRUD, icon or image, ordering (↑↓), publish/unpublish, “featured on homepage”. |
| **Portfolio** | Full CRUD incl. gallery uploads, category, live URL, verified technologies, featured flag, ordering. Seeded with PharmCare Portal, SmartPOS, Report Engine, White F Tours & Travel, Combridge Polytechnic. |
| **Media Library** | Browse 4 storage buckets, upload, copy URLs, delete (with “in use” warnings). |
| **Enquiries** | Search/filter, view details, status workflow, private notes, reply via email/WhatsApp, delete spam. |
| **Testimonials** | Add/edit, approve/reject, publish/unpublish, photo with permission. Public site shows only approved + published. |
| **Website Settings** (Super Admin) | Company name/logo/favicon, phones, WhatsApp, email, location, socials, hero/about images, maps embed, SEO, footer. |
| **Administrators** (Super Admin) | Roles, activation, profile management. |

**Replacing the placeholder contact details:** the seeded phone (`+256 700 000 000`), WhatsApp and email are editable placeholders, update them in **Settings** before launch. The same applies to social URLs (`#` hides an icon).

**Project screenshots:** seeded projects intentionally have no fabricated screenshots. Upload real screenshots via **Portfolio → Edit → Thumbnail/Gallery**.

## 8. Project structure

```
src/
  components/public/   Navbar, Footer, Logo, cards, WhatsApp float, SEO
  components/admin/    AdminLayout (sidebar/topbar), ProtectedRoute, shared UI (Modal, uploader…)
  context/             CmsContext (data + persistence), AuthContext (Supabase/local auth)
  lib/                 supabase client, seed data, utils (upload, dates, WhatsApp)
  pages/public/        Home, About, Services, ServiceDetail, Portfolio, ProjectDetail, Contact
  pages/admin/         Login, Dashboard, Pages, Services, Portfolio, Media, Enquiries,
                       Testimonials, Settings, Administrators
  types.ts             Database/UI types mirroring the schema
supabase/migrations/   20260101000000_lfd_schema.sql (schema + RLS + storage + seed)
public/                favicon.svg, robots.txt, sitemap.xml
```

## 9. Deployment (Vercel or Netlify)

1. Push the repo to GitHub/GitLab.
2. Import it in Vercel/Netlify. Framework preset: **Vite**. Build command: `npm run build`, output: `dist`.
3. Add environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Production).
4. Add a **SPA rewrite** so direct visits to `/services/website-design`, `/admin`, etc. work:
   - **Vercel:** `vercel.json` with `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` (already compatible, add the file if your host needs it).
   - **Netlify:** add `public/_redirects` containing `/*    /index.html   200`.
5. In Supabase → **Authentication → URL Configuration**, add your production domain to *Redirect URLs* (needed for password-reset emails).
6. Create real admin accounts (§5), replace placeholder contacts/logo (§7), upload project screenshots, then run §10 checks.

Other commands: `npm run dev`, `npm run build`, `npm run preview`, `npm run typecheck`.

## 10. Verification checklist

Run through these after connecting Supabase:

1. Homepage, About, Services, Portfolio, Contact load; mobile menu works.
2. `/admin` redirects to `/admin/login` when signed out.
3. Super Admin can sign in; a Content Manager cannot open **Administrators** (route + DB both block).
4. Create a service → Publish → it appears on `/services`; Unpublish → disappears.
5. Edit a project, upload a screenshot, set Featured → appears on homepage portfolio section. Live links open in new tabs.
6. Submit the contact form → row appears in `contact_enquiries` and under **Enquiries**; confirm the public (anon) key **cannot** select enquiries via the REST API.
7. Update the phone number in Settings → footer + contact page update.
8. Upload an image in Media Library (≤5 MB) → preview loads from Storage URL.
9. Add a testimonial → not visible until Approved **and** Published.
10. Deactivate a test admin → sign-in is rejected; try changing your own role via the API → rejected by trigger/policy.
11. Check responsive layouts at phone/tablet widths; submit a password reset from the login page.

## 11. Notes & assumptions

- Categories follow the brief's list; the DB enforces them with a CHECK constraint (extend the constraint if you add categories).
- `pages.is_published` is honoured by RLS for section visibility; the five seeded pages ship published. Keep `home` published.
- In local demo mode (no Supabase env, **dev builds only**), data lives in browser `localStorage` and the seeded demo admin exists only for evaluation, production builds fail closed and require Supabase Auth (§5). Production builds also ship security headers (CSP, `nosniff`, frame protection, see `vercel.json` / `public/_headers`), route-level code-splitting, and DB-backed length guards on enquiries.
- Project `hrqxnagxxzmnrglgzasc` has this schema applied via MCP migrations (`lfd_schema_rls`, `lfd_storage_and_seed`, `lfd_harden_helper_functions`, `lfd_fk_indexes`, `lfd_enquiry_length_guards`) with a Super Admin profile linked, see §5 to rotate its password/email to your own.
- SEO: per-page titles/descriptions are managed in Page Management and applied dynamically; `robots.txt` blocks `/admin`; `sitemap.xml` lists the main pages, services and the five seeded projects (regenerate/extend it as content grows, using absolute URLs on your domain).
