import type { CmsState } from '../types';

const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 10)}`;

export const DEFAULT_SETTINGS: CmsState['settings'] = {
  company_name: 'LFD Technologies',
  tagline: 'Technology, Creativity and Digital Solutions',
  description:
    'LFD Technologies delivers practical digital solutions, software systems, creative design and professional IT services that help individuals, businesses and organisations achieve more.',
  logo_url: '',
  favicon_url: '',
  phone: '+256 700 000 000',
  phone2: '',
  whatsapp: '256700000000',
  email: 'info@lfdtechnologies.com',
  location: 'Kasese Municipality, Uganda',
  address_note: '',
  facebook_url: '#',
  instagram_url: '#',
  twitter_url: '#',
  linkedin_url: '#',
  youtube_url: '#',
  seo_title: 'LFD Technologies | Technology, Creativity & Digital Solutions',
  seo_description:
    'LFD Technologies delivers software systems, websites, creative design and professional IT services from Kasese Municipality, Uganda.',
  footer_text: 'Practical technology solutions, creative design and reliable IT support, designed around your business needs.',
  maps_embed_url: '',
  hero_image_url: '',
  about_image_url: '',
};

const services: CmsState['services'] = [
  ['Graphics Design', 'graphics-design', 'Palette', 'Posters, flyers, banners, logos, business cards and complete branding materials that help your business stand out.', 'Professional graphic design for print and digital: posters, flyers, banners, logos, business cards and full branding materials. Tell us what you need designed and we will create clean, professional artwork ready for print or online use.'],
  ['Website Design', 'website-design', 'Globe', 'Modern, responsive and user-friendly websites for businesses, organisations and individuals.', 'We design and build modern, responsive websites that work well on phones, tablets and computers, suitable for businesses, organisations, schools, institutions and individuals.'],
  ['Web Hosting', 'web-hosting', 'Server', 'Website hosting and domain-related services so your website stays online and accessible.', 'Reliable website hosting and domain-related services, with guidance on choosing the right package for your website or system.'],
  ['Systems Design and Development', 'systems-design-development', 'Code2', 'Custom business management systems, school management systems, POS systems and other software solutions.', 'Custom software built around how your organisation works: business management systems, school management systems, point-of-sale (POS) systems and other tailored software solutions.'],
  ['Photography', 'photography', 'Camera', 'Professional photography services for events, products, organisations and personal occasions.', 'Professional photography for events, products, institutions and personal occasions. Contact us to discuss your requirements and booking.'],
  ['Stationery Printing and Photocopying', 'stationery-printing-photocopying', 'Printer', 'Document printing, photocopying and stationery services.', 'Document printing, photocopying and general stationery services for individuals, businesses and institutions.'],
  ['Video Lyrics Creation', 'video-lyrics-creation', 'Video', 'Professional lyric videos and creative video content.', 'Clean, well-timed lyric videos and creative video content for music and media projects.'],
  ['IT Remote Consultation', 'it-remote-consultation', 'Wrench', 'Technical support, troubleshooting, remote assistance and IT consultation.', 'Remote technical support and IT consultation: troubleshooting, guidance and practical help getting your computer and software working again.'],
  ['Computer Training', 'computer-training', 'GraduationCap', 'Practical computer skills training for beginners and intermediate learners.', 'Practical, hands-on computer training for beginners and intermediate learners, building real skills you can use at work and in business.'],
].map(([title, slug, icon, description, detailed], i) => ({
  id: uid('svc'),
  title: title as string,
  slug: slug as string,
  icon: icon as string,
  description: description as string,
  detailed_description: detailed as string,
  image_url: `/images/services/${slug}.svg`,
  display_order: i + 1,
  is_published: true,
  is_featured: i < 6,
}));

const projects: CmsState['projects'] = [
  {
    id: uid('prj'), title: 'PharmCare Portal', slug: 'pharmcare-portal', category: 'Healthcare Technology',
    description: "A healthcare-related web portal developed as part of the company's software development portfolio.",
    detailed_description: 'PharmCare Portal is a healthcare-related web portal developed by LFD Technologies. Visit the live demonstration to explore the project.',
    problem: '', features: 'Secure email and password login for authorised staff\nPharmacy Management System for pharmacy operations\nModern, clean web interface', technologies: '', live_url: 'https://pharmcare-portal.onrender.com/',
    logo_url: '/images/projects/pharmcare-portal.svg', thumbnail_url: '', is_featured: true, is_published: true, display_order: 1,
  },
  {
    id: uid('prj'), title: 'SmartPOS', slug: 'smartpos', category: 'Business Management Systems',
    description: 'A Point of Sale software project demonstrating business transaction and management software development.',
    detailed_description: 'SmartPOS is a point-of-sale software project demonstrating business transaction and management software development. Visit the live demonstration to explore the project.',
    problem: '', features: 'Point-of-sale checkout with cart and stock-aware selling\nProduct and stock management, including stock batches and low-stock alerts\nSales reports and insights: top products, most profitable items and payment methods\nUser accounts with roles; admins manage products and business settings\nSales are saved locally on the device as a safeguard', technologies: '', live_url: 'https://smartpos-1.netlify.app/',
    logo_url: '/images/projects/smartpos.svg', thumbnail_url: '', is_featured: true, is_published: true, display_order: 2,
  },
  {
    id: uid('prj'), title: 'Report Engine', slug: 'report-engine', category: 'Education Technology',
    description: 'An academic report generation and school reporting solution.',
    detailed_description: 'Report Engine is an academic report generation and school reporting solution developed by LFD Technologies. Visit the live demonstration to explore the project.',
    problem: '', features: 'Academic report generation for schools\nSchool reporting workflows', technologies: '', live_url: 'https://report-engine.unaux.com/',
    logo_url: '/images/projects/report-engine.svg', thumbnail_url: '', is_featured: true, is_published: true, display_order: 3,
  },
  {
    id: uid('prj'), title: 'White F Tours & Travel', slug: 'white-f-tours-travel', category: 'Tourism and Travel',
    description: 'A tourism and travel website project designed to present travel-related information and services.',
    detailed_description: 'White F Tours & Travel is a tourism and travel website project designed to present travel-related information and services. Visit the live website to explore it.',
    problem: '', features: 'Travel and tourism information presented for visitors\nTourism and travel services showcase', technologies: '', live_url: 'https://tour-and-travel-theta-one.vercel.app/',
    logo_url: '/images/projects/white-f-tours-travel.svg', thumbnail_url: '', is_featured: true, is_published: true, display_order: 4,
  },
  {
    id: uid('prj'), title: 'Combridge Polytechnic', slug: 'combridge-polytechnic', category: 'Education Technology',
    description: 'An institutional website project for an educational institution.',
    detailed_description: 'Combridge Polytechnic is an institutional website project for an educational institution, developed by LFD Technologies. Visit the live website to explore it.',
    problem: '', features: '25+ diploma and certificate programs across Health and Medical Sciences, Agriculture, Design and Technology, and Business and Management\n100% practical, hands-on training with laboratories and field work\nDirect mentorship by industry experts\nDay and weekend study sessions\nOnline applications and admissions enquiries', technologies: '', live_url: 'https://www.combridgepolytechnic.com/',
    logo_url: '/images/projects/combridge-polytechnic.svg', thumbnail_url: '', is_featured: true, is_published: true, display_order: 5,
  },
];

const homePageId = uid('page');
const aboutPageId = uid('page');

export const DEFAULT_HERO_SLIDES: CmsState['heroSlides'] = [
  {
    id: 'hero-slide-1', title: 'Technology, Creativity and Digital Solutions for Your Business.',
    subtitle: '',
    description: 'Practical digital solutions, software systems, creative design and professional IT services that help individuals, businesses and organisations achieve more.',
    image_url: '/images/hero/hero-1.svg', primary_text: 'Explore Our Services', primary_link: '/services',
    secondary_text: 'Get in Touch', secondary_link: '/contact', display_order: 1, is_published: true,
  },
  {
    id: 'hero-slide-2', title: 'Software Systems Built Around Your Business',
    subtitle: 'Systems Design and Development',
    description: 'Custom business management systems, school systems, POS and tailored software, designed around how your organisation works.',
    image_url: '/images/hero/hero-2.svg', primary_text: 'View Our Work', primary_link: '/portfolio',
    secondary_text: 'Discuss a System', secondary_link: '/contact', display_order: 2, is_published: true,
  },
  {
    id: 'hero-slide-3', title: 'Websites and Design That Represent You Well',
    subtitle: 'Website Design and Graphics',
    description: 'Modern websites, branding and creative design for businesses, institutions and individuals.',
    image_url: '/images/hero/hero-3.svg', primary_text: 'Explore Our Services', primary_link: '/services',
    secondary_text: 'Get a Quote', secondary_link: '/contact', display_order: 3, is_published: true,
  },
];

export function seedState(): CmsState {
  return {
    settings: { ...DEFAULT_SETTINGS },
    heroSlides: DEFAULT_HERO_SLIDES.map(s => ({ ...s })),
    teamMembers: [], // real people are added from the dashboard; never invented
    pages: [
      {
        id: homePageId, slug: 'home', title: 'Homepage',
        content: 'Technology, Creativity and Digital Solutions for Your Business.',
        meta_title: 'LFD Technologies | Technology, Creativity & Digital Solutions',
        meta_description: DEFAULT_SETTINGS.seo_description, is_published: true,
      },
      {
        id: aboutPageId, slug: 'about', title: 'About Us',
        content:
          'LFD Technologies is a multipurpose IT and digital solutions company based in Kasese Municipality, Uganda. We help individuals, businesses and organisations achieve more through practical technology, creative design and reliable support.\n\nFrom custom software systems and websites to graphics design, printing, photography and computer training, our work is built around one principle: solutions designed around your needs.',
        meta_title: 'About Us | LFD Technologies',
        meta_description: 'Learn about LFD Technologies, an IT and digital solutions company in Kasese Municipality, Uganda.',
        is_published: true,
      },
      {
        id: uid('page'), slug: 'services', title: 'Services',
        content: 'Professional IT, software, design and digital services.',
        meta_title: 'Our Services | LFD Technologies', meta_description: 'Explore the services offered by LFD Technologies.', is_published: true,
      },
      {
        id: uid('page'), slug: 'portfolio', title: 'Portfolio, Turning Ideas Into Digital Solutions',
        content: 'Explore some of the websites, software systems and digital solutions developed by LFD Technologies.',
        meta_title: 'Portfolio | LFD Technologies', meta_description: 'View projects developed by LFD Technologies.', is_published: true,
      },
      {
        id: uid('page'), slug: 'contact', title: 'Contact Us',
        content: 'Get in touch with LFD Technologies for a quote or enquiries.',
        meta_title: 'Contact Us | LFD Technologies', meta_description: 'Contact LFD Technologies in Kasese Municipality, Uganda.', is_published: true,
      },
    ],
    sections: [
      { id: uid('sec'), page_id: homePageId, section_key: 'hero', heading: 'Technology, Creativity and Digital Solutions for Your Business.', description: DEFAULT_SETTINGS.description, image_url: '', content: '', display_order: 1, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'featured_services', heading: 'Our Services', description: 'Practical digital and IT services for your business or organisation.', image_url: '', content: '', display_order: 2, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'about_preview', heading: 'About LFD Technologies', description: 'A multipurpose IT and digital solutions company based in Kasese Municipality, Uganda.', image_url: '', content: '', display_order: 3, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'featured_projects', heading: 'Featured Projects', description: 'Selected work from our portfolio.', image_url: '', content: '', display_order: 4, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'why_choose_us', heading: 'Why Choose Us', description: '', image_url: '', content: 'Practical technology solutions|Customer-focused services|Professional creativity|Reliable technical support|Solutions designed around business needs', display_order: 5, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'testimonials', heading: 'What Our Customers Say', description: '', image_url: '', content: '', display_order: 6, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'team', heading: 'Meet Our Team', description: 'The people behind LFD Technologies.', image_url: '', content: '', display_order: 7, is_visible: true },
      { id: uid('sec'), page_id: homePageId, section_key: 'cta', heading: "Let's Build Something Great Together", description: "Tell us about your project or challenge, we'll help you find a practical digital solution.", image_url: '', content: '', display_order: 8, is_visible: true },
      { id: uid('sec'), page_id: aboutPageId, section_key: 'mission', heading: 'Our Mission', description: 'To deliver practical, reliable and creative digital solutions that help individuals, businesses and organisations in Kasese and beyond achieve more through technology.', image_url: '', content: '', display_order: 1, is_visible: true },
      { id: uid('sec'), page_id: aboutPageId, section_key: 'vision', heading: 'Our Vision', description: 'To be a trusted technology partner, known for practical solutions, professional creativity and reliable support.', image_url: '', content: '', display_order: 2, is_visible: true },
      { id: uid('sec'), page_id: aboutPageId, section_key: 'values', heading: 'Our Core Values', description: '', image_url: '', content: 'Professionalism|Reliability|Creativity|Customer Focus|Practical Problem-Solving|Integrity', display_order: 3, is_visible: true },
      { id: uid('sec'), page_id: aboutPageId, section_key: 'team', heading: 'Meet Our Team', description: 'The people behind LFD Technologies.', image_url: '', content: '', display_order: 4, is_visible: true },
    ],
    services,
    projects,
    projectImages: [],
    testimonials: [],
    enquiries: [],
    profiles: [
      {
        id: 'local-super-admin',
        full_name: 'LFD Super Administrator',
        email: 'admin@lfdtechnologies.com',
        role: 'super_admin',
        is_active: true,
        // Local-demo mode only (DEV builds). Stripped/excluded in production:
        // when Supabase is configured this account is ignored and authentication
        // is handled entirely by Supabase Auth.
        password: import.meta.env.DEV ? 'Admin@LFD2026' : undefined,
        created_at: new Date().toISOString(),
      },
    ],
    media: [],
    logs: [],
  };
}

export const createId = uid;
export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'item';
