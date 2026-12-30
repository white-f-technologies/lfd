export type Role = 'super_admin' | 'content_manager';
export type EnquiryStatus = 'New' | 'Read' | 'In Progress' | 'Resolved';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  is_active: boolean;
  password?: string; // local-demo mode only; never used when Supabase Auth is configured
  created_at?: string;
  updated_at?: string;
}

export interface SiteSettings {
  company_name: string;
  tagline: string;
  description: string;
  logo_url: string;
  favicon_url: string;
  phone: string;
  phone2: string;
  whatsapp: string;
  email: string;
  location: string;
  address_note: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  linkedin_url: string;
  youtube_url: string;
  seo_title: string;
  seo_description: string;
  footer_text: string;
  maps_embed_url: string;
  hero_image_url: string;
  about_image_url: string;
}

export interface PageRecord {
  id: string;
  slug: string;
  title: string;
  content: string;
  meta_title: string;
  meta_description: string;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PageSection {
  id: string;
  page_id: string;
  section_key: string;
  heading: string;
  description: string;
  image_url: string;
  content: string;
  display_order: number;
  is_visible: boolean;
  updated_at?: string;
}

export interface Service {
  id: string;
  title: string;
  slug: string;
  description: string;
  detailed_description: string;
  image_url: string;
  icon: string;
  display_order: number;
  is_published: boolean;
  is_featured: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  slug: string;
  description: string;
  detailed_description: string;
  problem: string;
  features: string;
  category: string;
  live_url: string;
  logo_url: string;
  thumbnail_url: string;
  technologies: string;
  is_featured: boolean;
  is_published: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface PortfolioImage {
  id: string;
  project_id: string;
  image_url: string;
  alt_text: string;
  display_order: number;
  created_at?: string;
}

export interface Testimonial {
  id: string;
  customer_name: string;
  customer_position: string;
  testimonial: string;
  image_url: string;
  is_approved: boolean;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ContactEnquiry {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  service_interested: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  admin_notes: string;
  created_at?: string;
  updated_at?: string;
}

export interface ActivityLog {
  id: string;
  admin_id: string;
  admin_name?: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at?: string;
}

export interface TeamMember {
  id: string;
  full_name: string;
  role: string;
  bio: string;
  photo_url: string;
  email: string;
  phone: string;
  facebook_url: string;
  instagram_url: string;
  twitter_url: string;
  linkedin_url: string;
  display_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HeroSlide {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  image_url: string;
  primary_text: string;
  primary_link: string;
  secondary_text: string;
  secondary_link: string;
  display_order: number;
  is_published: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface MediaItem {
  id: string;
  name: string;
  url: string;
  bucket: string;
  size: number;
  mime: string;
  created_at?: string;
}

export interface CmsState {
  settings: SiteSettings;
  heroSlides: HeroSlide[];
  teamMembers: TeamMember[];
  pages: PageRecord[];
  sections: PageSection[];
  services: Service[];
  projects: PortfolioProject[];
  projectImages: PortfolioImage[];
  testimonials: Testimonial[];
  enquiries: ContactEnquiry[];
  profiles: Profile[];
  media: MediaItem[];
  logs: ActivityLog[];
}

export const PROJECT_CATEGORIES = [
  'All Projects',
  'Web Development',
  'Business Management Systems',
  'Healthcare Technology',
  'Education Technology',
  'Tourism and Travel',
  'Other Digital Solutions',
] as const;

export const SERVICE_ICON_OPTIONS = [
  'Palette','Globe','Server','Code2','Camera','Printer','Video','Wrench','GraduationCap','MonitorSmartphone','Briefcase','Headphones'
];
