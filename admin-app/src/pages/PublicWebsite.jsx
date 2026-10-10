import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Facebook,
  FileText,
  GraduationCap,
  Heart,
  HelpCircle,
  Image,
  Info,
  Instagram,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  Phone,
  Quote,
  School,
  Send,
  Sliders,
  Sparkles,
  Star,
  Trash2,
  Twitter,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { websiteService } from '../services';

const normalizeSlug = (value = '') => {
  const cleaned = String(value || '').replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '/';
};

const pageKey = (page) => normalizeSlug(page.slug || page.id || page._id || '');

function formatCalendarDate(value) {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function RenderDynamicIcon({ name, className = 'w-6 h-6' }) {
  if (name === 'BookOpen') return <BookOpen className={className} />;
  if (name === 'Users') return <Users className={className} />;
  if (name === 'Award') return <Award className={className} />;
  if (name === 'CheckCircle2') return <CheckCircle2 className={className} />;
  if (name === 'Sparkles') return <Sparkles className={className} />;
  if (name === 'Clock') return <Clock className={className} />;
  if (name === 'Star') return <Star className={className} />;
  if (name === 'Heart') return <Heart className={className} />;
  if (name === 'Zap') return <Zap className={className} />;
  return <GraduationCap className={className} />;
}

export default function PublicWebsite({
  data = {},
  embedded = false,
  initialSlug = '/',
  onNavigate,
  schoolHint = '',
  selectedSectionId = null,
  onSelectSection = null,
  onToggleSection = null,
  onDeleteSection = null,
}) {
  const {
    settings = {},
    pages = [],
    posts = [],
    media = [],
    sessions = [],
    announcements = [],
  } = data;

  const [activeTab, setActiveTab] = useState(normalizeSlug(initialSlug));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState(null);
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);

  // Contact / Inquiry state
  const [inquiryForm, setInquiryForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState('');
  const [inquiryError, setInquiryError] = useState('');

  // Admission Application state
  const [admissionForm, setAdmissionForm] = useState({
    studentName: '',
    classApplied: '',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    previousSchool: '',
    notes: '',
  });
  const [admissionSubmitting, setAdmissionSubmitting] = useState(false);
  const [admissionSuccess, setAdmissionSuccess] = useState('');
  const [admissionError, setAdmissionError] = useState('');

  const templateId = settings.templateId || 'modern';
  const schoolName = settings.school?.name || settings.headline || 'Our School';
  const primaryColor = settings.school?.primaryColor || settings.primaryColor || '#1e40af';
  const motto = settings.school?.motto || 'Empowering Minds, Shaping Futures';
  
  // Granular Theme Customization Controls
  const themeConfig = settings.themeConfig || {};
  const buttonColor = themeConfig.buttonColor || primaryColor;
  const buttonRadius = themeConfig.buttonRadius || 'rounded-xl';
  const footerBg = themeConfig.footerBg || (templateId === 'classic' ? '#291807' : templateId === 'community' ? '#042f2e' : '#0f172a');
  const baseFontSizeClass = themeConfig.baseFontSize === 'sm' ? 'text-sm' : themeConfig.baseFontSize === 'lg' ? 'text-lg' : 'text-base';
  const headingWeightClass = themeConfig.headingWeight === 'bold' ? 'font-bold' : themeConfig.headingWeight === 'black' ? 'font-black' : 'font-extrabold';
  const fontFamilyClass = themeConfig.fontFamily === 'serif' ? 'font-serif' : themeConfig.fontFamily === 'rounded' ? 'font-sans tracking-wide' : 'font-sans';

  const heroMedia = useMemo(
    () => media.find((item) => item.purpose === 'hero' || item.type === 'hero') || media[0],
    [media]
  );

  const publishedPages = useMemo(
    () => (pages.length ? pages : [
      { id: 'home', title: 'Home', slug: '/' },
      { id: 'about', title: 'About Us', slug: '/about' },
      { id: 'academics', title: 'Academics', slug: '/academics' },
      { id: 'admissions', title: 'Admissions', slug: '/admissions' },
      { id: 'contact', title: 'Contact', slug: '/contact' },
    ]),
    [pages]
  );

  useEffect(() => {
    setActiveTab(normalizeSlug(initialSlug));
  }, [initialSlug]);

  const activePage = useMemo(
    () => publishedPages.find((page) => pageKey(page) === activeTab) || publishedPages[0],
    [activeTab, publishedPages]
  );

  const handlePageSelect = (page) => {
    const nextSlug = pageKey(page);
    setActiveTab(nextSlug);
    onNavigate?.(nextSlug);
  };

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    setInquirySubmitting(true);
    setInquirySuccess('');
    setInquiryError('');
    try {
      const hint = schoolHint || settings.school?.subdomain || settings.school?.customDomain || '';
      const response = await websiteService.submitInquiry(inquiryForm, hint);
      setInquirySuccess(response.message || 'Your inquiry has been submitted successfully.');
      setInquiryForm({ name: '', email: '', phone: '', subject: '', message: '' });
    } catch (err) {
      setInquiryError(err.response?.data?.error || 'Failed to submit inquiry. Please try again.');
    } finally {
      setInquirySubmitting(false);
    }
  };

  const handleAdmissionSubmit = async (e) => {
    e.preventDefault();
    setAdmissionSubmitting(true);
    setAdmissionSuccess('');
    setAdmissionError('');
    try {
      const hint = schoolHint || settings.school?.subdomain || settings.school?.customDomain || '';
      const payload = {
        name: `${admissionForm.parentName} (Parent of ${admissionForm.studentName})`,
        email: admissionForm.parentEmail,
        phone: admissionForm.parentPhone,
        subject: `Admission Application: ${admissionForm.studentName} (${admissionForm.classApplied || 'General'})`,
        message: `Student: ${admissionForm.studentName}\nClass/Level Applied: ${admissionForm.classApplied || 'Not specified'}\nParent/Guardian: ${admissionForm.parentName}\nPrevious School: ${admissionForm.previousSchool || 'N/A'}\nAdditional Notes: ${admissionForm.notes || 'None'}`,
      };
      const response = await websiteService.submitInquiry(payload, hint);
      setAdmissionSuccess(response.message || 'Application submitted successfully! The admissions officer will contact you shortly.');
      setAdmissionForm({ studentName: '', classApplied: '', parentName: '', parentPhone: '', parentEmail: '', previousSchool: '', notes: '' });
    } catch (err) {
      setAdmissionError(err.response?.data?.error || 'Failed to submit application. Please try again.');
    } finally {
      setAdmissionSubmitting(false);
    }
  };

  const publishedPosts = useMemo(
    () => (posts.length ? posts : [
      {
        id: 'p1',
        title: 'Welcome to the New Academic Session',
        category: 'News',
        excerpt: 'We are thrilled to welcome all students, parents, and faculty back for a successful term.',
        contentHtml: '<p>We are thrilled to welcome all students, parents, and faculty back for a successful term. Our academic programs, extracurricular offerings, and faculty guidance remain committed to student success.</p>',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'p2',
        title: 'Admissions Open for 2026/2027 Academic Session',
        category: 'Admissions',
        excerpt: 'Application forms for new admissions are now available online and at the administrative office.',
        contentHtml: '<p>Application forms for new admissions are now available online and at the administrative office. We invite prospective families to submit their applications early to reserve entrance assessment dates.</p>',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'p3',
        title: 'Annual Sports & Cultural Festival Announced',
        category: 'Events',
        excerpt: 'Join us next month for our annual celebration of athletic and creative talent.',
        contentHtml: '<p>Join us next month for our annual celebration of athletic and creative talent. Events include track & field competitions, musical performances, and art showcases.</p>',
        createdAt: new Date().toISOString(),
      },
    ]),
    [posts]
  );

  // Synced Academic Session & Calendar
  const currentSession = settings.school?.currentSession || sessions[0] || {
    name: '2025/2026 Academic Session',
    terms: [
      { name: 'First Term', startDate: '2025-09-08', endDate: '2025-12-19' },
      { name: 'Second Term', startDate: '2026-01-12', endDate: '2026-04-10' },
      { name: 'Third Term', startDate: '2026-04-27', endDate: '2026-07-24' },
    ],
  };

  const currentTermName = settings.school?.currentTerm || 'First Term';

  // Synced Public Announcements
  const publicAnnouncements = useMemo(() => {
    if (announcements && announcements.length > 0) return announcements;
    return [
      {
        _id: 'a1',
        title: 'Entrance Examination Dates for Incoming Students',
        message: 'The First Batch of Entrance Examinations and assessments for new academic admissions will hold on Saturday, 18th July. Registered parents should check their emails for candidate venue details.',
        priority: 'urgent',
        publishedAt: new Date().toISOString(),
      },
      {
        _id: 'a2',
        title: 'Resumption Protocol & School Uniform Fitting',
        message: 'The school administrative store is open Mondays through Fridays from 9:00 AM to 3:00 PM for collection of school uniforms, sports kits, and customized exercise books.',
        priority: 'important',
        publishedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
      {
        _id: 'a3',
        title: 'STEM & Robotics Exhibition Open House',
        message: 'We warmly invite parents and prospective families to our annual Student Science & Innovation Fair on the campus main grounds.',
        priority: 'general',
        publishedAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      },
    ];
  }, [announcements]);

  // Extract configured sections or fall back to defaults
  const customSections = settings.sections || [
    { id: 'hero', type: 'hero', enabled: true, title: 'Hero Banner' },
    { id: 'stats', type: 'stats', enabled: true, title: 'Key Metrics' },
    { id: 'announcements', type: 'announcements', enabled: true, title: 'Public Notice Board' },
    { id: 'principal', type: 'principal', enabled: true, title: "Principal's Welcome" },
    { id: 'academics', type: 'academics', enabled: true, title: 'Academic Programs' },
    { id: 'calendar', type: 'calendar', enabled: true, title: 'Academic Calendar & Dates' },
    { id: 'admissions', type: 'admissions', enabled: true, title: 'Admissions CTA' },
    { id: 'gallery', type: 'gallery', enabled: true, title: 'Campus Gallery' },
    { id: 'news', type: 'news', enabled: true, title: 'News & Updates' },
    { id: 'testimonials', type: 'testimonials', enabled: true, title: 'Parent Testimonials' },
    { id: 'faq', type: 'faq', enabled: true, title: 'Frequently Asked Questions' },
    { id: 'contact', type: 'contact', enabled: true, title: 'Contact & Map' },
  ];

  const sectionWrapperProps = (sectionId, label) => {
    if (!embedded || !onSelectSection) return {};
    const isSelected = selectedSectionId === sectionId;
    return {
      onClick: (e) => {
        e.stopPropagation();
        onSelectSection(sectionId);
      },
      className: `relative transition-all cursor-pointer group select-none ${
        isSelected
          ? 'ring-3 ring-blue-600 ring-offset-2 z-20 shadow-xl'
          : 'hover:ring-2 hover:ring-blue-400/80 hover:ring-offset-1'
      }`,
      title: `Click to customize ${label}`,
    };
  };

  const renderSectionBadge = (sectionId, label) => {
    if (!embedded) return null;
    const isSelected = selectedSectionId === sectionId;
    return (
      <div className={`absolute top-3 right-3 z-30 flex items-center gap-1.5 transition-all ${
        isSelected ? 'opacity-100 scale-100' : 'opacity-0 group-hover:opacity-100'
      }`}>
        {/* Floating Quick Action Pill */}
        <div className="flex items-center gap-1 rounded-xl bg-slate-900/90 text-white p-1 shadow-2xl backdrop-blur-md ring-1 ring-white/20">
          <span className="flex items-center gap-1 px-2 py-0.5 text-[11px] font-extrabold text-white">
            <span className={`h-2 w-2 rounded-full ${isSelected ? 'bg-blue-400 animate-pulse' : 'bg-emerald-400'}`} />
            <span>{label}</span>
          </span>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectSection?.(sectionId);
            }}
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-blue-500 transition-colors shadow-xs"
            title="Open block inspector"
          >
            <Sliders size={11} /> Edit
          </button>

          {onToggleSection && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSection(sectionId);
              }}
              className="rounded-lg p-1 text-slate-300 hover:bg-white/20 hover:text-white transition-colors"
              title="Hide section"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
    );
  };

  // Principal Config
  const principalConfig = settings.principal || {
    name: 'Dr. Sarah Jenkins',
    title: 'Principal & Head of School',
    quote: 'Education is not just preparation for life; education is life itself. We nurture every child to discover their innate potential and lead with integrity.',
    bio: 'With over 20 years in international education, our leadership team ensures rigorous academic standards paired with empathetic pastoral care.',
    imageUrl: '',
  };

  // FAQ Config
  const faqList = settings.faqs || [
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

  // Testimonials Config
  const testimonials = settings.testimonials || [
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

  // Dynamic Key Metrics / Stats Config
  const defaultStats = [
    { id: '1', label: 'Academic Level', value: 'Primary & Secondary', icon: 'GraduationCap' },
    { id: '2', label: 'Curriculum', value: 'STEM & Arts', icon: 'BookOpen' },
    { id: '3', label: 'Pass Rate', value: '99.4% Distinction', icon: 'Award' },
    { id: '4', label: 'Accreditation', value: 'Government Approved', icon: 'CheckCircle2' },
  ];
  const statsList = settings.stats && settings.stats.length > 0 ? settings.stats : defaultStats;

  // Dynamic Academic Curricula Config
  const academicsConfig = settings.academics || {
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

  // Dynamic Admissions CTA Config
  const admissionsConfig = settings.admissions || {
    badge: `Admissions Open for ${currentSession.name || '2026/2027'}`,
    headline: 'Take the First Step Toward Your Child’s Future',
    description: 'Spaces are limited. Apply online today or schedule a guided campus tour with our admissions council.',
    buttonText: 'Apply Online Now',
  };

  // Dynamic Campus Gallery Config
  const galleryConfig = settings.gallery || {
    title: 'Campus Facilities & Life',
    subtitle: 'Explore learning labs, sports arenas, and vibrant student activities.',
    layout: 'grid',
  };

  return (
    <div className={`min-h-screen ${fontFamilyClass} ${baseFontSizeClass} text-slate-800 ${embedded ? '' : 'w-full'} ${templateId === 'classic' ? 'bg-amber-50/30' : templateId === 'community' ? 'bg-emerald-50/20' : 'bg-slate-50'}`}>
      {/* Announcement Bar */}
      {settings.announcement ? (
        <div className={`px-4 py-2.5 text-center text-xs font-bold text-white shadow-sm ${
          templateId === 'classic'
            ? 'bg-amber-900'
            : templateId === 'community'
              ? 'bg-teal-700'
              : 'bg-gradient-to-r from-blue-700 to-indigo-800'
        }`}>
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <Megaphone size={14} className="animate-bounce shrink-0" />
            <span>{settings.announcement}</span>
          </div>
        </div>
      ) : null}

      {/* Header / Navbar */}
      <header className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur-md ${
        templateId === 'classic' ? 'border-amber-200/60' : templateId === 'community' ? 'border-teal-100' : 'border-slate-100 shadow-sm'
      }`}>
        <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-3 sm:px-6">
          <div
            className="flex min-w-0 max-w-[65%] sm:max-w-[45%] md:max-w-none items-center gap-2.5 sm:gap-3 cursor-pointer select-none"
            onClick={() => handlePageSelect(publishedPages[0])}
          >
            {settings.school?.logo ? (
              <img
                src={settings.school.logo}
                alt={schoolName}
                className={`h-9 w-9 sm:h-11 sm:w-11 shrink-0 ${buttonRadius} object-contain shadow-xs border border-slate-100`}
              />
            ) : (
              <div
                className={`flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center ${buttonRadius} text-white shadow-md ${
                  templateId === 'classic' ? 'ring-2 ring-amber-400/50' : ''
                }`}
                style={{ backgroundColor: templateId === 'classic' ? '#78350f' : templateId === 'community' ? '#0f766e' : primaryColor }}
              >
                <School size={20} className="sm:hidden" />
                <School size={22} className="hidden sm:block" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <span className={`block truncate text-sm sm:text-base md:text-lg ${headingWeightClass} leading-tight tracking-tight ${
                templateId === 'classic' ? 'font-serif text-amber-950' : 'font-heading text-slate-900'
              }`}>
                {schoolName}
              </span>
              {motto ? (
                <span className="block truncate text-[10px] sm:text-xs font-medium text-slate-500 leading-tight">
                  {motto}
                </span>
              ) : null}
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {publishedPages.map((page) => (
              <button
                key={page.id || page._id || page.slug}
                type="button"
                onClick={() => handlePageSelect(page)}
                className={`${buttonRadius} px-3.5 py-2 text-sm font-semibold transition-all ${
                  activeTab === pageKey(page)
                    ? templateId === 'classic'
                      ? 'bg-amber-100/80 text-amber-900 font-bold'
                      : templateId === 'community'
                        ? 'bg-teal-50 text-teal-800 font-bold'
                        : 'bg-blue-50 text-blue-700 font-bold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {page.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAdmissionSuccess('');
                setAdmissionError('');
                setAdmissionModalOpen(true);
              }}
              style={{ backgroundColor: buttonColor }}
              className={`ml-2 ${buttonRadius} px-4 py-2 text-sm font-bold text-white shadow-sm transition-transform active:scale-95 hover:opacity-95`}
            >
              Apply for Admission
            </button>
          </nav>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {mobileMenuOpen ? (
          <div className="border-t border-slate-100 bg-white p-3 md:hidden space-y-1">
            {publishedPages.map((page) => (
              <button
                key={page.id || page._id || page.slug}
                type="button"
                onClick={() => {
                  handlePageSelect(page);
                  setMobileMenuOpen(false);
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {page.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setAdmissionSuccess('');
                setAdmissionError('');
                setAdmissionModalOpen(true);
                setMobileMenuOpen(false);
              }}
              style={{ backgroundColor: primaryColor }}
              className="mt-2 block w-full rounded-lg px-3 py-2.5 text-center text-sm font-bold text-white"
            >
              Apply for Admission
            </button>
          </div>
        ) : null}
      </header>

      {/* Main Content Rendering: Homepage vs Subpages */}
      {activeTab === '/' ? (
        <main className="space-y-0">
          {customSections.map((sec) => {
            if (sec.enabled === false) return null;

            // 1. HERO SECTION
            if (sec.type === 'hero' || sec.id === 'hero') {
              return (
                <div key={sec.id} {...sectionWrapperProps('hero', 'Hero Banner')}>
                  {renderSectionBadge('hero', 'Hero Banner')}
                  {templateId === 'classic' ? (
                    <section className="relative border-b border-amber-200/50 bg-gradient-to-b from-amber-900 via-amber-950 to-stone-900 py-16 text-white lg:py-24">
                      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-12">
                        <div className="space-y-6 md:col-span-7">
                          <div className="inline-flex items-center gap-2 rounded-md bg-amber-400/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
                            <Award size={14} /> Est. Academic Excellence
                          </div>
                          <h1 className="font-serif text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl text-amber-50">
                            {settings.headline || `Welcome to ${schoolName}`}
                          </h1>
                          <p className="max-w-2xl text-base font-normal text-amber-200/90 leading-relaxed sm:text-lg">
                            {settings.intro || 'Fostering intellectual curiosity, character building, and traditional values.'}
                          </p>
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => setAdmissionModalOpen(true)}
                              className="rounded-md bg-amber-500 px-7 py-3 text-sm font-bold text-slate-950 shadow-md transition-transform hover:bg-amber-400 active:scale-95"
                            >
                              {settings.primaryAction || 'Apply for Admission'}
                            </button>
                          </div>
                        </div>

                        <div className="md:col-span-5">
                          <div className="rounded-xl border border-amber-400/30 bg-amber-950/60 p-6 text-amber-100 shadow-2xl backdrop-blur-md">
                            <div className="flex items-center gap-3 border-b border-amber-400/20 pb-4">
                              <div className="flex h-10 w-10 items-center justify-center rounded-md bg-amber-500 text-slate-950 font-serif font-bold text-lg">
                                {schoolName[0] || 'S'}
                              </div>
                              <div>
                                <p className="font-serif text-base font-bold text-amber-50">{schoolName}</p>
                                <p className="text-xs text-amber-300">Official Portal</p>
                              </div>
                            </div>
                            <div className="mt-4 space-y-3 text-xs leading-relaxed text-amber-200/80">
                              <p>• Rigorous educational standards across arts, sciences, and humanities.</p>
                              <p>• Dedicated faculty committed to personal character development.</p>
                              <p>• State-of-the-art learning centers and library resources.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>
                  ) : templateId === 'community' ? (
                    <section className="relative overflow-hidden bg-gradient-to-br from-teal-800 via-teal-900 to-emerald-950 py-16 text-white lg:py-24">
                      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 md:grid-cols-2">
                        <div className="space-y-6">
                          <span className="inline-flex items-center gap-2 rounded-full bg-teal-400/20 px-4 py-1.5 text-xs font-bold text-teal-200 backdrop-blur-md">
                            <Heart size={14} className="text-teal-300" /> A Vibrant Learning Community
                          </span>
                          <h1 className="font-heading text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                            {settings.headline || `Welcome to ${schoolName}`}
                          </h1>
                          <p className="max-w-xl text-base text-teal-100/90 leading-relaxed sm:text-lg">
                            {settings.intro || 'Where parents, teachers, and students collaborate to build a vibrant learning environment.'}
                          </p>
                          <div className="flex flex-wrap gap-3">
                            <button
                              type="button"
                              onClick={() => setAdmissionModalOpen(true)}
                              className="rounded-xl bg-teal-400 px-6 py-3 text-sm font-bold text-teal-950 shadow-lg transition-transform hover:bg-teal-300 active:scale-95"
                            >
                              {settings.primaryAction || 'Join Our Community'}
                            </button>
                          </div>
                        </div>

                        <div>
                          {heroMedia?.publicUrl ? (
                            <img
                              src={heroMedia.publicUrl}
                              alt="School community"
                              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl ring-4 ring-white/10"
                            />
                          ) : (
                            <div className="grid grid-cols-2 gap-4">
                              <div className="rounded-2xl bg-white/10 p-6 text-center backdrop-blur-md">
                                <Users size={32} className="mx-auto text-teal-300" />
                                <p className="mt-3 text-2xl font-black text-white">1,500+</p>
                                <p className="text-xs text-teal-200">Active Students</p>
                              </div>
                              <div className="rounded-2xl bg-white/10 p-6 text-center backdrop-blur-md">
                                <Sparkles size={32} className="mx-auto text-teal-300" />
                                <p className="mt-3 text-2xl font-black text-white">99%</p>
                                <p className="text-xs text-teal-200">Parent Approval</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  ) : (
                    <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 py-16 text-white lg:py-24">
                      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-2">
                        <div className="space-y-5">
                          <span className="inline-block rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-semibold text-blue-300 backdrop-blur-md">
                            {settings.school?.name || 'Modern Education Platform'}
                          </span>
                          <h1 className="font-heading text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                            {settings.headline || `Welcome to ${schoolName}`}
                          </h1>
                          <p className="max-w-xl text-base text-slate-300 sm:text-lg leading-relaxed">
                            {settings.intro || 'Empowering every student to achieve academic excellence and personal growth.'}
                          </p>
                          <div className="flex flex-wrap gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => setAdmissionModalOpen(true)}
                              style={{ backgroundColor: primaryColor }}
                              className="flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:opacity-90 active:scale-95"
                            >
                              {settings.primaryAction || 'Apply Now'} <ChevronRight size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePageSelect({ slug: '/about', title: 'About Us' })}
                              className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                            >
                              Virtual Tour & About
                            </button>
                          </div>
                        </div>

                        <div className="relative">
                          {heroMedia?.publicUrl ? (
                            <img
                              src={heroMedia.publicUrl}
                              alt={heroMedia.altText || 'School banner'}
                              className="aspect-[4/3] w-full rounded-2xl object-cover shadow-2xl ring-1 ring-white/10"
                            />
                          ) : (
                            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-2xl bg-white/10 p-8 text-center backdrop-blur-md">
                              <GraduationCap size={64} className="text-blue-300 opacity-80" />
                              <p className="mt-4 text-sm font-semibold text-slate-200">{schoolName}</p>
                              <p className="mt-1 text-xs text-slate-400">Inspiring future leaders</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  )}
                </div>
              );
            }

            // 2. STATS / KEY METRICS STRIP
            if (sec.type === 'stats' || sec.id === 'stats') {
              return (
                <div key={sec.id} {...sectionWrapperProps('stats', 'Key Metrics Strip')}>
                  {renderSectionBadge('stats', 'Key Metrics Strip')}
                  <section className={`border-y py-8 ${templateId === 'classic' ? 'border-amber-200/60 bg-amber-100/50' : templateId === 'community' ? 'border-teal-100 bg-teal-50/50' : 'border-slate-200 bg-white'}`}>
                    <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 sm:px-6 md:grid-cols-4">
                      {statsList.map((st, sIdx) => (
                        <div key={st.id || sIdx} className="flex items-center gap-3">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl shrink-0 ${
                            templateId === 'classic'
                              ? 'bg-amber-900 text-amber-100'
                              : templateId === 'community'
                                ? 'bg-teal-700 text-teal-100'
                                : 'bg-blue-50 text-blue-700'
                          }`}>
                            <RenderDynamicIcon name={st.icon} className="h-6 w-6" />
                          </div>
                          <div>
                            <p className="text-xs font-bold uppercase text-slate-400">{st.label}</p>
                            <p className="text-sm font-extrabold text-slate-800">{st.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              );
            }

            // 3. PUBLIC NOTICE BOARD & ANNOUNCEMENTS SYNC
            if (sec.type === 'announcements' || sec.id === 'announcements') {
              return (
                <div key={sec.id} {...sectionWrapperProps('announcements', 'Notice Board')}>
                  {renderSectionBadge('announcements', 'Notice Board')}
                  <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-extrabold text-blue-700 mb-2 border border-blue-100">
                          <Megaphone size={13} className="text-blue-600" /> Official Notice Board
                        </div>
                        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">School Announcements & Notices</h2>
                        <p className="text-xs text-slate-500 mt-1">Live updates directly from administrative & academic council.</p>
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        Showing {publicAnnouncements.slice(0, 3).length} Latest Bulletins
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                      {publicAnnouncements.slice(0, 3).map((ann) => {
                        const isUrgent = ann.priority === 'urgent' || ann.priority === 'URGENT';
                        const isImportant = ann.priority === 'important' || ann.priority === 'IMPORTANT';
                        return (
                          <div
                            key={ann._id || ann.id}
                            onClick={() => setSelectedAnnouncement(ann)}
                            className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${
                                  isUrgent
                                    ? 'bg-red-50 text-red-700 border border-red-200'
                                    : isImportant
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-blue-50 text-blue-700 border border-blue-100'
                                }`}>
                                  {isUrgent ? <AlertTriangle size={12} /> : <Info size={12} />}
                                  {ann.priority || 'General'}
                                </span>
                                <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                                  <Clock size={12} /> {new Date(ann.publishedAt || Date.now()).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </span>
                              </div>

                              <h3 className="text-base font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                                {ann.title}
                              </h3>

                              <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                                {ann.message}
                              </p>
                            </div>

                            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                              <span className="font-extrabold text-blue-600 group-hover:underline">Read Full Notice →</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              );
            }

            // 4. ACADEMIC CALENDAR & EVENTS SYNC
            if (sec.type === 'calendar' || sec.id === 'calendar') {
              const termsList = currentSession.terms || [];
              return (
                <div key={sec.id} {...sectionWrapperProps('calendar', 'Academic Calendar')}>
                  {renderSectionBadge('calendar', 'Academic Calendar')}
                  <section className="border-t border-slate-200 bg-gradient-to-b from-slate-50 to-white py-14">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6">
                      <div className="text-center max-w-2xl mx-auto mb-10">
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800 mb-2 border border-emerald-200">
                          <CalendarDays size={13} className="text-emerald-600" /> Academic Term Schedule
                        </div>
                        <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                          {currentSession.name || 'Academic Calendar & Dates'}
                        </h2>
                        <p className="mt-2 text-xs sm:text-sm text-slate-600">
                          Official resumption, assessment schedules, and holiday periods for prospective and returning students.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                        {['First Term', 'Second Term', 'Third Term'].map((termTitle, idx) => {
                          const termData = termsList.find((t) => t.name?.toLowerCase().includes(termTitle.toLowerCase())) || termsList[idx] || {};
                          const isCurrent = currentTermName?.toLowerCase().includes(termTitle.toLowerCase()) || (idx === 0 && !currentTermName);
                          const startDateFormatted = formatCalendarDate(termData.startDate);
                          const endDateFormatted = formatCalendarDate(termData.endDate);

                          return (
                            <div
                              key={termTitle}
                              className={`relative rounded-3xl border p-6 transition-all shadow-sm ${
                                isCurrent
                                  ? 'border-blue-500 bg-white ring-2 ring-blue-500/20 shadow-lg'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              {isCurrent && (
                                <div className="absolute -top-3 left-6 rounded-full bg-blue-600 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-sm flex items-center gap-1">
                                  <Sparkles size={11} /> Current Active Term
                                </div>
                              )}

                              <div className="flex items-center justify-between pt-1">
                                <h3 className="text-lg font-extrabold text-slate-900">{termTitle}</h3>
                                <div className={`flex h-8 w-8 items-center justify-center rounded-xl font-bold text-xs ${
                                  isCurrent ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
                                }`}>
                                  0{idx + 1}
                                </div>
                              </div>

                              <div className="mt-4 rounded-xl bg-slate-50 p-3 border border-slate-100 space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-500">Resumption:</span>
                                  <span className="font-bold text-slate-800">{startDateFormatted || 'Announced Shortly'}</span>
                                </div>
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-semibold text-slate-500">Vacation:</span>
                                  <span className="font-bold text-slate-800">{endDateFormatted || 'Announced Shortly'}</span>
                                </div>
                              </div>

                              <div className="mt-5 space-y-2 text-xs">
                                <p className="font-bold text-slate-800 text-[11px] uppercase tracking-wider text-slate-400">Key Term Highlights</p>
                                <ul className="space-y-1.5 text-slate-600">
                                  <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                                    <span>Continuous Assessments & Quizzes</span>
                                  </li>
                                  <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                                    <span>Mid-Term Open Day & Parent Review</span>
                                  </li>
                                  <li className="flex items-center gap-2">
                                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                                    <span>Term Examination & Digital Reports</span>
                                  </li>
                                </ul>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </section>
                </div>
              );
            }

            // 5. PRINCIPAL'S WELCOME
            if (sec.type === 'principal' || sec.id === 'principal') {
              return (
                <div key={sec.id} {...sectionWrapperProps('principal', "Principal's Welcome")}>
                  {renderSectionBadge('principal', "Principal's Welcome")}
                  <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
                    <div className="grid grid-cols-1 items-center gap-8 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm lg:grid-cols-12 lg:p-12">
                      <div className="lg:col-span-4 flex flex-col items-center text-center">
                        {principalConfig.imageUrl ? (
                          <img src={principalConfig.imageUrl} alt={principalConfig.name} className="h-48 w-48 rounded-2xl object-cover shadow-md border-4 border-white" />
                        ) : (
                          <div className="flex h-44 w-44 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-700 to-indigo-600 text-white shadow-md">
                            <UserCheck size={56} />
                          </div>
                        )}
                        <h4 className="mt-4 text-base font-extrabold text-slate-900">{principalConfig.name}</h4>
                        <p className="text-xs font-semibold text-blue-600">{principalConfig.title}</p>
                      </div>
                      <div className="space-y-4 lg:col-span-8">
                        <div className="flex items-center gap-2 text-blue-600">
                          <Quote size={28} className="rotate-180 opacity-70" />
                          <span className="text-xs font-bold uppercase tracking-wider">Welcome from the Leadership</span>
                        </div>
                        <h3 className="text-xl font-heading font-extrabold text-slate-900 sm:text-2xl leading-snug">
                          "{principalConfig.quote}"
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{principalConfig.bio}</p>
                        <div className="pt-2">
                          <button
                            type="button"
                            onClick={() => handlePageSelect({ slug: '/about', title: 'About Us' })}
                            className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                          >
                            Read Full Mission & Vision Statement →
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              );
            }

            // 6. ACADEMIC PROGRAMS
            if (sec.type === 'academics' || sec.id === 'academics') {
              return (
                <div key={sec.id} {...sectionWrapperProps('academics', 'Academic Programs')}>
                  {renderSectionBadge('academics', 'Academic Programs')}
                  <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                    <div className="text-center max-w-2xl mx-auto mb-10">
                      <span className={`text-xs font-bold uppercase tracking-wider ${templateId === 'classic' ? 'text-amber-800' : templateId === 'community' ? 'text-teal-700' : 'text-blue-600'}`}>
                        Comprehensive Learning
                      </span>
                      <h2 className={`mt-2 text-2xl font-extrabold sm:text-3xl ${templateId === 'classic' ? 'font-serif text-amber-950' : 'font-heading text-slate-900'}`}>
                        {academicsConfig.title || 'Academic Curricula & Pathways'}
                      </h2>
                      <p className="mt-2 text-sm text-slate-600">
                        {academicsConfig.subtitle || 'Designed to ignite curiosity, develop analytical rigor, and nurture creative leadership.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {(academicsConfig.programs || []).map((prog, pIdx) => (
                        <div key={prog.id || pIdx} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-all">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-xl mb-4 ${
                            prog.color === 'emerald'
                              ? 'bg-emerald-50 text-emerald-600'
                              : prog.color === 'purple'
                                ? 'bg-purple-50 text-purple-600'
                                : 'bg-blue-50 text-blue-600'
                          }`}>
                            <RenderDynamicIcon name={prog.icon || 'Sparkles'} className="h-6 w-6" />
                          </div>
                          <h3 className="text-base font-bold text-slate-900">{prog.title}</h3>
                          <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                            {prog.description}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              );
            }

            // 7. ADMISSIONS CTA BANNER
            if (sec.type === 'admissions' || sec.id === 'admissions') {
              return (
                <div key={sec.id} {...sectionWrapperProps('admissions', 'Admissions CTA')}>
                  {renderSectionBadge('admissions', 'Admissions CTA')}
                  <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
                    <div className={`relative overflow-hidden rounded-3xl p-8 sm:p-12 text-white shadow-xl ${
                      templateId === 'classic'
                        ? 'bg-gradient-to-r from-amber-900 via-stone-900 to-amber-950'
                        : templateId === 'community'
                          ? 'bg-gradient-to-r from-teal-900 via-emerald-900 to-teal-950'
                          : 'bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900'
                    }`}>
                      <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                        <div className="space-y-3 lg:col-span-8">
                          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-white">
                            {admissionsConfig.badge || `Admissions Open for ${currentSession.name || '2026/2027'}`}
                          </span>
                          <h2 className="text-2xl font-extrabold sm:text-3xl">
                            {admissionsConfig.headline || 'Take the First Step Toward Your Child’s Future'}
                          </h2>
                          <p className="text-sm text-slate-200 max-w-xl">
                            {admissionsConfig.description || 'Spaces are limited. Apply online today or schedule a guided campus tour with our admissions council.'}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
                          <button
                            type="button"
                            onClick={() => setAdmissionModalOpen(true)}
                            className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-md transition-transform hover:bg-slate-100 active:scale-95"
                          >
                            {admissionsConfig.buttonText || 'Apply Online Now'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              );
            }

            // 8. CAMPUS GALLERY
            if (sec.type === 'gallery' || sec.id === 'gallery') {
              return (
                <div key={sec.id} {...sectionWrapperProps('gallery', 'Campus Life Gallery')}>
                  {renderSectionBadge('gallery', 'Campus Life Gallery')}
                  {media.length > 0 ? (
                    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                      <div className="mb-6 flex items-center justify-between">
                        <div>
                          <h2 className="text-2xl font-extrabold text-slate-900">{galleryConfig.title || 'Campus Facilities & Life'}</h2>
                          <p className="mt-1 text-sm text-slate-500">{galleryConfig.subtitle || 'Explore learning labs, sports arenas, and vibrant student activities.'}</p>
                        </div>
                        <div className="flex items-center gap-1 text-xs font-bold text-blue-600">
                          <Image size={16} /> {media.length} Photos
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                        {media.slice(0, 12).map((item) => (
                          <div
                            key={item._id}
                            onClick={() => setLightboxImage(item)}
                            className="group relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-slate-100 bg-slate-100 shadow-sm"
                          >
                            <img
                              src={item.publicUrl}
                              alt={item.altText || item.name}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-slate-900/40 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center text-white">
                              <span className="text-xs font-bold">View</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  ) : null}
                </div>
              );
            }

            // 9. NEWS & ARTICLES
            if (sec.type === 'news' || sec.id === 'news') {
              return (
                <div key={sec.id} {...sectionWrapperProps('news', 'News & Articles')}>
                  {renderSectionBadge('news', 'News & Articles')}
                  <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
                    <div className="mb-8 flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-extrabold text-slate-900">Latest News & Articles</h2>
                        <p className="mt-1 text-sm text-slate-500">Stay informed with updates from our school community.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {publishedPosts.map((post) => (
                        <article
                          key={post.id || post._id}
                          onClick={() => setSelectedPost(post)}
                          className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md"
                        >
                          <div>
                            {post.featuredImageUrl ? (
                              <img src={post.featuredImageUrl} alt={post.title} className="mb-4 aspect-video w-full rounded-xl object-cover" />
                            ) : null}
                            <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                              {post.category || 'News'}
                            </span>
                            <h3 className="mt-3 text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {post.title}
                            </h3>
                            {post.excerpt ? (
                              <p className="mt-2 line-clamp-3 text-xs text-slate-600">{post.excerpt}</p>
                            ) : null}
                          </div>
                          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                            <span className="flex items-center gap-1.5"><Calendar size={13} /> {new Date(post.createdAt || Date.now()).toLocaleDateString()}</span>
                            <span className="font-semibold text-blue-600 group-hover:underline">Read Article →</span>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                </div>
              );
            }

            // 10. TESTIMONIALS
            if (sec.type === 'testimonials' || sec.id === 'testimonials') {
              return (
                <div key={sec.id} {...sectionWrapperProps('testimonials', 'Parent Testimonials')}>
                  {renderSectionBadge('testimonials', 'Parent Testimonials')}
                  <section className="border-t border-slate-200 bg-slate-100/50 py-14">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6">
                      <div className="text-center max-w-2xl mx-auto mb-10">
                        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Community Voices</span>
                        <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">What Parents Say About Us</h2>
                      </div>
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {testimonials.map((t, idx) => (
                          <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                            <div>
                              <div className="flex items-center gap-1 text-amber-400 mb-3">
                                {[...Array(t.rating || 5)].map((_, i) => (
                                  <Star key={i} size={14} className="fill-amber-400" />
                                ))}
                              </div>
                              <p className="text-xs text-slate-700 italic leading-relaxed">"{t.comment}"</p>
                            </div>
                            <div className="mt-5 border-t border-slate-100 pt-3">
                              <p className="text-xs font-bold text-slate-900">{t.name}</p>
                              <p className="text-[11px] text-slate-400">{t.role}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              );
            }

            // 11. FAQ ACCORDION
            if (sec.type === 'faq' || sec.id === 'faq') {
              return (
                <div key={sec.id} {...sectionWrapperProps('faq', 'Frequently Asked Questions')}>
                  {renderSectionBadge('faq', 'Frequently Asked Questions')}
                  <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
                    <div className="text-center mb-8">
                      <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Got Questions?</span>
                      <h2 className="mt-2 text-2xl font-extrabold text-slate-900">Frequently Asked Questions</h2>
                    </div>

                    <div className="space-y-3">
                      {faqList.map((item, idx) => {
                        const isOpen = openFaqIndex === idx;
                        return (
                          <div key={idx} className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                            <button
                              type="button"
                              onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                              className="flex w-full items-center justify-between p-4 text-left font-bold text-xs sm:text-sm text-slate-900 hover:bg-slate-50 transition-colors"
                            >
                              <span>{item.q}</span>
                              <ChevronDown size={16} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : ''}`} />
                            </button>
                            {isOpen ? (
                              <div className="border-t border-slate-100 bg-slate-50/50 p-4 text-xs leading-relaxed text-slate-600">
                                {item.a}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </div>
              );
            }

            // 12. CONTACT SECTION
            if (sec.type === 'contact' || sec.id === 'contact') {
              return (
                <div key={sec.id} {...sectionWrapperProps('contact', 'Contact Form & Location')}>
                  {renderSectionBadge('contact', 'Contact Form & Location')}
                  <section className="border-t border-slate-200 bg-white py-14">
                    <div className="mx-auto max-w-7xl px-4 sm:px-6">
                      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-start">
                        <div className="space-y-6 lg:col-span-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Get in Touch</span>
                          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">We’d Love to Hear From You</h2>
                          <p className="text-sm text-slate-600">Our administrative and admissions officers are available to assist with inquiries.</p>

                          <div className="space-y-4 pt-2 text-sm text-slate-700">
                            {settings.school?.address ? (
                              <div className="flex items-start gap-3">
                                <MapPin className="text-blue-600 shrink-0 mt-0.5" size={18} />
                                <div><p className="font-bold text-xs uppercase text-slate-400">Campus Location</p><p className="text-xs font-semibold">{settings.school.address}</p></div>
                              </div>
                            ) : null}
                            {settings.school?.phone ? (
                              <div className="flex items-start gap-3">
                                <Phone className="text-blue-600 shrink-0 mt-0.5" size={18} />
                                <div><p className="font-bold text-xs uppercase text-slate-400">Phone</p><p className="text-xs font-semibold">{settings.school.phone}</p></div>
                              </div>
                            ) : null}
                            {settings.school?.email ? (
                              <div className="flex items-start gap-3">
                                <Mail className="text-blue-600 shrink-0 mt-0.5" size={18} />
                                <div><p className="font-bold text-xs uppercase text-slate-400">Email</p><p className="text-xs font-semibold">{settings.school.email}</p></div>
                              </div>
                            ) : null}
                          </div>
                        </div>

                        <div className="lg:col-span-7">
                          <form onSubmit={handleInquirySubmit} className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 space-y-4 shadow-sm">
                            <h3 className="text-base font-bold text-slate-900">Send an Inquiry Message</h3>
                            {inquirySuccess ? (
                              <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 border border-emerald-200">
                                <CheckCircle2 size={15} /> {inquirySuccess}
                              </div>
                            ) : null}
                            {inquiryError ? (
                              <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-800 border border-red-200">
                                {inquiryError}
                              </div>
                            ) : null}
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Your Full Name</label>
                              <input
                                type="text"
                                required
                                value={inquiryForm.name}
                                onChange={(e) => setInquiryForm((prev) => ({ ...prev, name: e.target.value }))}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                                placeholder="e.g. John Doe"
                              />
                            </div>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Email Address</label>
                                <input
                                  type="email"
                                  required
                                  value={inquiryForm.email}
                                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                                  placeholder="john@example.com"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Phone Number</label>
                                <input
                                  type="tel"
                                  value={inquiryForm.phone}
                                  onChange={(e) => setInquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                                  placeholder="+234..."
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Subject</label>
                              <input
                                type="text"
                                value={inquiryForm.subject}
                                onChange={(e) => setInquiryForm((prev) => ({ ...prev, subject: e.target.value }))}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                                placeholder="Admission Requirements, Tuition, General Question..."
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Message</label>
                              <textarea
                                required
                                rows={3}
                                value={inquiryForm.message}
                                onChange={(e) => setInquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                                placeholder="How can we help your family?"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={inquirySubmitting}
                              style={{ backgroundColor: primaryColor }}
                              className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              <Send size={14} /> {inquirySubmitting ? 'Sending...' : 'Send Inquiry'}
                            </button>
                          </form>
                        </div>
                      </div>
                    </div>
                  </section>
                </div>
              );
            }

            return null;
          })}
        </main>
      ) : (
        /* Subpage View */
        <main>
          <section className={`border-b py-10 ${templateId === 'classic' ? 'bg-amber-900 text-white' : templateId === 'community' ? 'bg-teal-800 text-white' : 'bg-slate-900 text-white'}`}>
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">{activePage?.title}</h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300">{activePage?.summary || `Welcome to ${activePage?.title} at ${schoolName}.`}</p>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-2xl font-extrabold text-slate-900">{activePage.title}</h2>
              {activePage.summary ? <p className="mt-3 text-lg font-medium text-slate-600">{activePage.summary}</p> : null}

              {activeTab === '/contact' ? (
                <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Campus Contact Information</h3>
                    <ul className="mt-4 space-y-4 text-sm text-slate-600">
                      {settings.school?.address ? (
                        <li className="flex items-start gap-3">
                          <MapPin size={18} className="mt-0.5 text-blue-600 shrink-0" />
                          <div><p className="font-bold text-slate-800">Address</p><p>{settings.school.address}</p></div>
                        </li>
                      ) : null}
                      {settings.school?.phone ? (
                        <li className="flex items-start gap-3">
                          <Phone size={18} className="mt-0.5 text-blue-600 shrink-0" />
                          <div><p className="font-bold text-slate-800">Phone</p><p>{settings.school.phone}</p></div>
                        </li>
                      ) : null}
                      {settings.school?.email ? (
                        <li className="flex items-start gap-3">
                          <Mail size={18} className="mt-0.5 text-blue-600 shrink-0" />
                          <div><p className="font-bold text-slate-800">Email</p><p>{settings.school.email}</p></div>
                        </li>
                      ) : null}
                    </ul>
                  </div>

                  <form onSubmit={handleInquirySubmit} className="space-y-4 rounded-xl border border-slate-100 bg-slate-50 p-6">
                    {inquirySuccess ? (
                      <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-semibold text-emerald-800 border border-emerald-200">
                        <CheckCircle2 size={16} /> {inquirySuccess}
                      </div>
                    ) : null}
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={inquiryForm.name}
                        onChange={(e) => setInquiryForm((prev) => ({ ...prev, name: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        placeholder="Your name"
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Email Address</label>
                        <input
                          type="email"
                          required
                          value={inquiryForm.email}
                          onChange={(e) => setInquiryForm((prev) => ({ ...prev, email: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                          placeholder="you@example.com"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Phone Number</label>
                        <input
                          type="tel"
                          value={inquiryForm.phone}
                          onChange={(e) => setInquiryForm((prev) => ({ ...prev, phone: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                          placeholder="+234..."
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Subject</label>
                      <input
                        type="text"
                        value={inquiryForm.subject}
                        onChange={(e) => setInquiryForm((prev) => ({ ...prev, subject: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        placeholder="Admissions, Tuition, General Inquiry..."
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Message</label>
                      <textarea
                        required
                        rows={4}
                        value={inquiryForm.message}
                        onChange={(e) => setInquiryForm((prev) => ({ ...prev, message: e.target.value }))}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        placeholder="Write your message here..."
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={inquirySubmitting}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Send size={16} /> {inquirySubmitting ? 'Sending...' : 'Send Message'}
                    </button>
                  </form>
                </div>
              ) : activePage?.contentHtml ? (
                <div
                  className="mt-6 prose prose-slate max-w-none text-slate-700 leading-relaxed pt-4 border-t border-slate-100"
                  dangerouslySetInnerHTML={{ __html: activePage.contentHtml }}
                />
              ) : (
                <div className="mt-6 space-y-4 text-slate-600 leading-relaxed">
                  <p>Welcome to our official {activePage.title} page. Here at {schoolName}, we are dedicated to academic distinction, holistic growth, and creating a supportive environment for our students.</p>
                  <p>For detailed inquiries about this department or session, please get in touch with our administration team via the Contact page.</p>
                </div>
              )}
            </div>
          </section>
        </main>
      )}

      {/* School Footer */}
      <footer style={{ backgroundColor: footerBg }} className="border-t border-slate-200/20 text-slate-400 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <School size={20} className="text-blue-400" />
              <span className="font-extrabold text-base">{schoolName}</span>
            </div>
            <p className="text-xs leading-relaxed">{motto}</p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Quick Navigation</h4>
            <ul className="space-y-2 text-xs">
              {publishedPages.map((p) => (
                <li key={p.slug}>
                  <button type="button" onClick={() => handlePageSelect(p)} className="hover:text-white transition-colors">
                    {p.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Admissions & Inquiries</h4>
            <p className="text-xs mb-3">Ready to enroll your child in our next academic term?</p>
            <button
              type="button"
              onClick={() => setAdmissionModalOpen(true)}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition-colors"
            >
              Start Online Application
            </button>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">Powered by School-OS</h4>
            <p className="text-xs leading-relaxed">Official school management platform & public portal.</p>
            <div className="mt-4 flex items-center gap-3 text-slate-400">
              {settings.facebook ? <a href={settings.facebook} target="_blank" rel="noreferrer" className="hover:text-white"><Facebook size={16} /></a> : null}
              {settings.instagram ? <a href={settings.instagram} target="_blank" rel="noreferrer" className="hover:text-white"><Instagram size={16} /></a> : null}
              {settings.x ? <a href={settings.x} target="_blank" rel="noreferrer" className="hover:text-white"><Twitter size={16} /></a> : null}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 mt-8 pt-6 border-t border-slate-800 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} {schoolName}. All rights reserved. Managed with School-OS.
        </div>
      </footer>

      {/* Announcement Detail Reader Modal */}
      {selectedAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSelectedAnnouncement(null)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={18} />
            </button>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wide ${
                selectedAnnouncement.priority === 'urgent' || selectedAnnouncement.priority === 'URGENT'
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : selectedAnnouncement.priority === 'important' || selectedAnnouncement.priority === 'IMPORTANT'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-blue-50 text-blue-700 border border-blue-100'
              }`}>
                {selectedAnnouncement.priority || 'General Notice'}
              </span>
              <span className="text-xs text-slate-400">
                {new Date(selectedAnnouncement.publishedAt || Date.now()).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </div>
            <h3 className="mt-3 text-xl font-extrabold text-slate-900">{selectedAnnouncement.title}</h3>
            <div className="mt-4 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-700 whitespace-pre-line">
              {selectedAnnouncement.message}
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedAnnouncement(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Close Notice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Article Reader Modal */}
      {selectedPost ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setSelectedPost(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={20} />
            </button>
            <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
              {selectedPost.category || 'News'}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">{selectedPost.title}</h2>
            <p className="mt-2 text-xs text-slate-400 flex items-center gap-2">
              <Calendar size={14} /> Published on {new Date(selectedPost.createdAt || Date.now()).toLocaleDateString()}
            </p>
            {selectedPost.featuredImageUrl ? (
              <img src={selectedPost.featuredImageUrl} alt={selectedPost.title} className="mt-4 aspect-video w-full rounded-xl object-cover" />
            ) : null}
            <div className="mt-6 border-t border-slate-100 pt-6 prose prose-slate max-w-none text-sm text-slate-700 leading-relaxed">
              {selectedPost.contentHtml ? (
                <div dangerouslySetInnerHTML={{ __html: selectedPost.contentHtml }} />
              ) : (
                <p>{selectedPost.excerpt || 'Full article content available.'}</p>
              )}
            </div>
            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                Close Article
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Photo Lightbox Modal */}
      {lightboxImage ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md animate-in fade-in duration-200">
          <div className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-black">
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X size={20} />
            </button>
            <img src={lightboxImage.publicUrl} alt={lightboxImage.name} className="max-h-[85vh] w-full object-contain" />
            <div className="p-3 text-center text-xs font-semibold text-slate-300">{lightboxImage.name}</div>
          </div>
        </div>
      ) : null}

      {/* Admission Application Form Modal */}
      {admissionModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setAdmissionModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={20} />
            </button>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <GraduationCap size={26} />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold text-slate-900">Apply for Admission</h2>
            <p className="mt-1 text-sm text-slate-500">Submit an online preliminary admission application for {schoolName}.</p>

            {admissionSuccess ? (
              <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-center border border-emerald-200">
                <CheckCircle2 className="mx-auto text-emerald-600 mb-2" size={28} />
                <p className="font-bold text-emerald-900 text-sm">{admissionSuccess}</p>
                <button
                  type="button"
                  onClick={() => setAdmissionModalOpen(false)}
                  className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdmissionSubmit} className="mt-6 space-y-4">
                {admissionError ? (
                  <div className="rounded-lg bg-red-50 p-3 text-xs font-semibold text-red-800 border border-red-200">
                    {admissionError}
                  </div>
                ) : null}
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Student Full Name</label>
                  <input
                    type="text"
                    required
                    value={admissionForm.studentName}
                    onChange={(e) => setAdmissionForm((prev) => ({ ...prev, studentName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Child's full name"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Class / Grade Applying For</label>
                    <input
                      type="text"
                      required
                      value={admissionForm.classApplied}
                      onChange={(e) => setAdmissionForm((prev) => ({ ...prev, classApplied: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="e.g. Primary 1, JSS 1"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Previous School (Optional)</label>
                    <input
                      type="text"
                      value={admissionForm.previousSchool}
                      onChange={(e) => setAdmissionForm((prev) => ({ ...prev, previousSchool: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="Name of last school"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Parent / Guardian Name</label>
                  <input
                    type="text"
                    required
                    value={admissionForm.parentName}
                    onChange={(e) => setAdmissionForm((prev) => ({ ...prev, parentName: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Parent's full name"
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Parent Phone Number</label>
                    <input
                      type="tel"
                      required
                      value={admissionForm.parentPhone}
                      onChange={(e) => setAdmissionForm((prev) => ({ ...prev, parentPhone: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="+234..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Parent Email</label>
                    <input
                      type="email"
                      required
                      value={admissionForm.parentEmail}
                      onChange={(e) => setAdmissionForm((prev) => ({ ...prev, parentEmail: e.target.value }))}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                      placeholder="parent@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Special Notes / Medical / Needs</label>
                  <textarea
                    rows={2}
                    value={admissionForm.notes}
                    onChange={(e) => setAdmissionForm((prev) => ({ ...prev, notes: e.target.value }))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                    placeholder="Any specific requests or requirements..."
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setAdmissionModalOpen(false)}
                    className="rounded-lg bg-slate-100 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={admissionSubmitting}
                    style={{ backgroundColor: primaryColor }}
                    className="flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-bold text-white shadow-md transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <Send size={14} /> {admissionSubmitting ? 'Submitting Application...' : 'Submit Application'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
