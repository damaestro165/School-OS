export const defaultStats = [
  { id: '1', label: 'Academic Level', value: 'Primary & Secondary', icon: 'GraduationCap' },
  { id: '2', label: 'Curriculum', value: 'STEM & Arts', icon: 'BookOpen' },
  { id: '3', label: 'Pass Rate', value: '99.4% Distinction', icon: 'Award' },
  { id: '4', label: 'Accreditation', value: 'Government Approved', icon: 'CheckCircle2' },
];

export const defaultAcademics = {
  title: 'Academic Curricula & Pathways',
  subtitle: 'Designed to ignite curiosity, develop analytical rigor, and nurture creative leadership.',
  programs: [
    {
      id: 'early-years',
      title: 'Early Years & Kindergarten',
      description: 'Play-based foundational literacy, numeracy, and sensory development in a nurturing, safe environment.',
      icon: 'Sparkles',
      color: 'blue',
    },
    {
      id: 'primary',
      title: 'Primary & Junior School',
      description: 'Core mastery in STEM, language, social studies, and creative expression with interactive learning tech.',
      icon: 'BookOpen',
      color: 'emerald',
    },
    {
      id: 'secondary',
      title: 'Senior Secondary & Pre-Varsity',
      description: 'Specialized sciences, business, and arts tracks with college prep, mentoring, and university placement.',
      icon: 'GraduationCap',
      color: 'purple',
    },
  ],
};

export const defaultAdmissions = {
  badge: 'Admissions Open',
  headline: 'Take the First Step Toward Your Child’s Future',
  description: 'Spaces are limited. Apply online today or schedule a guided campus tour with our admissions council.',
  buttonText: 'Apply Online Now',
};

export const defaultGallery = {
  title: 'Campus Facilities & Life',
  subtitle: 'Explore learning labs, sports arenas, and vibrant student activities.',
  layout: 'grid',
};

export const defaultThemeConfig = {
  fontFamily: 'sans',
  accentColor: '#3b82f6',
  headerBg: 'light',
  footerBg: '#0f172a',
  buttonColor: '#1e40af',
  buttonRadius: 'rounded-xl',
  baseFontSize: 'base',
  headingWeight: 'extrabold',
};

export const defaultPrincipal = {
  name: 'Dr. Sarah Jenkins',
  title: 'Principal & Head of School',
  quote: 'Education is not just preparation for life; education is life itself. We nurture every child to discover their innate potential and lead with integrity.',
  bio: 'With over 20 years in international education, our leadership team ensures rigorous academic standards paired with empathetic pastoral care.',
  imageUrl: '',
};

export const defaultFaqs = [
  {
    q: 'What is the admission procedure for new students?',
    a: 'Parents can fill out the online preliminary admission form. Once received, our admissions team will schedule an assessment date and campus tour for your child.',
  },
  {
    q: 'Are scholarship programs available for outstanding students?',
    a: 'Yes, we offer academic, athletic, and creative arts merit scholarships for qualifying students entering primary and secondary levels.',
  },
  {
    q: 'What extracurricular activities and clubs are offered?',
    a: 'We offer robotics, chess, debate club, swimming, musical ensemble, football, coding, and environmental conservation clubs.',
  },
  {
    q: 'How do parents stay updated on student academic progress?',
    a: 'Parents receive real-time updates through our School-OS Parent Portal, including attendance, term report cards, teacher notes, and fee status.',
  },
];

export const defaultTestimonials = [
  {
    name: 'Mrs. Adebayo C.',
    role: 'Parent of Grade 5 Student',
    comment: 'Enrolling our daughter here was the best decision. Her confidence, reading proficiency, and creative thinking have blossomed tremendously!',
    rating: 5,
  },
  {
    name: 'Mr. David O.',
    role: 'High School Alumni Parent',
    comment: 'The teachers go above and beyond. The digital portal also keeps us seamlessly informed on grades, attendance, and school events.',
    rating: 5,
  },
  {
    name: 'Dr. Kimberly Adams',
    role: 'Parent of Grade 8 Student',
    comment: 'Exceptional STEM curriculum and supportive faculty. The school culture truly fosters both character and academic brilliance.',
    rating: 5,
  },
];

export const defaultSections = [
  { id: 'hero', type: 'hero', enabled: true, title: 'Hero Banner' },
  { id: 'stats', type: 'stats', enabled: true, title: 'Key Metrics Strip' },
  { id: 'announcements', type: 'announcements', enabled: true, title: 'Public Notice Board' },
  { id: 'principal', type: 'principal', enabled: true, title: "Principal's Welcome" },
  { id: 'academics', type: 'academics', enabled: true, title: 'Academic Programs' },
  { id: 'calendar', type: 'calendar', enabled: true, title: 'Academic Calendar & Dates' },
  { id: 'admissions', type: 'admissions', enabled: true, title: 'Admissions CTA Banner' },
  { id: 'gallery', type: 'gallery', enabled: true, title: 'Campus Life Gallery' },
  { id: 'news', type: 'news', enabled: true, title: 'Latest News & Articles' },
  { id: 'testimonials', type: 'testimonials', enabled: true, title: 'Parent Testimonials' },
  { id: 'faq', type: 'faq', enabled: true, title: 'Frequently Asked Questions' },
  { id: 'contact', type: 'contact', enabled: true, title: 'Contact Form & Location' },
];

export const defaultSettings = {
  templateId: 'modern',
  isPublished: false,
  hasUnpublishedChanges: false,
  primaryColor: '#1e40af',
  heroImageUrl: '',
  headline: 'Welcome to our school',
  intro: 'A complete school website managed directly from the admin portal.',
  primaryAction: 'Apply for admission',
  announcement: 'Admissions are open for the new academic session.',
  facebook: '',
  instagram: '',
  x: '',
  metaTitle: 'School Website - Excellence in Education',
  metaDescription: 'Official website for school news, admissions, academics, events, and parent updates.',
  sections: defaultSections,
  sectionStyles: {},
  customBlocks: {},
  principal: defaultPrincipal,
  faqs: defaultFaqs,
  testimonials: defaultTestimonials,
  stats: defaultStats,
  academics: defaultAcademics,
  admissions: defaultAdmissions,
  gallery: defaultGallery,
  themeConfig: defaultThemeConfig,
};

export const defaultPages = [
  { _id: 'home', title: 'Home', slug: '/', status: 'published', updatedAt: new Date().toISOString() },
  { _id: 'about', title: 'About Us', slug: '/about', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'academics', title: 'Academics', slug: '/academics', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'admissions', title: 'Admissions', slug: '/admissions', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'contact', title: 'Contact', slug: '/contact', status: 'published', updatedAt: new Date().toISOString() },
];

export const websiteTemplates = [
  {
    id: 'modern',
    name: 'Modern Academy',
    badge: 'Popular',
    desc: 'Bold gradients, crisp geometry, clean sans-serif typography & dynamic stat highlights.',
    themeBg: 'bg-gradient-to-br from-blue-700 via-indigo-800 to-slate-900',
    primary: '#1e40af',
  },
  {
    id: 'classic',
    name: 'Classic Heritage',
    badge: 'Stately',
    desc: 'Traditional prestige, warm amber & gold accents, serif headings & crested framing.',
    themeBg: 'bg-gradient-to-br from-amber-900 via-amber-950 to-stone-900',
    primary: '#78350f',
  },
  {
    id: 'community',
    name: 'Community Campus',
    badge: 'Welcoming',
    desc: 'Approachability, natural teal & emerald tones, rounded cards & vibrant community feel.',
    themeBg: 'bg-gradient-to-br from-teal-800 via-teal-900 to-emerald-950',
    primary: '#0f766e',
  },
];

export const colorPalettes = [
  { name: 'Oxford Navy', primary: '#1e40af', secondary: '#3b82f6', bg: '#eff6ff' },
  { name: 'Emerald Academy', primary: '#047857', secondary: '#10b981', bg: '#ecfdf5' },
  { name: 'Royal Crimson', primary: '#881337', secondary: '#e11d48', bg: '#fff1f2' },
  { name: 'Midnight Indigo', primary: '#312e81', secondary: '#6366f1', bg: '#eef2ff' },
  { name: 'Regal Amber', primary: '#b45309', secondary: '#f59e0b', bg: '#fffbeb' },
  { name: 'Modern Slate', primary: '#334155', secondary: '#64748b', bg: '#f8fafc' },
];

export const CUSTOM_BLOCK_TEMPLATES = [
  {
    kind: 'rich_text',
    label: 'Rich Content Block',
    desc: 'Custom heading, story & CTA button',
    defaultData: {
      eyebrow: 'Campus Spotlight',
      title: 'Excellence Inside & Outside the Classroom',
      body: 'Share your school story, accreditation highlights, STEM laboratories, or boarding facilities in a dedicated section.',
      ctaLabel: 'Learn More',
      ctaSlug: '/about',
    },
  },
  {
    kind: 'split_feature',
    label: 'Image + Text Feature',
    desc: 'Two-column spotlight with photo & bullets',
    defaultData: {
      eyebrow: 'Why Families Choose Us',
      title: 'Modern Laboratories & Personalized Mentorship',
      body: 'Every student benefits from small class ratios, hands-on science labs, and structured pastoral care.',
      imageUrl: '',
      imagePosition: 'right',
      bullets: ['Dedicated STEM & Robotics Lab', 'Small Class Sizes', 'Safe & Monitored Campus'],
    },
  },
  {
    kind: 'video_embed',
    label: 'Campus Video Tour',
    desc: 'Embed a YouTube or Vimeo welcome tour',
    defaultData: {
      eyebrow: 'Virtual Tour',
      title: 'Take a Virtual Walk Through Our Campus',
      body: 'Watch highlights from our classrooms, sports complex, and annual cultural day.',
      videoUrl: '',
    },
  },
];
