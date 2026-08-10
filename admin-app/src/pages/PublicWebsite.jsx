import { useMemo, useState } from 'react';
import {
  Calendar,
  ChevronRight,
  Facebook,
  GraduationCap,
  Instagram,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  Phone,
  School,
  Twitter,
  X,
} from 'lucide-react';

export default function PublicWebsite({ data = {}, embedded = false }) {
  const { settings = {}, pages = [], posts = [], media = [] } = data;
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const publishedPosts = useMemo(
    () => (posts.length ? posts : [
      {
        id: 'p1',
        title: 'Welcome to the New Academic Session',
        category: 'News',
        excerpt: 'We are thrilled to welcome all students, parents, and faculty back for a successful term.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'p2',
        title: 'Admissions Open for 2026/2027 Academic Session',
        category: 'Admissions',
        excerpt: 'Application forms for new admissions are now available online and at the administrative office.',
        createdAt: new Date().toISOString(),
      },
    ]),
    [posts]
  );

  return (
    <div className={`min-h-screen bg-slate-50 font-sans text-slate-800 ${embedded ? '' : 'w-full'}`}>
      {/* Announcement Bar */}
      {settings.announcement ? (
        <div className="bg-gradient-to-r from-blue-700 to-indigo-800 px-4 py-2 text-center text-xs font-semibold text-white">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2">
            <Megaphone size={14} className="animate-bounce shrink-0" />
            <span>{settings.announcement}</span>
          </div>
        </div>
      ) : null}

      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
              style={{ backgroundColor: primaryColor }}
            >
              <School size={22} />
            </div>
            <div>
              <span className="block font-heading text-lg font-extrabold text-slate-900">{schoolName}</span>
              {motto ? <span className="block text-xs font-medium text-slate-500">{motto}</span> : null}
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {publishedPages.map((page) => (
              <button
                key={page.id || page.slug}
                type="button"
                onClick={() => setActiveTab(page.id || page.slug)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                  activeTab === (page.id || page.slug)
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {page.title}
              </button>
            ))}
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
          <div className="border-t border-slate-100 bg-white p-3 md:hidden">
            {publishedPages.map((page) => (
              <button
                key={page.id || page.slug}
                type="button"
                onClick={() => {
                  setActiveTab(page.id || page.slug);
                  setMobileMenuOpen(false);
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {page.title}
              </button>
            ))}
          </div>
        ) : null}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-16 sm:px-6 md:grid-cols-2 lg:py-24">
          <div className="space-y-5">
            <span className="inline-block rounded-full bg-blue-500/20 px-3.5 py-1 text-xs font-semibold text-blue-300 backdrop-blur-md">
              {settings.school?.name || 'Excellence in Education'}
            </span>
            <h1 className="font-heading text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
              {settings.headline || `Welcome to ${schoolName}`}
            </h1>
            <p className="max-w-xl text-base font-normal text-slate-300 sm:text-lg">
              {settings.intro || 'Empowering every student to achieve academic excellence and personal growth.'}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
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
                className="w-full rounded-2xl object-cover shadow-2xl ring-1 ring-white/10 aspect-[4/3]"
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

      {/* News & Announcements Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-2xl font-extrabold text-slate-900">Latest News & Articles</h2>
            <p className="mt-1 text-sm text-slate-500">Stay informed with updates from our school community.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {publishedPosts.map((post) => (
            <article
              key={post.id || post._id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md"
            >
              <div>
                <span className="inline-block rounded-md bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                  {post.category || 'News'}
                </span>
                <h3 className="mt-3 font-heading text-lg font-bold text-slate-900">{post.title}</h3>
                {post.excerpt ? (
                  <p className="mt-2 line-clamp-3 text-sm text-slate-600">{post.excerpt}</p>
                ) : null}
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <Calendar size={14} />
                <span>{new Date(post.createdAt || Date.now()).toLocaleDateString()}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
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
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-blue-600 hover:text-white"
                  >
                    <Facebook size={16} />
                  </a>
                ) : null}
                {settings.instagram ? (
                  <a
                    href={settings.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-pink-600 hover:text-white"
                  >
                    <Instagram size={16} />
                  </a>
                ) : null}
                {settings.x ? (
                  <a
                    href={settings.x}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                  >
                    <Twitter size={16} />
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-12 border-t border-slate-800 pt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} {schoolName}. All rights reserved. Powered by School OS.
          </div>
        </div>
      </footer>
    </div>
  );
}
