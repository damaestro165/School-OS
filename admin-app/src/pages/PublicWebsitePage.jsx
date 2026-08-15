import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { websiteService } from '../services';
import PublicWebsite from './PublicWebsite';

const normalizeSlug = (value = '') => {
  const cleaned = String(value || '').replace(/^\/+|\/+$/g, '');
  return cleaned ? `/${cleaned}` : '/';
};

export default function PublicWebsitePage() {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const schoolHint = params.schoolHint || '';
  const routeSlug = useMemo(() => normalizeSlug(params['*'] || ''), [params]);

  useEffect(() => {
    let cancelled = false;

    const loadWebsite = async () => {
      setStatus('loading');
      setError('');
      try {
        const response = await websiteService.getPublic(schoolHint);
        if (cancelled) return;
        setData(response.data);
        setStatus('ready');
      } catch (err) {
        if (cancelled) return;
        setError(err.response?.data?.error || 'This school website is not available.');
        setStatus('error');
      }
    };

    loadWebsite();

    return () => {
      cancelled = true;
    };
  }, [schoolHint]);

  useEffect(() => {
    if (!data?.settings) return;

    const title = data.settings.metaTitle || data.settings.school?.name || 'School Website';
    const description = data.settings.metaDescription || data.settings.intro || '';
    const logoUrl = data.settings.school?.logo || '';
    document.title = title;

    const setMetaTag = (attr, key, content) => {
      let elem = document.querySelector(`meta[${attr}="${key}"]`);
      if (!elem) {
        elem = document.createElement('meta');
        elem.setAttribute(attr, key);
        document.head.appendChild(elem);
      }
      elem.setAttribute('content', content || '');
    };

    setMetaTag('name', 'description', description);
    setMetaTag('property', 'og:title', title);
    setMetaTag('property', 'og:description', description);
    if (logoUrl) {
      setMetaTag('property', 'og:image', logoUrl);
      let favicon = document.querySelector('link[rel="icon"]');
      if (favicon) {
        favicon.setAttribute('href', logoUrl);
      }
    }
  }, [data]);

  const handleNavigate = (slug) => {
    const nextSlug = normalizeSlug(slug);
    const isSiteRoute = location.pathname.startsWith('/site');
    const basePath = schoolHint ? `/site/${schoolHint}` : '/site';
    navigate(isSiteRoute ? `${basePath}${nextSlug === '/' ? '' : nextSlug}` : nextSlug);
  };

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-slate-600">
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          Loading school website
        </div>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm">
          <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-xl font-extrabold text-slate-900">Website unavailable</h1>
          <p className="mt-2 text-sm text-slate-600">{error}</p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
          >
            Go to School OS
          </Link>
        </div>
      </div>
    );
  }

  return <PublicWebsite data={data || {}} initialSlug={routeSlug} onNavigate={handleNavigate} schoolHint={schoolHint} />;
}
