import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Facebook,
  GraduationCap,
  Heart,
  Instagram,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  School,
  Send,
  Sparkles,
  Twitter,
  Users,
  X,
} from 'lucide-react';
import { websiteService } from '../services';

const normalizeSlug = (value = '') => {
  const cleaned = String(value || '').replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '/';
};

const pageKey = (page) => normalizeSlug(page.slug || page.id || page._id || '');

export default function PublicWebsite({ data = {}, embedded = false, initialSlug = '/', onNavigate, schoolHint = '' }) {
  const { settings = {}, pages = [], posts = [], media = [] } = data;
  const [activeTab, setActiveTab] = useState(normalizeSlug(initialSlug));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);

  // Contact / Inquiry state
  const [inquiryForm, setInquiryForm] = useState({ name: '', email: '', phone: '', subject: '', message: '' });
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState('');
  const [inquiryError, setInquiryError] = useState('');

  const templateId = settings.templateId || 'modern';
  const schoolName = settings.school?.name || settings.headline || 'Our School';
  const primaryColor = settings.school?.primaryColor || '#1e40af';
  const motto = settings.school?.motto || 'Empowering Minds, Shaping Futures';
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

  return (
    <div className={`min-h-screen font-sans text-slate-800 ${embedded ? '' : 'w-full'} ${templateId === 'classic' ? 'bg-amber-50/30' : templateId === 'community' ? 'bg-emerald-50/20' : 'bg-slate-50'}`}>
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
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => handlePageSelect(publishedPages[0])}>
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md ${templateId === 'classic' ? 'rounded-md ring-2 ring-amber-400/50' : ''}`}
              style={{ backgroundColor: templateId === 'classic' ? '#78350f' : templateId === 'community' ? '#0f766e' : primaryColor }}
            >
              <School size={22} />
            </div>
            <div>
              <span className={`block text-lg font-extrabold ${templateId === 'classic' ? 'font-serif text-amber-950' : 'font-heading text-slate-900'}`}>
                {schoolName}
              </span>
              {motto ? <span className="block text-xs font-medium text-slate-500">{motto}</span> : null}
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {publishedPages.map((page) => (
              <button
                key={page.id || page._id || page.slug}
                type="button"
                onClick={() => handlePageSelect(page)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition-all ${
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
              onClick={() => setAdmissionModalOpen(true)}
              className={`ml-2 rounded-lg px-4 py-2 text-sm font-bold text-white shadow-sm transition-transform active:scale-95 ${
                templateId === 'classic' ? 'bg-amber-800 hover:bg-amber-900' : templateId === 'community' ? 'bg-teal-700 hover:bg-teal-800' : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              Admissions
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
                setAdmissionModalOpen(true);
                setMobileMenuOpen(false);
              }}
              className="mt-2 block w-full rounded-lg bg-blue-600 px-3 py-2.5 text-center text-sm font-bold text-white"
            >
              Apply for Admission
            </button>
          </div>
        ) : null}
      </header>

      {/* Dynamic Hero Section based on Template (shown primarily on Homepage) */}
      {activeTab === '/' ? (
        <>
          {templateId === 'classic' ? (
            /* Classic Traditional Layout */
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
            /* Community Hub Layout */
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
            /* Modern Campus Layout (Default) */
            <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 py-16 text-white lg:py-24">
              <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:px-6 md:grid-cols-2">
                <div className="space-y-5">
                  <span className="inline-block rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-semibold text-blue-300 backdrop-blur-md">
                    {settings.school?.name || 'Modern Education Platform'}
                  </span>
                  <h1 className="font-heading text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">
                    {settings.headline || `Welcome to ${schoolName}`}
                  </h1>
                  <p className="max-w-xl text-base text-slate-300 sm:text-lg">
                    {settings.intro || 'Empowering every student to achieve academic excellence and personal growth.'}
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setAdmissionModalOpen(true)}
                      className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-lg transition-transform hover:bg-blue-700 active:scale-95"
                    >
                      {settings.primaryAction || 'Apply Now'} <ChevronRight size={16} />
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

          {/* Feature Cards / Stats Strip */}
          <section className={`border-y py-6 ${templateId === 'classic' ? 'border-amber-200/60 bg-amber-100/50' : templateId === 'community' ? 'border-teal-100 bg-teal-50/50' : 'border-slate-200 bg-white'}`}>
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 sm:px-6 md:grid-cols-4">
              <div className="flex items-center gap-3">
                <GraduationCap className={templateId === 'classic' ? 'text-amber-800' : templateId === 'community' ? 'text-teal-700' : 'text-blue-600'} size={24} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Academic Level</p>
                  <p className="text-sm font-extrabold text-slate-800">Primary & Secondary</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <BookOpen className={templateId === 'classic' ? 'text-amber-800' : templateId === 'community' ? 'text-teal-700' : 'text-blue-600'} size={24} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Curriculum</p>
                  <p className="text-sm font-extrabold text-slate-800">STEM & Arts</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Users className={templateId === 'classic' ? 'text-amber-800' : templateId === 'community' ? 'text-teal-700' : 'text-blue-600'} size={24} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Community</p>
                  <p className="text-sm font-extrabold text-slate-800">Co-Educational</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Award className={templateId === 'classic' ? 'text-amber-800' : templateId === 'community' ? 'text-teal-700' : 'text-blue-600'} size={24} />
                <div>
                  <p className="text-xs font-bold uppercase text-slate-400">Accreditation</p>
                  <p className="text-sm font-extrabold text-slate-800">Fully Approved</p>
                </div>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Subpage Header Banner */
        <section className={`border-b py-10 ${templateId === 'classic' ? 'bg-amber-900 text-white' : templateId === 'community' ? 'bg-teal-800 text-white' : 'bg-slate-900 text-white'}`}>
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h1 className="font-heading text-3xl font-extrabold sm:text-4xl">{activePage?.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{activePage?.summary || `Welcome to ${activePage?.title} at ${schoolName}.`}</p>
          </div>
        </section>
      )}

      {/* Main Content Area */}
      {activeTab !== '/' && activePage ? (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-extrabold text-slate-900">{activePage.title}</h2>
            {activePage.summary ? <p className="mt-3 text-lg font-medium text-slate-600">{activePage.summary}</p> : null}
            
            {/* If contact page, show interactive contact form */}
            {activeTab === '/contact' ? (
              <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Get in Touch</h3>
                  <p className="mt-1 text-sm text-slate-500">Send a direct inquiry to our administrative team.</p>
                  <ul className="mt-6 space-y-4 text-sm text-slate-600">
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
                  {inquiryError ? (
                    <div className="rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-800 border border-red-200">
                      {inquiryError}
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
            ) : (
              <div className="mt-6 space-y-4 text-slate-600 leading-relaxed">
                <p>Welcome to our official {activePage.title} page. Here at {schoolName}, we are dedicated to academic distinction, holistic growth, and creating a supportive environment for our students.</p>
                <p>For detailed inquiries about this department or session, please get in touch with our administration team via the Contact page.</p>
              </div>
            )}
          </div>
        </section>
      ) : null}

      {/* News & Articles Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className={`text-2xl font-extrabold ${templateId === 'classic' ? 'font-serif text-amber-950' : 'font-heading text-slate-900'}`}>
              Latest News & Articles
            </h2>
            <p className="mt-1 text-sm text-slate-500">Stay informed with updates from our school community.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {publishedPosts.map((post) => (
            <article
              key={post.id || post._id}
              onClick={() => setSelectedPost(post)}
              className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-5 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md ${
                templateId === 'classic' ? 'border-amber-200 bg-white' : templateId === 'community' ? 'border-teal-100 bg-white' : 'border-slate-200 bg-white'
              }`}
            >
              <div>
                {post.featuredImageUrl ? (
                  <img src={post.featuredImageUrl} alt={post.title} className="mb-4 aspect-video w-full rounded-xl object-cover" />
                ) : null}
                <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-bold ${
                  templateId === 'classic' ? 'bg-amber-100 text-amber-900' : templateId === 'community' ? 'bg-teal-50 text-teal-800' : 'bg-blue-50 text-blue-700'
                }`}>
                  {post.category || 'News'}
                </span>
                <h3 className={`mt-3 text-lg font-bold group-hover:text-blue-600 transition-colors ${templateId === 'classic' ? 'font-serif text-amber-950' : 'font-heading text-slate-900'}`}>
                  {post.title}
                </h3>
                {post.excerpt ? (
                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">{post.excerpt}</p>
                ) : null}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span className="flex items-center gap-1.5"><Calendar size={14} /> {new Date(post.createdAt || Date.now()).toLocaleDateString()}</span>
                <span className="font-semibold text-blue-600 group-hover:underline">Read Article →</span>
              </div>
            </article>
          ))}
        </div>
      </section>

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

      {/* Admission Information Modal */}
      {admissionModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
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
            <p className="mt-1 text-sm text-slate-500">Join our vibrant academic community at {schoolName}.</p>

            <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
              <p className="font-bold text-slate-900">Application Steps:</p>
              <p>1. Complete and submit an inquiry via our contact form or administrative office.</p>
              <p>2. Schedule an entrance assessment & family interview.</p>
              <p>3. Submit required transcripts and student records.</p>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setAdmissionModalOpen(false);
                  handlePageSelect({ title: 'Contact', slug: '/contact' });
                }}
                className="w-full rounded-lg bg-blue-600 py-2.5 text-center text-sm font-bold text-white hover:bg-blue-700"
              >
                Submit Inquiry / Contact Form
              </button>
              <button
                type="button"
                onClick={() => setAdmissionModalOpen(false)}
                className="w-full rounded-lg border border-slate-200 py-2 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Footer */}
      <footer className={`border-t text-slate-300 ${templateId === 'classic' ? 'border-amber-900 bg-amber-950' : templateId === 'community' ? 'border-teal-900 bg-teal-950' : 'border-slate-800 bg-slate-900'}`}>
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl text-white ${templateId === 'classic' ? 'bg-amber-600' : templateId === 'community' ? 'bg-teal-600' : 'bg-blue-600'}`}>
                  <School size={20} />
                </div>
                <span className="font-heading text-lg font-extrabold text-white">{schoolName}</span>
              </div>
              <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
                {settings.intro || 'Official school website.'}
              </p>
            </div>

            <div>
              <h4 className="font-heading text-sm font-bold text-white">Contact Info</h4>
              <ul className="mt-3 space-y-2 text-xs text-slate-400">
                {settings.school?.address ? (
                  <li className="flex items-center gap-2">
                    <MapPin size={14} /> {settings.school.address}
                  </li>
                ) : null}
                {settings.school?.phone ? (
                  <li className="flex items-center gap-2">
                    <Phone size={14} /> {settings.school.phone}
                  </li>
                ) : null}
                {settings.school?.email ? (
                  <li className="flex items-center gap-2">
                    <Mail size={14} /> {settings.school.email}
                  </li>
                ) : null}
              </ul>
            </div>

            <div>
              <h4 className="font-heading text-sm font-bold text-white">Connect With Us</h4>
              <div className="mt-3 flex gap-2">
                {settings.facebook ? (
                  <a
                    href={settings.facebook}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-blue-600 hover:text-white"
                  >
                    <Facebook size={16} />
                  </a>
                ) : null}
                {settings.instagram ? (
                  <a
                    href={settings.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-pink-600 hover:text-white"
                  >
                    <Instagram size={16} />
                  </a>
                ) : null}
                {settings.x ? (
                  <a
                    href={settings.x}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    <Twitter size={16} />
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} {schoolName}. All rights reserved. Powered by School OS.
          </div>
        </div>
      </footer>
    </div>
  );
}

