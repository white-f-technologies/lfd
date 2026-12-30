-- Custom logo per portfolio project + researched feature lists.
-- Features contain only what is verifiable on each live project (or its
-- known description); administrators can edit them in the dashboard.
alter table public.portfolio_projects
  add column if not exists logo_url text;

update public.portfolio_projects set logo_url = '/images/projects/' || slug || '.svg'
where logo_url is null or logo_url = '';

update public.portfolio_projects set features = concat(
  'Secure email and password login for authorised staff', chr(10),
  'Pharmacy Management System for pharmacy operations', chr(10),
  'Modern, clean web interface')
where slug = 'pharmcare-portal';

update public.portfolio_projects set features = concat(
  'Point-of-sale checkout with cart and stock-aware selling', chr(10),
  'Product and stock management, including stock batches and low-stock alerts', chr(10),
  'Sales reports and insights: top products, most profitable items and payment methods', chr(10),
  'User accounts with roles; admins manage products and business settings', chr(10),
  'Sales are saved locally on the device as a safeguard')
where slug = 'smartpos';

update public.portfolio_projects set features = concat(
  'Academic report generation for schools', chr(10),
  'School reporting workflows')
where slug = 'report-engine';

update public.portfolio_projects set features = concat(
  'Travel and tourism information presented for visitors', chr(10),
  'Tourism and travel services showcase')
where slug = 'white-f-tours-travel';

update public.portfolio_projects set features = concat(
  '25+ diploma and certificate programs across Health and Medical Sciences, Agriculture, Design and Technology, and Business and Management', chr(10),
  '100% practical, hands-on training with laboratories and field work', chr(10),
  'Direct mentorship by industry experts', chr(10),
  'Day and weekend study sessions', chr(10),
  'Online applications and admissions enquiries')
where slug = 'combridge-polytechnic';
