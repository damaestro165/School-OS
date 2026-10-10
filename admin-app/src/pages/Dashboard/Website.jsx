import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Award,
  Bell,
  Bold,
  BookOpen,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Globe,
  GraduationCap,
  Heading2,
  HelpCircle,
  Image,
  Inbox,
  Info,
  Italic,
  Layout,
  LayoutGrid,
  LayoutTemplate,
  Link,
  List,
  Mail,
  Maximize2,
  Megaphone,
  Minimize2,
  Monitor,
  Move,
  Newspaper,
  Palette,
  Pencil,
  Phone,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Share2,
  Sliders,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Trash2,
  Type,
  Undo2,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import Input, { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { websiteService } from '../../services';
import useAuthStore from '../../store/authStore';
import PublicWebsite from '../PublicWebsite';
import { useNavigate } from 'react-router-dom';

const navTabs = [
  { id: 'elements', label: 'Elements', icon: Plus, desc: 'Add blocks, layouts, media & forms' },
  { id: 'sections', label: 'Layers', icon: LayoutGrid, desc: 'Reorder & manage section tree' },
  { id: 'pages', label: 'Pages', icon: FileText, desc: 'Manage website subpages & slugs' },
  { id: 'theme', label: 'Theme & Brand', icon: Palette, desc: 'Colors, typography & logos' },
  { id: 'blog', label: 'Articles', icon: Newspaper, desc: 'School news & newsletters' },
  { id: 'media', label: 'Media', icon: Image, desc: 'Photos & banners library' },
  { id: 'inquiries', label: 'Inquiries', icon: Inbox, desc: 'Parent leads & admissions' },
  { id: 'seo', label: 'SEO', icon: Search, desc: 'Google preview & social cards' },
];

const builderElementCatalog = [
  {
    category: 'BASIC',
    items: [
      { id: 'hero', label: 'Hero Banner', icon: LayoutTemplate, sectionId: 'hero', desc: 'Main headline, subtext and CTA button' },
      { id: 'stats', label: 'Key Metrics', icon: Award, sectionId: 'stats', desc: 'KPI cards (e.g. 99.4% pass rate, student count)' },
      { id: 'principal', label: 'Principal Note', icon: UserCheck, sectionId: 'principal', desc: 'Welcome message, portrait and leadership bio' },
    ],
  },
  {
    category: 'LAYOUT & ACADEMICS',
    items: [
      { id: 'academics', label: 'Curricula Grid', icon: BookOpen, sectionId: 'academics', desc: 'Programs (Early Years, Primary, Secondary)' },
      { id: 'calendar', label: 'Term Calendar', icon: CalendarDays, sectionId: 'calendar', desc: 'Official term resumption & exam dates' },
      { id: 'admissions', label: 'Admissions Banner', icon: Sparkles, sectionId: 'admissions', desc: 'Enrollment callout with apply button' },
    ],
  },
  {
    category: 'MEDIA & SOCIAL',
    items: [
      { id: 'gallery', label: 'Campus Gallery', icon: Image, sectionId: 'gallery', desc: 'Photo grid of campus facilities and student life' },
      { id: 'news', label: 'Articles Feed', icon: Newspaper, sectionId: 'news', desc: 'Recent school bulletins and newsletter posts' },
      { id: 'announcements', label: 'Notice Board', icon: Megaphone, sectionId: 'announcements', desc: 'Urgent notices and administrative updates' },
    ],
  },
  {
    category: 'CONVERSIONS & TRUST',
    items: [
      { id: 'testimonials', label: 'Parent Reviews', icon: Star, sectionId: 'testimonials', desc: 'Testimonials and ratings from parents' },
      { id: 'faq', label: 'FAQ Accordion', icon: HelpCircle, sectionId: 'faq', desc: 'Answers to frequent parent questions' },
      { id: 'contact', label: 'Contact & Map', icon: Phone, sectionId: 'contact', desc: 'Contact inquiry form, address and social links' },
    ],
  },
];

const websiteTemplates = [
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

const colorPalettes = [
  { name: 'Oxford Navy', primary: '#1e40af', secondary: '#3b82f6', bg: '#eff6ff' },
  { name: 'Emerald Academy', primary: '#047857', secondary: '#10b981', bg: '#ecfdf5' },
  { name: 'Royal Crimson', primary: '#881337', secondary: '#e11d48', bg: '#fff1f2' },
  { name: 'Midnight Indigo', primary: '#312e81', secondary: '#6366f1', bg: '#eef2ff' },
  { name: 'Regal Amber', primary: '#b45309', secondary: '#f59e0b', bg: '#fffbeb' },
  { name: 'Modern Slate', primary: '#334155', secondary: '#64748b', bg: '#f8fafc' },
];

const defaultStats = [
  { id: '1', label: 'Academic Level', value: 'Primary & Secondary', icon: 'GraduationCap' },
  { id: '2', label: 'Curriculum', value: 'STEM & Arts', icon: 'BookOpen' },
  { id: '3', label: 'Pass Rate', value: '99.4% Distinction', icon: 'Award' },
  { id: '4', label: 'Accreditation', value: 'Government Approved', icon: 'CheckCircle2' },
];

const defaultAcademics = {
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

const defaultAdmissions = {
  badge: 'Admissions Open',
  headline: 'Take the First Step Toward Your Child’s Future',
  description: 'Spaces are limited. Apply online today or schedule a guided campus tour with our admissions council.',
  buttonText: 'Apply Online Now',
};

const defaultGallery = {
  title: 'Campus Facilities & Life',
  subtitle: 'Explore learning labs, sports arenas, and vibrant student activities.',
  layout: 'grid',
};

const defaultThemeConfig = {
  fontFamily: 'sans', // 'sans' | 'serif' | 'rounded'
  accentColor: '#3b82f6',
  headerBg: 'light', // 'light' | 'dark' | 'glass'
  footerBg: '#0f172a',
  buttonColor: '#1e40af',
  buttonRadius: 'rounded-xl', // 'rounded-none' | 'rounded-md' | 'rounded-xl' | 'rounded-full'
  baseFontSize: 'base', // 'sm' | 'base' | 'lg'
  headingWeight: 'extrabold', // 'bold' | 'extrabold' | 'black'
};

const defaultSections = [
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

const defaultSettings = {
  templateId: 'modern',
  isPublished: true,
  primaryColor: '#1e40af',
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
  principal: {
    name: 'Dr. Sarah Jenkins',
    title: 'Principal & Head of School',
    quote: 'Education is not just preparation for life; education is life itself. We nurture every child to discover their innate potential and lead with integrity.',
    bio: 'With over 20 years in international education, our leadership team ensures rigorous academic standards paired with empathetic pastoral care.',
    imageUrl: '',
  },
  faqs: [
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
  ],
  testimonials: [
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
  ],
  stats: defaultStats,
  academics: defaultAcademics,
  admissions: defaultAdmissions,
  gallery: defaultGallery,
  themeConfig: defaultThemeConfig,
};

const defaultPages = [
  { _id: 'home', title: 'Home', slug: '/', status: 'published', updatedAt: new Date().toISOString() },
  { _id: 'about', title: 'About Us', slug: '/about', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'academics', title: 'Academics', slug: '/academics', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'admissions', title: 'Admissions', slug: '/admissions', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'contact', title: 'Contact', slug: '/contact', status: 'published', updatedAt: new Date().toISOString() },
];

const initialPosts = [
  { _id: 'p1', title: 'Welcome to the new term', category: 'News', status: 'published', createdAt: new Date().toISOString() },
  { _id: 'p2', title: 'Admission forms are available', category: 'Admissions', status: 'published', createdAt: new Date().toISOString() },
];

const emptyEditorDoc = { type: 'doc', content: [{ type: 'paragraph' }] };

function statusVariant(status) {
  if (status === 'published' || status === 'enrolled') return 'success';
  if (status === 'contacted') return 'info';
  if (status === 'archived') return 'secondary';
  return 'warning';
}

function statusLabel(status) {
  if (status === 'published') return 'Published';
  if (status === 'enrolled') return 'Enrolled';
  if (status === 'contacted') return 'Contacted';
  if (status === 'archived') return 'Archived';
  return 'New / Draft';
}

function RichTextEditor({ editor, onOpenMediaPicker }) {
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt('Enter link URL');
    if (!url) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addImage = () => {
    if (onOpenMediaPicker) {
      onOpenMediaPicker();
      return;
    }
    const url = window.prompt('Enter image URL');
    if (!url) return;
    editor.chain().focus().setImage({ src: url }).run();
  };

  const tools = [
    { label: 'Bold', icon: Bold, active: editor.isActive('bold'), action: () => editor.chain().focus().toggleBold().run() },
    { label: 'Italic', icon: Italic, active: editor.isActive('italic'), action: () => editor.chain().focus().toggleItalic().run() },
    { label: 'Heading', icon: Heading2, active: editor.isActive('heading', { level: 2 }), action: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: 'List', icon: List, active: editor.isActive('bulletList'), action: () => editor.chain().focus().toggleBulletList().run() },
    { label: 'Quote', icon: Quote, active: editor.isActive('blockquote'), action: () => editor.chain().focus().toggleBlockquote().run() },
    { label: 'Link', icon: Link, active: editor.isActive('link'), action: addLink },
    { label: 'Choose Image', icon: Image, active: false, action: addImage },
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2 bg-slate-50/50">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              onClick={tool.action}
              className={`rounded-md p-1.5 transition-colors ${tool.active ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-800'}`}
            >
              <Icon size={15} />
            </button>
          );
        })}
      </div>
      <EditorContent editor={editor} className="prose prose-sm max-w-none p-3.5 [&_.ProseMirror]:min-h-36 [&_.ProseMirror]:outline-none" />
    </div>
  );
}

export default function Website() {
  const school = useAuthStore((state) => state.school);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  // Layout & Navigation State
  const [activeTab, setActiveTab] = useState('elements');
  const [selectedSectionId, setSelectedSectionId] = useState('hero');
  const [inspectorTab, setInspectorTab] = useState('content'); // 'design' | 'content' | 'advanced'
  const [elementSearch, setElementSearch] = useState('');
  const [activePreviewPage, setActivePreviewPage] = useState('/');
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [viewMode, setViewMode] = useState('studio'); // 'studio' (3-column) | 'canvas-only'
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [canvasZoom, setCanvasZoom] = useState(100); // 75, 90, 100, 110
  
  // Data State
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [settings, setSettings] = useState(defaultSettings);
  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([]);
  const [media, setMedia] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Inquiries State
  const [inquiries, setInquiries] = useState([]);
  const [inquiryFilter, setInquiryFilter] = useState('all');
  const [inquirySearch, setInquirySearch] = useState('');
  const [selectedInquiryModal, setSelectedInquiryModal] = useState(null);
  const [inquiryLoading, setInquiryLoading] = useState(false);

  // Media Picker Modal State
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState('post-featured'); // 'post-featured' | 'editor' | 'principal' | 'hero' | 'page-editor'

  // Page and Post editing drafts
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPostId, setEditingPostId] = useState(null);
  const [pageDraft, setPageDraft] = useState({ title: '', slug: '', summary: '', status: 'draft', contentHtml: '' });
  const [postDraft, setPostDraft] = useState({
    title: '',
    slug: '',
    category: 'News',
    excerpt: '',
    featuredImageUrl: '',
    status: 'draft',
    content: emptyEditorDoc,
    contentHtml: '',
  });

  const editor = useEditor({
    extensions: [
      StarterKit,
      LinkExtension.configure({ openOnClick: false }),
      ImageExtension.configure({ inline: false }),
    ],
    content: postDraft.content,
    onUpdate: ({ editor: currentEditor }) => {
      setPostDraft((current) => ({
        ...current,
        content: currentEditor.getJSON(),
        contentHtml: currentEditor.getHTML(),
      }));
    },
  });

  const pageEditor = useEditor({
    extensions: [
      StarterKit,
      LinkExtension.configure({ openOnClick: false }),
      ImageExtension.configure({ inline: false }),
    ],
    content: pageDraft.contentHtml || '',
    onUpdate: ({ editor: currentEditor }) => {
      setPageDraft((current) => ({
        ...current,
        contentHtml: currentEditor.getHTML(),
      }));
    },
  });

  const previewUrl = useMemo(() => {
    const hint = school?.subdomain || school?.customDomain;
    const path = hint ? `/site/${hint}` : '/site';
    if (typeof window === 'undefined') return path;
    return `${window.location.origin}${path}`;
  }, [school?.customDomain, school?.subdomain]);

  const liveUrl = useMemo(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isTemporaryHost =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.endsWith('.vercel.app') ||
        hostname.endsWith('.netlify.app') ||
        hostname.endsWith('.onrender.com');

      if (isTemporaryHost) return previewUrl;
    }

    if (school?.customDomain) return `https://${school.customDomain}`;
    if (school?.subdomain) return `https://${school.subdomain}.schoolos.app`;
    return previewUrl;
  }, [previewUrl, school?.customDomain, school?.subdomain]);

  const openWebsitePreview = () => {
    const previewWindow = window.open(previewUrl, '_blank', 'noopener,noreferrer');
    if (!previewWindow) {
      toast({
        variant: 'destructive',
        title: 'Preview blocked',
        description: 'Allow pop-ups for this site, then try Preview again.',
      });
    }
  };

  const loadInquiries = async () => {
    try {
      setInquiryLoading(true);
      const res = await websiteService.getInquiries();
      setInquiries(res.data || []);
    } catch (_err) {
      // Inquiries may be empty initially
    } finally {
      setInquiryLoading(false);
    }
  };

  const loadWebsite = async () => {
    const res = await websiteService.getSettings();
    const data = res.data || {};
    const loadedSettings = data.settings || {};
    setSettings({
      ...defaultSettings,
      ...loadedSettings,
      headline: loadedSettings.headline || (school?.name ? `Welcome to ${school.name}` : defaultSettings.headline),
      sections: loadedSettings.sections || defaultSections,
      principal: { ...defaultSettings.principal, ...(loadedSettings.principal || {}) },
      faqs: loadedSettings.faqs || defaultSettings.faqs,
      testimonials: loadedSettings.testimonials || defaultSettings.testimonials,
      stats: loadedSettings.stats || defaultStats,
      academics: loadedSettings.academics || defaultAcademics,
      admissions: loadedSettings.admissions || defaultAdmissions,
      gallery: loadedSettings.gallery || defaultGallery,
      themeConfig: { ...defaultThemeConfig, ...(loadedSettings.themeConfig || {}) },
    });
    setPages(data.pages && data.pages.length ? data.pages : defaultPages);
    setPosts(data.posts && data.posts.length ? data.posts : initialPosts);
    setMedia(data.media || []);
    setSessions(data.sessions || []);
    setAnnouncements(data.announcements || []);
    loadInquiries();
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadWebsite();
      } catch (_err) {
        setSettings({
          ...defaultSettings,
          headline: school?.name ? `Welcome to ${school.name}` : defaultSettings.headline,
        });
        setPages(defaultPages);
        setPosts(initialPosts);
        setMedia([]);
        setSessions([]);
        setAnnouncements([]);
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [school?.name]);

  const saveSettings = async (payload = settings, silent = false) => {
    try {
      setSaving(true);
      const res = await websiteService.updateSettings(payload);
      setSettings((prev) => ({ ...prev, ...res.data }));
      setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      if (!silent) {
        toast({ variant: 'success', title: 'Website Saved', description: 'Studio changes updated successfully.' });
      }
    } catch (err) {
      toast({ variant: 'destructive', title: 'Save failed', description: err.response?.data?.error || 'Website settings could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  // Section Tree Management
  const sections = useMemo(() => settings.sections || defaultSections, [settings.sections]);

  const toggleSectionEnabled = (secId) => {
    const nextSections = sections.map((sec) => (sec.id === secId ? { ...sec, enabled: !sec.enabled } : sec));
    setSettings((prev) => ({ ...prev, sections: nextSections }));
  };

  const moveSection = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    const nextSections = [...sections];
    const [moved] = nextSections.splice(index, 1);
    nextSections.splice(targetIndex, 0, moved);
    setSettings((prev) => ({ ...prev, sections: nextSections }));
  };

  const togglePublished = async () => {
    const nextPublished = !settings.isPublished;
    const next = { ...settings, isPublished: nextPublished };
    setSettings(next);
    await saveSettings(next);
    toast({
      variant: 'success',
      title: nextPublished ? 'Website Published Live 🟢' : 'Website Set to Draft 🟡',
      description: nextPublished ? `Public portal is now online at ${liveUrl}` : 'Public portal is hidden from search and public visitors.',
    });
  };

  // Inquiries Actions
  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      await websiteService.updateInquiryStatus(id, status);
      setInquiries((prev) => prev.map((inq) => (inq._id === id ? { ...inq, status } : inq)));
      toast({ variant: 'success', title: 'Status Updated', description: `Lead marked as ${status}.` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Update failed', description: err.response?.data?.error || 'Could not update status.' });
    }
  };

  const handleDeleteInquiry = async (id) => {
    try {
      await websiteService.deleteInquiry(id);
      setInquiries((prev) => prev.filter((inq) => inq._id !== id));
      if (selectedInquiryModal?._id === id) setSelectedInquiryModal(null);
      toast({ variant: 'success', title: 'Lead Deleted', description: 'Inquiry removed.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete lead.' });
    }
  };

  const convertInquiryToStudent = (inquiry) => {
    toast({
      variant: 'info',
      title: 'Redirecting to Enrollment',
      description: `Pre-filling enrollment form for ${inquiry.name}`,
    });
    handleUpdateInquiryStatus(inquiry._id, 'enrolled');
    navigate('/dashboard/enroll-student', {
      state: {
        parentName: inquiry.name,
        email: inquiry.email,
        phone: inquiry.phone,
        notes: `Website Lead Inquiry: ${inquiry.subject} - ${inquiry.message}`,
      },
    });
  };

  const exportInquiriesCSV = () => {
    if (inquiries.length === 0) {
      toast({ variant: 'info', title: 'No inquiries to export' });
      return;
    }
    const headers = ['Name', 'Email', 'Phone', 'Subject', 'Status', 'Date', 'Message'];
    const rows = inquiries.map((inq) => [
      `"${(inq.name || '').replace(/"/g, '""')}"`,
      `"${(inq.email || '').replace(/"/g, '""')}"`,
      `"${(inq.phone || '').replace(/"/g, '""')}"`,
      `"${(inq.subject || '').replace(/"/g, '""')}"`,
      `"${inq.status || 'new'}"`,
      `"${inq.createdAt ? new Date(inq.createdAt).toLocaleDateString() : ''}"`,
      `"${(inq.message || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `school_inquiries_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ variant: 'success', title: 'Export Successful', description: 'Downloaded inquiries CSV spreadsheet.' });
  };

  // Pages Actions
  const startEditPage = (page) => {
    setEditingPageId(page._id);
    const draft = {
      title: page.title,
      slug: page.slug,
      summary: page.summary || '',
      status: page.status || 'draft',
      contentHtml: page.contentHtml || '',
    };
    setPageDraft(draft);
    if (pageEditor) {
      pageEditor.commands.setContent(page.contentHtml || '');
    }
    setActivePreviewPage(page.slug);
  };

  const cancelEditPage = () => {
    setEditingPageId(null);
    setPageDraft({ title: '', slug: '', summary: '', status: 'draft', contentHtml: '' });
    pageEditor?.commands.setContent('');
  };

  const savePage = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const htmlContent = pageEditor ? pageEditor.getHTML() : pageDraft.contentHtml;
      const payload = {
        ...pageDraft,
        contentHtml: htmlContent,
        blocks: { html: htmlContent },
      };

      if (editingPageId) {
        const res = await websiteService.savePage(editingPageId, payload);
        setPages((current) => current.map((item) => (item._id === editingPageId ? res.data : item)).sort((a, b) => a.slug.localeCompare(b.slug)));
        toast({ variant: 'success', title: 'Page updated', description: 'The website page was updated.' });
        cancelEditPage();
      } else {
        const res = await websiteService.createPage(payload);
        setPages((current) => [...current, res.data].sort((a, b) => a.slug.localeCompare(b.slug)));
        cancelEditPage();
        toast({ variant: 'success', title: 'Page saved', description: 'The website page was created.' });
      }
    } catch (err) {
      toast({ variant: 'destructive', title: 'Page save failed', description: err.response?.data?.error || 'The page could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const deletePage = async (pageId) => {
    try {
      await websiteService.deletePage(pageId);
      setPages((current) => current.filter((item) => item._id !== pageId));
      toast({ variant: 'success', title: 'Page Deleted' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err.response?.data?.error || 'Could not delete page.' });
    }
  };

  // Posts Actions
  const startEditPost = (post) => {
    setEditingPostId(post._id);
    const draft = {
      title: post.title,
      slug: post.slug,
      category: post.category || 'News',
      excerpt: post.excerpt || '',
      featuredImageUrl: post.featuredImageUrl || '',
      status: post.status || 'draft',
      content: post.content || emptyEditorDoc,
      contentHtml: post.contentHtml || '',
    };
    setPostDraft(draft);
    if (editor) {
      editor.commands.setContent(post.contentHtml || post.content || emptyEditorDoc);
    }
  };

  const cancelEditPost = () => {
    setEditingPostId(null);
    setPostDraft({ title: '', slug: '', category: 'News', excerpt: '', featuredImageUrl: '', status: 'draft', content: emptyEditorDoc, contentHtml: '' });
    editor?.commands.setContent(emptyEditorDoc);
  };

  const savePost = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...postDraft,
        content: editor?.getJSON() || postDraft.content,
        contentHtml: editor?.getHTML() || postDraft.contentHtml,
      };

      if (editingPostId) {
        const res = await websiteService.updatePost(editingPostId, payload);
        setPosts((current) => current.map((item) => (item._id === editingPostId ? res.data : item)));
        toast({ variant: 'success', title: 'Article updated', description: 'The article was updated successfully.' });
        cancelEditPost();
      } else {
        const res = await websiteService.createPost(payload);
        setPosts((current) => [res.data, ...current]);
        cancelEditPost();
        toast({ variant: 'success', title: 'Article saved', description: 'The article was added to the website.' });
      }
    } catch (err) {
      toast({ variant: 'destructive', title: 'Article save failed', description: err.response?.data?.error || 'The article could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async (postId) => {
    try {
      await websiteService.deletePost(postId);
      setPosts((current) => current.filter((item) => item._id !== postId));
      toast({ variant: 'success', title: 'Article Deleted' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete article.' });
    }
  };

  // Media Actions
  const uploadFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', 'gallery');
      const res = await websiteService.uploadMedia(form);
      setMedia((current) => [res.data, ...current]);
      toast({ variant: 'success', title: 'Image Uploaded', description: 'Asset saved to school media library.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Upload failed', description: err.response?.data?.error || 'Could not upload image.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSelectMedia = (url) => {
    if (mediaPickerTarget === 'post-featured') {
      setPostDraft((prev) => ({ ...prev, featuredImageUrl: url }));
    } else if (mediaPickerTarget === 'principal') {
      setSettings((prev) => ({
        ...prev,
        principal: { ...prev.principal, imageUrl: url },
      }));
    } else if (mediaPickerTarget === 'editor' && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    } else if (mediaPickerTarget === 'page-editor' && pageEditor) {
      pageEditor.chain().focus().setImage({ src: url }).run();
    }
    setMediaPickerOpen(false);
  };

  // Filtered inquiries with search query
  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inquiry) => {
      const matchesStatus = inquiryFilter === 'all' || inquiry.status === inquiryFilter;
      if (!matchesStatus) return false;
      if (!inquirySearch.trim()) return true;
      const q = inquirySearch.toLowerCase();
      return (
        inquiry.name?.toLowerCase().includes(q) ||
        inquiry.email?.toLowerCase().includes(q) ||
        inquiry.phone?.toLowerCase().includes(q) ||
        inquiry.subject?.toLowerCase().includes(q) ||
        inquiry.message?.toLowerCase().includes(q)
      );
    });
  }, [inquiries, inquiryFilter, inquirySearch]);

  const previewData = useMemo(() => ({
    settings: { ...settings, school },
    pages,
    posts,
    media,
    sessions,
    announcements,
  }), [settings, school, pages, posts, media, sessions, announcements]);

  return (
    <div className={
      isFullscreen
        ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-100 p-4 animate-in fade-in duration-200'
        : 'space-y-4 animate-in fade-in duration-300'
    }>
      {/* Top Header Studio Bar */}
      <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Globe size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-heading font-extrabold text-slate-900">Website Studio</h1>
              <Badge variant={settings.isPublished ? 'success' : 'warning'}>
                {settings.isPublished ? '🟢 Live' : '🟡 Draft'}
              </Badge>
            </div>
            <p className="text-xs text-slate-500">Visual customizer, live database sync & admissions portal</p>
          </div>
        </div>

        {/* Studio Center Controls: Device Frame Selector, Zoom & Panel Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Active Page Preview Dropdown */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1">
            <span className="text-[11px] font-bold text-slate-400">Page:</span>
            <select
              value={activePreviewPage}
              onChange={(e) => setActivePreviewPage(e.target.value)}
              className="bg-transparent text-xs font-extrabold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="/">Home (/)</option>
              {pages.filter((p) => p.slug !== '/').map((p) => (
                <option key={p._id} value={p.slug}>
                  {p.title} ({p.slug})
                </option>
              ))}
            </select>
          </div>

          {/* Viewport Frame Switcher */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setPreviewDevice('desktop')}
              className={`rounded-lg p-1.5 text-xs font-bold transition-all ${
                previewDevice === 'desktop' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Desktop View (Fluid / Scaled)"
            >
              <Monitor size={15} />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('tablet')}
              className={`rounded-lg p-1.5 text-xs font-bold transition-all ${
                previewDevice === 'tablet' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Tablet View (768px)"
            >
              <Tablet size={15} />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice('mobile')}
              className={`rounded-lg p-1.5 text-xs font-bold transition-all ${
                previewDevice === 'mobile' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Mobile View (375px)"
            >
              <Smartphone size={15} />
            </button>
          </div>

          {/* Canvas Zoom Level (for Desktop Frame) */}
          {previewDevice === 'desktop' && (
            <div className="hidden sm:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
              <span className="text-[10px] font-bold text-slate-400">Zoom:</span>
              <select
                value={canvasZoom}
                onChange={(e) => setCanvasZoom(Number(e.target.value))}
                className="bg-transparent text-[11px] font-bold text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value={80}>80%</option>
                <option value={90}>90%</option>
                <option value={100}>100%</option>
              </select>
            </div>
          )}

          {/* Panel Visibility & Immersive Fullscreen Mode */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowLeftPanel(!showLeftPanel)}
              className={`rounded-xl border p-1.5 text-xs font-bold transition-all ${
                showLeftPanel ? 'border-slate-200 bg-slate-100 text-slate-800' : 'border-dashed border-slate-300 bg-white text-slate-400'
              }`}
              title={showLeftPanel ? 'Hide Left Sidebar' : 'Show Left Sidebar'}
            >
              <Columns size={15} />
            </button>

            <button
              type="button"
              onClick={() => setShowRightPanel(!showRightPanel)}
              className={`rounded-xl border p-1.5 text-xs font-bold transition-all ${
                showRightPanel ? 'border-slate-200 bg-slate-100 text-slate-800' : 'border-dashed border-slate-300 bg-white text-slate-400'
              }`}
              title={showRightPanel ? 'Hide Block Inspector' : 'Show Block Inspector'}
            >
              <Sliders size={15} />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen(!isFullscreen)}
              className={`rounded-xl border px-2 py-1.5 text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                isFullscreen
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm ring-2 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
              title={isFullscreen ? 'Exit Immersive Studio' : 'Enter Fullscreen Immersive Studio'}
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              <span className="hidden md:inline">{isFullscreen ? 'Exit Fullscreen' : 'Focus Mode'}</span>
            </button>
          </div>
        </div>

        {/* Studio Right Actions */}
        <div className="flex items-center gap-2">
          {lastSavedTime ? (
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
              <Check size={13} className="text-emerald-500" /> Saved {lastSavedTime}
            </span>
          ) : null}

          <Button variant="outline" size="sm" icon={ExternalLink} onClick={openWebsitePreview}>
            Live Site
          </Button>

          <Button
            size="sm"
            variant={settings.isPublished ? 'outline' : 'primary'}
            onClick={togglePublished}
            loading={saving}
          >
            {settings.isPublished ? 'Unpublish' : 'Publish Live'}
          </Button>

          <Button size="sm" icon={Save} loading={saving} onClick={() => saveSettings()}>
            Save Draft
          </Button>
        </div>
      </header>

      {/* 3-ZONE STUDIO WORKSPACE */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* ========================================================================= */}
        {/* ZONE 1: LEFT PANEL (Navigation & Component Tree) - 3 Columns              */}
        {/* ========================================================================= */}
        {showLeftPanel && (
          <aside className="xl:col-span-3 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              {/* Vertical Navigation Tabs Dock */}
              <div className="grid grid-cols-4 sm:grid-cols-7 xl:grid-cols-4 gap-1 p-2 bg-slate-50 border-b border-slate-100">
                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex flex-col items-center justify-center rounded-xl p-2 text-center transition-all ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900'
                      }`}
                      title={tab.desc}
                    >
                      <Icon size={16} />
                      <span className="mt-1 text-[10px] font-bold leading-none">{tab.label}</span>
                      {tab.id === 'inquiries' && inquiries.length > 0 && (
                        <span className={`mt-0.5 rounded-full px-1 text-[9px] font-black ${isActive ? 'bg-white text-blue-700' : 'bg-blue-100 text-blue-700'}`}>
                          {inquiries.filter((i) => i.status === 'new').length || inquiries.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Tab Content Drawer */}
              <div className="p-4 max-h-[calc(100vh-250px)] overflow-y-auto space-y-4">
                {/* 0. ELEMENTS & BLOCKS TRAY (Builder Element Picker) */}
                {activeTab === 'elements' && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Add Blocks & Elements</h3>
                        <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          Click to customize
                        </span>
                      </div>
                      <div className="relative">
                        <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search blocks (Hero, Stats, Form...)"
                          value={elementSearch}
                          onChange={(e) => setElementSearch(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      {builderElementCatalog.map((cat) => {
                        const filteredItems = cat.items.filter((item) => {
                          if (!elementSearch.trim()) return true;
                          const q = elementSearch.toLowerCase();
                          return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
                        });

                        if (filteredItems.length === 0) return null;

                        return (
                          <div key={cat.category} className="space-y-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                              {cat.category}
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                              {filteredItems.map((item) => {
                                const ItemIcon = item.icon;
                                const isCurrent = selectedSectionId === item.sectionId;
                                const isSectionEnabled = sections.find((s) => s.id === item.sectionId)?.enabled ?? true;

                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedSectionId(item.sectionId);
                                      setShowRightPanel(true);
                                      // If the section is disabled, enable it
                                      if (!isSectionEnabled) {
                                        toggleSectionEnabled(item.sectionId);
                                      }
                                      toast({
                                        title: `${item.label} Selected`,
                                        description: 'Editing block properties in the inspector.',
                                      });
                                    }}
                                    className={`group flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                                      isCurrent
                                        ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-1 ring-blue-500'
                                        : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
                                    }`}
                                  >
                                    <div className="flex w-full items-center justify-between mb-1.5">
                                      <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                                        isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-700'
                                      }`}>
                                        <ItemIcon size={15} />
                                      </div>
                                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                        isSectionEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                                      }`}>
                                        {isSectionEnabled ? 'Active' : 'Hidden'}
                                      </span>
                                    </div>
                                    <span className="text-xs font-bold text-slate-800 line-clamp-1">{item.label}</span>
                                    <span className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-tight">{item.desc}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 1. SECTIONS & BLOCK TREE (LAYERS) */}
                {activeTab === 'sections' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Page Section Stack</h3>
                      <span className="text-[11px] font-bold text-blue-600">{sections.filter((s) => s.enabled).length} Active</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Click a section to edit its properties in the right inspector.</p>

                    <div className="space-y-1.5">
                      {sections.map((sec, idx) => {
                        const isSelected = selectedSectionId === sec.id;
                        return (
                          <div
                            key={sec.id}
                            onClick={() => setSelectedSectionId(sec.id)}
                            className={`flex items-center justify-between rounded-xl border p-2.5 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-blue-500 bg-blue-50/70 shadow-sm ring-1 ring-blue-500'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-slate-400 font-mono text-[10px]">{idx + 1}</span>
                              <span className={`text-xs font-bold ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                                {sec.title}
                              </span>
                            </div>

                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              {/* Move Up/Down */}
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                                className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                                title="Move Up"
                              >
                                <ArrowUp size={13} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === sections.length - 1}
                                onClick={() => moveSection(idx, 1)}
                                className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                                title="Move Down"
                              >
                                <ArrowDown size={13} />
                              </button>
                              {/* Enable/Disable Toggle */}
                              <button
                                type="button"
                                onClick={() => toggleSectionEnabled(sec.id)}
                                className={`rounded p-1 transition-colors ${
                                  sec.enabled ? 'text-blue-600 hover:text-blue-800' : 'text-slate-300 hover:text-slate-500'
                                }`}
                                title={sec.enabled ? 'Hide Section' : 'Show Section'}
                              >
                                {sec.enabled ? <Eye size={14} /> : <EyeOff size={14} />}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 2. PAGES CMS & SUBPAGE BUILDER */}
                {activeTab === 'pages' && (
                  <div className="space-y-4">
                    <form onSubmit={savePage} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{editingPageId ? 'Edit Page' : 'New Page'}</span>
                        {editingPageId ? (
                          <button type="button" onClick={cancelEditPage} className="text-[10px] font-bold text-slate-500 hover:underline">
                            Cancel
                          </button>
                        ) : null}
                      </div>
                      <Input
                        label="Page Title"
                        value={pageDraft.title}
                        onChange={(e) => setPageDraft((prev) => ({ ...prev, title: e.target.value }))}
                        required
                        className="!mb-2"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          label="URL Slug"
                          value={pageDraft.slug}
                          placeholder="/about"
                          onChange={(e) => setPageDraft((prev) => ({ ...prev, slug: e.target.value }))}
                          required
                          className="!mb-2"
                        />
                        <Select
                          label="Status"
                          value={pageDraft.status}
                          onChange={(e) => setPageDraft((prev) => ({ ...prev, status: e.target.value }))}
                          className="!mb-2"
                        >
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                        </Select>
                      </div>
                      <Textarea
                        label="Page Meta Summary"
                        rows={2}
                        value={pageDraft.summary}
                        placeholder="Brief overview of page content..."
                        onChange={(e) => setPageDraft((prev) => ({ ...prev, summary: e.target.value }))}
                        className="!mb-2"
                      />
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-[10px] font-bold uppercase text-slate-500">Page Body Content</label>
                          <span className="text-[10px] text-blue-600 font-semibold">Rich Text + Images</span>
                        </div>
                        <RichTextEditor
                          editor={pageEditor}
                          onOpenMediaPicker={() => {
                            setMediaPickerTarget('page-editor');
                            setMediaPickerOpen(true);
                          }}
                        />
                      </div>
                      <Button type="submit" size="sm" fullWidth icon={editingPageId ? Save : Plus} loading={saving}>
                        {editingPageId ? 'Update Page Content' : 'Create Page'}
                      </Button>
                    </form>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between px-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pages List</span>
                        <span className="text-[10px] text-slate-500">{pages.length} total</span>
                      </div>
                      {pages.map((p) => {
                        const isCurrentPreview = activePreviewPage === p.slug;
                        return (
                          <div
                            key={p._id}
                            className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                              isCurrentPreview
                                ? 'border-blue-400 bg-blue-50/50 shadow-xs ring-1 ring-blue-300'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="cursor-pointer max-w-[65%]" onClick={() => setActivePreviewPage(p.slug)}>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800 truncate">{p.title}</span>
                                <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                              </div>
                              <span className="text-[10px] font-mono text-slate-400 truncate block">{p.slug}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setActivePreviewPage(p.slug)}
                                className={`p-1 rounded ${isCurrentPreview ? 'text-blue-700 bg-blue-100 font-bold' : 'text-slate-400 hover:text-slate-700'}`}
                                title="Preview this page on Canvas"
                              >
                                <Eye size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => startEditPage(p)}
                                className="p-1 text-slate-400 hover:text-blue-600 rounded"
                                title="Edit page content"
                              >
                                <Pencil size={13} />
                              </button>
                              {p.slug !== '/' && (
                                <button
                                  type="button"
                                  onClick={() => deletePage(p._id)}
                                  className="p-1 text-slate-400 hover:text-red-600 rounded"
                                  title="Delete page"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. THEME & BRANDING */}
                {activeTab === 'theme' && (
                  <div className="space-y-4">
                    {/* Visual Website Template Chooser */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Design Template</label>
                        <span className="text-[10px] font-bold text-blue-600">3 Styles</span>
                      </div>
                      <div className="space-y-2">
                        {websiteTemplates.map((tmpl) => {
                          const isSelected = settings.templateId === tmpl.id;
                          return (
                            <div
                              key={tmpl.id}
                              onClick={() => {
                                setSettings((prev) => ({
                                  ...prev,
                                  templateId: tmpl.id,
                                  primaryColor: tmpl.primary || prev.primaryColor,
                                }));
                              }}
                              className={`rounded-xl border p-3 cursor-pointer transition-all ${
                                isSelected
                                  ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-2 ring-blue-500/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className={`h-4 w-4 rounded-full ${tmpl.themeBg} shadow-xs ring-1 ring-white`} />
                                  <span className="text-xs font-extrabold text-slate-900">{tmpl.name}</span>
                                </div>
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-600">
                                  {tmpl.badge}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500 leading-snug">{tmpl.desc}</p>
                              {isSelected && (
                                <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-blue-700">
                                  <Check size={12} /> Active Live Template
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* School Color Palette Presets */}
                    <div className="pt-2 border-t border-slate-100">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">Color Palettes</label>
                      <div className="grid grid-cols-2 gap-2">
                        {colorPalettes.map((palette) => (
                          <button
                            key={palette.name}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({
                                ...prev,
                                primaryColor: palette.primary,
                                themeConfig: { ...(prev.themeConfig || defaultThemeConfig), accentColor: palette.secondary },
                              }))
                            }
                            className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                              settings.primaryColor === palette.primary
                                ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <span className="h-5 w-5 rounded-lg shadow-inner shrink-0" style={{ backgroundColor: palette.primary }} />
                            <span className="text-[11px] font-bold text-slate-800 truncate">{palette.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Typography Font Preset */}
                    <div className="pt-2 border-t border-slate-100">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">Typography Font Pairing</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'sans', label: 'Modern Sans', preview: 'Aa Sans' },
                          { id: 'serif', label: 'Classic Serif', preview: 'Aa Serif' },
                          { id: 'rounded', label: 'Friendly', preview: 'Aa Round' },
                        ].map((fontItem) => {
                          const isFontSelected = (settings.themeConfig?.fontFamily || 'sans') === fontItem.id;
                          return (
                            <button
                              key={fontItem.id}
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), fontFamily: fontItem.id },
                                }))
                              }
                              className={`rounded-xl border p-2 text-center transition-all ${
                                isFontSelected
                                  ? 'border-blue-600 bg-blue-50/80 font-bold text-blue-900 ring-1 ring-blue-500'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                              }`}
                            >
                              <span className="block text-xs font-extrabold">{fontItem.preview}</span>
                              <span className="block text-[9px] text-slate-500 mt-0.5">{fontItem.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Granular Color Controls */}
                    <div className="pt-2 border-t border-slate-100 space-y-3">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Custom Colors & Palette Overrides</label>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Primary Brand</label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                            <input
                              type="color"
                              value={settings.primaryColor || '#1e40af'}
                              onChange={(e) => setSettings((prev) => ({ ...prev, primaryColor: e.target.value }))}
                              className="h-7 w-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                              type="text"
                              value={settings.primaryColor || '#1e40af'}
                              onChange={(e) => setSettings((prev) => ({ ...prev, primaryColor: e.target.value }))}
                              className="w-full text-xs font-mono font-bold text-slate-700 bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Accent Color</label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                            <input
                              type="color"
                              value={settings.themeConfig?.accentColor || '#3b82f6'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), accentColor: e.target.value },
                                }))
                              }
                              className="h-7 w-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                              type="text"
                              value={settings.themeConfig?.accentColor || '#3b82f6'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), accentColor: e.target.value },
                                }))
                              }
                              className="w-full text-xs font-mono font-bold text-slate-700 bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">CTA Buttons</label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                            <input
                              type="color"
                              value={settings.themeConfig?.buttonColor || settings.primaryColor || '#1e40af'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonColor: e.target.value },
                                }))
                              }
                              className="h-7 w-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                              type="text"
                              value={settings.themeConfig?.buttonColor || settings.primaryColor || '#1e40af'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonColor: e.target.value },
                                }))
                              }
                              className="w-full text-xs font-mono font-bold text-slate-700 bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Footer Background</label>
                          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
                            <input
                              type="color"
                              value={settings.themeConfig?.footerBg || '#0f172a'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), footerBg: e.target.value },
                                }))
                              }
                              className="h-7 w-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                            />
                            <input
                              type="text"
                              value={settings.themeConfig?.footerBg || '#0f172a'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), footerBg: e.target.value },
                                }))
                              }
                              className="w-full text-xs font-mono font-bold text-slate-700 bg-transparent focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Corner Radius & Button Shape Slider */}
                    <div className="pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Button & Card Corner Radius</label>
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {settings.themeConfig?.buttonRadius || 'rounded-xl'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: 'rounded-none', label: 'Square', radiusClass: 'rounded-none' },
                          { id: 'rounded-md', label: 'Subtle', radiusClass: 'rounded-md' },
                          { id: 'rounded-xl', label: 'Modern', radiusClass: 'rounded-xl' },
                          { id: 'rounded-full', label: 'Pill', radiusClass: 'rounded-full' },
                        ].map((rad) => {
                          const isRadActive = (settings.themeConfig?.buttonRadius || 'rounded-xl') === rad.id;
                          return (
                            <button
                              key={rad.id}
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonRadius: rad.id },
                                }))
                              }
                              className={`p-2 text-center border text-xs font-bold transition-all ${
                                isRadActive
                                  ? 'border-blue-600 bg-blue-50 text-blue-900 ring-1 ring-blue-500'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                              } ${rad.radiusClass}`}
                            >
                              {rad.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Typography Scale & Weight */}
                    <div className="pt-2 border-t border-slate-100 space-y-3">
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Typography Scale & Weight</label>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Base Font Scale</label>
                          <select
                            value={settings.themeConfig?.baseFontSize || 'base'}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                themeConfig: { ...(prev.themeConfig || defaultThemeConfig), baseFontSize: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                          >
                            <option value="sm">Compact (14px)</option>
                            <option value="base">Standard (16px)</option>
                            <option value="lg">Spacious (18px)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">Headline Weight</label>
                          <select
                            value={settings.themeConfig?.headingWeight || 'extrabold'}
                            onChange={(e) =>
                              setSettings((prev) => ({
                                ...prev,
                                themeConfig: { ...(prev.themeConfig || defaultThemeConfig), headingWeight: e.target.value },
                              }))
                            }
                            className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                          >
                            <option value="bold">Bold (700)</option>
                            <option value="extrabold">Extra Bold (800)</option>
                            <option value="black">Ultra Black (900)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Top Announcement Bar Text */}
                    <div className="pt-2 border-t border-slate-100">
                      <Input
                        label="Top Announcement Bar Text"
                        value={settings.announcement}
                        placeholder="e.g. Admissions now open for 2026/2027"
                        onChange={(e) => setSettings((prev) => ({ ...prev, announcement: e.target.value }))}
                      />
                    </div>
                  </div>
                )}

                {/* 4. BLOG & ARTICLES */}
                {activeTab === 'blog' && (
                  <div className="space-y-4">
                    <form onSubmit={savePost} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">{editingPostId ? 'Edit Article' : 'New Article'}</span>
                        {editingPostId ? (
                          <button type="button" onClick={cancelEditPost} className="text-[10px] font-bold text-slate-500 hover:underline">
                            Cancel
                          </button>
                        ) : null}
                      </div>
                      <Input label="Article Title" value={postDraft.title} onChange={(e) => setPostDraft((prev) => ({ ...prev, title: e.target.value }))} required className="!mb-2" />
                      <div className="grid grid-cols-2 gap-2">
                        <Input label="Category" value={postDraft.category} onChange={(e) => setPostDraft((prev) => ({ ...prev, category: e.target.value }))} className="!mb-2" />
                        <Select label="Status" value={postDraft.status} onChange={(e) => setPostDraft((prev) => ({ ...prev, status: e.target.value }))} className="!mb-2">
                          <option value="draft">Draft</option>
                          <option value="published">Published</option>
                        </Select>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-bold uppercase text-slate-500">Featured Image</label>
                          <button
                            type="button"
                            onClick={() => {
                              setMediaPickerTarget('post-featured');
                              setMediaPickerOpen(true);
                            }}
                            className="text-[10px] font-bold text-blue-600 hover:underline"
                          >
                            Browse Media
                          </button>
                        </div>
                        <Input value={postDraft.featuredImageUrl} onChange={(e) => setPostDraft((prev) => ({ ...prev, featuredImageUrl: e.target.value }))} className="!mb-2" />
                      </div>
                      <Textarea label="Excerpt" rows={2} value={postDraft.excerpt} onChange={(e) => setPostDraft((prev) => ({ ...prev, excerpt: e.target.value }))} className="!mb-2" />
                      <RichTextEditor
                        editor={editor}
                        onOpenMediaPicker={() => {
                          setMediaPickerTarget('editor');
                          setMediaPickerOpen(true);
                        }}
                      />
                      <Button type="submit" size="sm" fullWidth icon={editingPostId ? Save : Plus} loading={saving}>
                        {editingPostId ? 'Update Article' : 'Publish Article'}
                      </Button>
                    </form>

                    <div className="space-y-1.5">
                      {posts.map((post) => (
                        <div key={post._id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white">
                          <div className="max-w-[70%]">
                            <p className="text-xs font-bold text-slate-800 truncate">{post.title}</p>
                            <span className="text-[10px] font-semibold text-blue-600">{post.category}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => startEditPost(post)} className="p-1 text-slate-400 hover:text-blue-600">
                              <Pencil size={13} />
                            </button>
                            <button type="button" onClick={() => deletePost(post._id)} className="p-1 text-slate-400 hover:text-red-600">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. MEDIA ASSETS */}
                {activeTab === 'media' && (
                  <div className="space-y-3">
                    <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadFiles(e.target.files)} />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-blue-400 hover:bg-blue-50/20 transition-all"
                    >
                      <Upload className="mx-auto text-blue-600" size={20} />
                      <p className="mt-1 text-xs font-bold text-slate-800">{uploading ? 'Uploading...' : 'Upload Image'}</p>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      {media.map((item) => (
                        <div key={item._id} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                          <img src={item.publicUrl} alt={item.name} className="aspect-video w-full object-cover" />
                          <div className="p-1 text-[10px] font-bold text-slate-700 truncate">{item.name}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. INQUIRIES & LEADS CRM */}
                {activeTab === 'inquiries' && (
                  <div className="space-y-3">
                    {/* CRM Search and Export Actions */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search leads, parents, email..."
                          value={inquirySearch}
                          onChange={(e) => setInquirySearch(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                        />
                        {inquirySearch && (
                          <button
                            type="button"
                            onClick={() => setInquirySearch('')}
                            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        icon={Download}
                        onClick={exportInquiriesCSV}
                        title="Download Inquiries Spreadsheet"
                      >
                        CSV
                      </Button>
                    </div>

                    {/* Status Filter Tabs with Counts */}
                    <div className="flex flex-wrap gap-1">
                      {[
                        { id: 'all', label: 'All', count: inquiries.length },
                        { id: 'new', label: 'New', count: inquiries.filter((i) => i.status === 'new').length },
                        { id: 'contacted', label: 'Contacted', count: inquiries.filter((i) => i.status === 'contacted').length },
                        { id: 'enrolled', label: 'Enrolled', count: inquiries.filter((i) => i.status === 'enrolled').length },
                        { id: 'archived', label: 'Archived', count: inquiries.filter((i) => i.status === 'archived').length },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setInquiryFilter(item.id)}
                          className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold capitalize transition-colors ${
                            inquiryFilter === item.id
                              ? 'bg-blue-600 text-white shadow-xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <span>{item.label}</span>
                          <span
                            className={`rounded-full px-1 text-[9px] font-black ${
                              inquiryFilter === item.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                            }`}
                          >
                            {item.count}
                          </span>
                        </button>
                      ))}
                    </div>

                    {inquiryLoading ? (
                      <div className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-400">
                        Loading admission leads...
                      </div>
                    ) : filteredInquiries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                        {inquirySearch ? 'No inquiries matching your search' : 'No inquiries in this folder'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredInquiries.map((inq) => (
                          <div
                            key={inq._id}
                            className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 hover:border-slate-300 transition-all shadow-xs"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900 truncate max-w-[70%]">{inq.name}</span>
                              <Badge variant={statusVariant(inq.status)}>{statusLabel(inq.status)}</Badge>
                            </div>
                            {inq.subject && <p className="text-[11px] font-semibold text-slate-700 truncate">{inq.subject}</p>}
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{inq.message}</p>

                            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                              {/* Direct Contact Links */}
                              <div className="flex items-center gap-2">
                                <a href={`mailto:${inq.email}`} className="text-blue-600 hover:text-blue-800" title={`Email ${inq.email}`}>
                                  <Mail size={13} />
                                </a>
                                {inq.phone && (
                                  <a href={`tel:${inq.phone}`} className="text-emerald-600 hover:text-emerald-800" title={`Call ${inq.phone}`}>
                                    <Phone size={13} />
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedInquiryModal(inq)}
                                  className="text-[10px] font-bold text-slate-500 hover:text-blue-600 underline"
                                >
                                  Details
                                </button>
                              </div>

                              {/* Lead Actions */}
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={inq.status}
                                  onChange={(e) => handleUpdateInquiryStatus(inq._id, e.target.value)}
                                  className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border-none cursor-pointer focus:outline-none"
                                >
                                  <option value="new">New</option>
                                  <option value="contacted">Contacted</option>
                                  <option value="enrolled">Enrolled</option>
                                  <option value="archived">Archived</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={() => convertInquiryToStudent(inq)}
                                  className="flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 transition-colors"
                                  title="Convert to Enrolled Student in School-OS"
                                >
                                  <UserPlus size={11} /> Enroll
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInquiry(inq._id)}
                                  className="text-slate-400 hover:text-red-600 p-0.5"
                                  title="Delete Lead"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 7. SEO & SOCIAL SIMULATOR */}
                {activeTab === 'seo' && (
                  <div className="space-y-4">
                    <div className="space-y-2.5">
                      <Input
                        label="Meta Title (SEO Title)"
                        value={settings.metaTitle}
                        onChange={(e) => setSettings((prev) => ({ ...prev, metaTitle: e.target.value }))}
                      />
                      <Textarea
                        label="Meta Description"
                        rows={3}
                        value={settings.metaDescription}
                        onChange={(e) => setSettings((prev) => ({ ...prev, metaDescription: e.target.value }))}
                      />
                    </div>

                    {/* Google SERP Simulator */}
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1 shadow-sm">
                      <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Search size={12} /> Google Search Simulator
                      </span>
                      <p className="text-[11px] text-emerald-700 font-mono truncate">{liveUrl}</p>
                      <h4 className="text-sm font-bold text-blue-700 hover:underline cursor-pointer truncate">
                        {settings.metaTitle || `${school?.name || 'School'} - Official Portal`}
                      </h4>
                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {settings.metaDescription || 'Official school portal for admissions, news, academics, and parent updates.'}
                      </p>
                    </div>

                    {/* WhatsApp / Social Card Simulator */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 shadow-sm">
                      <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Share2 size={12} /> Social / WhatsApp Link Preview
                      </span>
                      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-xs">
                        <div className="aspect-video bg-blue-900 flex items-center justify-center text-white">
                          <GraduationCap size={36} className="text-blue-300" />
                        </div>
                        <div className="p-2.5">
                          <p className="text-xs font-bold text-slate-900 truncate">{settings.metaTitle || school?.name}</p>
                          <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">{settings.metaDescription}</p>
                          <span className="text-[9px] font-mono text-slate-400 mt-1 block uppercase">{new URL(liveUrl).hostname}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}

        {/* ========================================================================= */}
        {/* ZONE 2: CENTER LIVE CANVAS (Interactive Viewport Preview)                  */}
        {/* ========================================================================= */}
        <main className={
          showLeftPanel && showRightPanel
            ? 'xl:col-span-6'
            : (!showLeftPanel && showRightPanel) || (showLeftPanel && !showRightPanel)
              ? 'xl:col-span-9'
              : 'xl:col-span-12'
        }>
          <div className="sticky top-4 rounded-2xl border border-slate-200 bg-slate-900/5 p-3 shadow-inner">
            {/* Viewport Frame Header Mockup with Browser-Style URL Bar */}
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-extrabold text-slate-800 shrink-0">Live Canvas</span>
                <span className="hidden sm:inline-block text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[220px]">
                  {liveUrl}{activePreviewPage === '/' ? '' : activePreviewPage}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {previewDevice === 'desktop' && canvasZoom !== 100 && (
                  <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {canvasZoom}% Zoom
                  </span>
                )}
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  <span>{previewDevice === 'mobile' ? '375 × 812' : previewDevice === 'tablet' ? '768 × 1024' : '100% Fluid'}</span>
                </div>
              </div>
            </div>

            {/* Device Canvas Frame */}
            <div className="flex justify-center overflow-x-auto p-1">
              <div
                style={{
                  zoom: previewDevice === 'desktop' && canvasZoom !== 100 ? `${canvasZoom}%` : undefined,
                }}
                className={`transition-all duration-300 overflow-y-auto max-h-[calc(100vh-230px)] shadow-2xl ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] rounded-[36px] border-[10px] border-slate-900 bg-white ring-4 ring-slate-800/20'
                    : previewDevice === 'tablet'
                      ? 'w-[768px] rounded-2xl border-[6px] border-slate-800 bg-white shadow-xl'
                      : 'w-full rounded-xl border border-slate-200 bg-white'
                }`}
              >
                {/* Mobile Top Notch Mockup */}
                {previewDevice === 'mobile' && (
                  <div className="sticky top-0 z-50 flex h-6 w-full items-center justify-between bg-slate-900 px-6 text-[10px] text-white">
                    <span>9:41</span>
                    <div className="h-3 w-20 rounded-full bg-slate-800" />
                    <span>100%</span>
                  </div>
                )}

                {/* Render Embedded Live Public Website with Click-to-Select Hooks */}
                <PublicWebsite
                  data={previewData}
                  embedded={true}
                  initialSlug={activePreviewPage}
                  schoolHint={school?.subdomain || school?.customDomain || ''}
                  selectedSectionId={selectedSectionId}
                  onSelectSection={(secId) => {
                    setSelectedSectionId(secId);
                    setShowRightPanel(true);
                  }}
                  onToggleSection={(secId) => toggleSectionEnabled(secId)}
                />
              </div>
            </div>
          </div>
        </main>

        {/* ========================================================================= */}
        {/* ZONE 3: RIGHT INSPECTOR PANEL (Dynamic Block Properties) - 3 Columns      */}
        {/* ========================================================================= */}
        {showRightPanel && (
          <aside className="xl:col-span-3 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              {/* Inspector Header with Active Block Badge */}
              <div className="flex items-center justify-between border-b border-slate-100 p-3 bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <Sliders size={15} className="text-blue-600" />
                  <h3 className="text-xs font-heading font-extrabold text-slate-900 uppercase tracking-wider">
                    Inspector
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                    {selectedSectionId}
                  </span>
                </div>
              </div>

              {/* Pro Studio Inspector Tabs: DESIGN | CONTENT | ADVANCED */}
              <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-100/60 p-1 gap-1">
                <button
                  type="button"
                  onClick={() => setInspectorTab('content')}
                  className={`rounded-lg py-1.5 text-center text-xs font-extrabold transition-all ${
                    inspectorTab === 'content'
                      ? 'bg-white text-blue-600 shadow-xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  CONTENT
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('design')}
                  className={`rounded-lg py-1.5 text-center text-xs font-extrabold transition-all ${
                    inspectorTab === 'design'
                      ? 'bg-white text-blue-600 shadow-xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  DESIGN
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorTab('advanced')}
                  className={`rounded-lg py-1.5 text-center text-xs font-extrabold transition-all ${
                    inspectorTab === 'advanced'
                      ? 'bg-white text-blue-600 shadow-xs ring-1 ring-slate-200/60'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  ADVANCED
                </button>
              </div>

              <div className="p-4 max-h-[calc(100vh-280px)] overflow-y-auto space-y-4">
                {/* ========================================================================= */}
                {/* 1. DESIGN TAB CONTROLS (Colors, Padding, Radius, Shadows)                 */}
                {/* ========================================================================= */}
                {inspectorTab === 'design' && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    {/* Background & Colors */}
                    <div className="space-y-2.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Colors & Styling
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl border border-slate-200 p-2 bg-slate-50/50">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">Primary Color</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={settings.primaryColor || '#1e40af'}
                              onChange={(e) => setSettings((prev) => ({ ...prev, primaryColor: e.target.value }))}
                              className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
                            />
                            <span className="font-mono text-[11px] font-bold text-slate-700">
                              {settings.primaryColor || '#1e40af'}
                            </span>
                          </div>
                        </div>

                        <div className="rounded-xl border border-slate-200 p-2 bg-slate-50/50">
                          <label className="block text-[10px] font-bold text-slate-500 mb-1">Accent Highlight</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={settings.themeConfig?.accentColor || '#3b82f6'}
                              onChange={(e) =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), accentColor: e.target.value },
                                }))
                              }
                              className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
                            />
                            <span className="font-mono text-[11px] font-bold text-slate-700">
                              {settings.themeConfig?.accentColor || '#3b82f6'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Corner Radius Controls */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                          Border Radius
                        </label>
                        <span className="text-[10px] font-mono font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                          {settings.themeConfig?.buttonRadius || 'rounded-xl'}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[
                          { id: 'rounded-none', label: '0px' },
                          { id: 'rounded-md', label: '6px' },
                          { id: 'rounded-xl', label: '12px' },
                          { id: 'rounded-full', label: 'Pill' },
                        ].map((rad) => (
                          <button
                            key={rad.id}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({
                                ...prev,
                                themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonRadius: rad.id },
                              }))
                            }
                            className={`py-1.5 text-center text-xs font-bold rounded-lg border transition-all ${
                              (settings.themeConfig?.buttonRadius || 'rounded-xl') === rad.id
                                ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-500'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {rad.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Spacing & Padding Sliders */}
                    <div className="space-y-3 pt-2 border-t border-slate-100">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Layout Dimensions
                      </label>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-600">Base Font Scale</span>
                          <span className="text-xs font-mono font-bold text-blue-600 uppercase">
                            {settings.themeConfig?.baseFontSize || 'base'}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[
                            { id: 'sm', label: 'Compact' },
                            { id: 'base', label: 'Standard' },
                            { id: 'lg', label: 'Spacious' },
                          ].map((fs) => (
                            <button
                              key={fs.id}
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), baseFontSize: fs.id },
                                }))
                              }
                              className={`py-1.5 text-center text-xs font-bold rounded-lg border transition-all ${
                                (settings.themeConfig?.baseFontSize || 'base') === fs.id
                                  ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-500'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {fs.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================================= */}
                {/* 2. ADVANCED TAB CONTROLS (Visibility, Breakpoints, Reset)                 */}
                {/* ========================================================================= */}
                {inspectorTab === 'advanced' && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    <div className="space-y-2">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Visibility & Section State
                      </label>
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-bold text-slate-800">Display this section on website</p>
                            <p className="text-[10px] text-slate-500">Show or hide on published site</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleSectionEnabled(selectedSectionId)}
                            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                              sections.find((s) => s.id === selectedSectionId)?.enabled !== false
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {sections.find((s) => s.id === selectedSectionId)?.enabled !== false ? 'Enabled' : 'Hidden'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                        Section Management
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const idx = sections.findIndex((s) => s.id === selectedSectionId);
                            if (idx > 0) moveSection(idx, -1);
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <ArrowUp size={13} /> Move Up
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const idx = sections.findIndex((s) => s.id === selectedSectionId);
                            if (idx < sections.length - 1) moveSection(idx, 1);
                          }}
                          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                        >
                          <ArrowDown size={13} /> Move Down
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================================= */}
                {/* 3. CONTENT TAB CONTROLS (Block-Specific Properties)                       */}
                {/* ========================================================================= */}
                {inspectorTab === 'content' && (
                  <div className="space-y-4 animate-in fade-in duration-150">
                    {/* 1. HERO PROPERTIES */}
                    {selectedSectionId === 'hero' && (
                  <div className="space-y-3">
                    <Input
                      label="Main Headline"
                      value={settings.headline}
                      onChange={(e) => setSettings((prev) => ({ ...prev, headline: e.target.value }))}
                    />
                    <Textarea
                      label="Introduction Subtext"
                      rows={3}
                      value={settings.intro}
                      onChange={(e) => setSettings((prev) => ({ ...prev, intro: e.target.value }))}
                    />
                    <Input
                      label="Primary Button CTA"
                      value={settings.primaryAction}
                      onChange={(e) => setSettings((prev) => ({ ...prev, primaryAction: e.target.value }))}
                    />
                  </div>
                )}

                {/* 2. ACADEMIC CALENDAR & DATES INSPECTOR */}
                {selectedSectionId === 'calendar' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <CalendarDays size={16} />
                        <span className="text-xs font-extrabold">Academic Term Database Sync</span>
                      </div>
                      <p className="text-[11px] text-emerald-950 leading-relaxed">
                        This section automatically synchronizes term resumption dates, exams, and vacations from your School-OS Academics module.
                      </p>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard/academics')}
                          className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                        >
                          Configure Term Dates in Academics <ExternalLink size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. PUBLIC NOTICE BOARD & ANNOUNCEMENTS INSPECTOR */}
                {selectedSectionId === 'announcements' && (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 space-y-2">
                      <div className="flex items-center gap-2 text-blue-800">
                        <Megaphone size={16} />
                        <span className="text-xs font-extrabold">Announcements Sync</span>
                      </div>
                      <p className="text-[11px] text-blue-950 leading-relaxed">
                        Public announcements published in School-OS with audience set to "All" or "General" automatically render on this board.
                      </p>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => navigate('/dashboard/announcements')}
                          className="flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
                        >
                          Post Bulletins in Announcements <ExternalLink size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. PRINCIPAL'S WELCOME PROPERTIES */}
                {selectedSectionId === 'principal' && (
                  <div className="space-y-3">
                    <Input
                      label="Principal Full Name"
                      value={settings.principal?.name || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          principal: { ...prev.principal, name: e.target.value },
                        }))
                      }
                    />
                    <Input
                      label="Leadership Title"
                      value={settings.principal?.title || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          principal: { ...prev.principal, title: e.target.value },
                        }))
                      }
                    />
                    <Textarea
                      label="Principal's Welcome Quote"
                      rows={3}
                      value={settings.principal?.quote || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          principal: { ...prev.principal, quote: e.target.value },
                        }))
                      }
                    />
                    <Textarea
                      label="Leadership Bio & Background"
                      rows={3}
                      value={settings.principal?.bio || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          principal: { ...prev.principal, bio: e.target.value },
                        }))
                      }
                    />
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Principal Photo</label>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('principal');
                            setMediaPickerOpen(true);
                          }}
                          className="text-[10px] font-bold text-blue-600 hover:underline"
                        >
                          Choose from Media
                        </button>
                      </div>
                      <Input
                        value={settings.principal?.imageUrl || ''}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            principal: { ...prev.principal, imageUrl: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                )}

                {/* 5. FAQ ACCORDION PROPERTIES */}
                {selectedSectionId === 'faq' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Questions & Answers</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            faqs: [...(prev.faqs || []), { q: 'New Question?', a: 'Answer details here.' }],
                          }))
                        }
                        className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add FAQ
                      </button>
                    </div>

                    <div className="space-y-3">
                      {(settings.faqs || []).map((faqItem, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">FAQ #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  faqs: prev.faqs.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-slate-400 hover:text-red-600"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <Input
                            placeholder="Question"
                            value={faqItem.q}
                            onChange={(e) => {
                              const next = [...settings.faqs];
                              next[idx].q = e.target.value;
                              setSettings((prev) => ({ ...prev, faqs: next }));
                            }}
                            className="!mb-1"
                          />
                          <Textarea
                            placeholder="Answer"
                            rows={2}
                            value={faqItem.a}
                            onChange={(e) => {
                              const next = [...settings.faqs];
                              next[idx].a = e.target.value;
                              setSettings((prev) => ({ ...prev, faqs: next }));
                            }}
                            className="!mb-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. TESTIMONIALS PROPERTIES */}
                {selectedSectionId === 'testimonials' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Parent Reviews</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            testimonials: [
                              ...(prev.testimonials || []),
                              { name: 'Parent Name', role: 'Parent of Grade 1', comment: 'Great school!', rating: 5 },
                            ],
                          }))
                        }
                        className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add Review
                      </button>
                    </div>

                    <div className="space-y-3">
                      {(settings.testimonials || []).map((testItem, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">Review #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  testimonials: prev.testimonials.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-slate-400 hover:text-red-600"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <Input
                            placeholder="Parent Name"
                            value={testItem.name}
                            onChange={(e) => {
                              const next = [...settings.testimonials];
                              next[idx].name = e.target.value;
                              setSettings((prev) => ({ ...prev, testimonials: next }));
                            }}
                            className="!mb-1"
                          />
                          <Input
                            placeholder="Role e.g. Parent of Grade 4"
                            value={testItem.role}
                            onChange={(e) => {
                              const next = [...settings.testimonials];
                              next[idx].role = e.target.value;
                              setSettings((prev) => ({ ...prev, testimonials: next }));
                            }}
                            className="!mb-1"
                          />
                          <Textarea
                            placeholder="Testimonial Comment"
                            rows={2}
                            value={testItem.comment}
                            onChange={(e) => {
                              const next = [...settings.testimonials];
                              next[idx].comment = e.target.value;
                              setSettings((prev) => ({ ...prev, testimonials: next }));
                            }}
                            className="!mb-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 7. CONTACT PROPERTIES */}
                {selectedSectionId === 'contact' && (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600">
                      Contact information is automatically pulled from your school settings.
                    </p>
                    <Input
                      label="School Facebook Page"
                      value={settings.facebook}
                      onChange={(e) => setSettings((prev) => ({ ...prev, facebook: e.target.value }))}
                    />
                    <Input
                      label="School Instagram Handle"
                      value={settings.instagram}
                      onChange={(e) => setSettings((prev) => ({ ...prev, instagram: e.target.value }))}
                    />
                    <Input
                      label="School X / Twitter"
                      value={settings.x}
                      onChange={(e) => setSettings((prev) => ({ ...prev, x: e.target.value }))}
                    />
                  </div>
                )}

                {/* 8. STATS / KEY METRICS PROPERTIES */}
                {selectedSectionId === 'stats' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Key Metrics</span>
                      <button
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({
                            ...prev,
                            stats: [...(prev.stats || []), { label: 'New Metric', value: '100+' }],
                          }))
                        }
                        className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                      >
                        <Plus size={12} /> Add Metric
                      </button>
                    </div>

                    <div className="space-y-3">
                      {(settings.stats || []).map((statItem, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-700">Metric #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setSettings((prev) => ({
                                  ...prev,
                                  stats: prev.stats.filter((_, i) => i !== idx),
                                }))
                              }
                              className="text-slate-400 hover:text-red-600"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <Input
                            placeholder="Value (e.g. 99.4%, 1,200+, 25:1)"
                            value={statItem.value}
                            onChange={(e) => {
                              const next = [...(settings.stats || [])];
                              next[idx].value = e.target.value;
                              setSettings((prev) => ({ ...prev, stats: next }));
                            }}
                            className="!mb-1 font-bold"
                          />
                          <Input
                            placeholder="Label (e.g. Pass Rate, Students Enrolled)"
                            value={statItem.label}
                            onChange={(e) => {
                              const next = [...(settings.stats || [])];
                              next[idx].label = e.target.value;
                              setSettings((prev) => ({ ...prev, stats: next }));
                            }}
                            className="!mb-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 9. ACADEMICS PROPERTIES */}
                {selectedSectionId === 'academics' && (
                  <div className="space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Curricula & Programs</span>
                    <Input
                      label="Section Headline"
                      value={settings.academics?.title || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academics: { ...prev.academics, title: e.target.value },
                        }))
                      }
                    />
                    <Textarea
                      label="Section Subtitle"
                      rows={2}
                      value={settings.academics?.subtitle || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          academics: { ...prev.academics, subtitle: e.target.value },
                        }))
                      }
                    />

                    <div className="space-y-3 pt-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">Program Cards</span>
                      {(settings.academics?.programs || []).map((prog, idx) => (
                        <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                          <span className="text-[11px] font-bold text-slate-700">Program #{idx + 1}</span>
                          <Input
                            placeholder="Program Title"
                            value={prog.title || ''}
                            onChange={(e) => {
                              const next = [...(settings.academics?.programs || [])];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setSettings((prev) => ({
                                ...prev,
                                academics: { ...prev.academics, programs: next },
                              }));
                            }}
                            className="!mb-1 font-medium"
                          />
                          <Textarea
                            placeholder="Program summary or description..."
                            rows={2}
                            value={prog.description || ''}
                            onChange={(e) => {
                              const next = [...(settings.academics?.programs || [])];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setSettings((prev) => ({
                                ...prev,
                                academics: { ...prev.academics, programs: next },
                              }));
                            }}
                            className="!mb-0"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 10. ADMISSIONS PROPERTIES */}
                {selectedSectionId === 'admissions' && (
                  <div className="space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Admissions CTA Callout</span>
                    <Input
                      label="Badge Pill Tagline"
                      value={settings.admissions?.badge || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          admissions: { ...prev.admissions, badge: e.target.value },
                        }))
                      }
                    />
                    <Input
                      label="Main Headline"
                      value={settings.admissions?.title || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          admissions: { ...prev.admissions, title: e.target.value },
                        }))
                      }
                    />
                    <Textarea
                      label="Description / Terms Details"
                      rows={3}
                      value={settings.admissions?.description || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          admissions: { ...prev.admissions, description: e.target.value },
                        }))
                      }
                    />
                    <Input
                      label="Button Action Label"
                      value={settings.admissions?.buttonText || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          admissions: { ...prev.admissions, buttonText: e.target.value },
                        }))
                      }
                    />
                  </div>
                )}

                {/* 11. GALLERY PROPERTIES */}
                {selectedSectionId === 'gallery' && (
                  <div className="space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Campus Gallery Settings</span>
                    <Input
                      label="Gallery Section Title"
                      value={settings.gallery?.title || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          gallery: { ...prev.gallery, title: e.target.value },
                        }))
                      }
                    />
                    <Input
                      label="Gallery Subtitle"
                      value={settings.gallery?.subtitle || ''}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          gallery: { ...prev.gallery, subtitle: e.target.value },
                        }))
                      }
                    />
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Photo Library</span>
                        <span className="text-xs font-semibold text-blue-600">{media.length} files</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Photos added to your school library in the Media tab automatically populate this gallery grid.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 pt-1"
                      >
                        <Image size={13} /> Manage Photos in Media Tab →
                      </button>
                    </div>
                  </div>
                )}

                {/* 12. NEWS PROPERTIES */}
                {selectedSectionId === 'news' && (
                  <div className="space-y-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">School News & Updates</span>
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Published Articles</span>
                        <span className="text-xs font-semibold text-emerald-600">{posts.length} posts</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Your published articles appear dynamically in this feed, showing date, cover photo, and excerpts.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('posts')}
                        className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 pt-1"
                      >
                        <Newspaper size={13} /> Write or Manage Articles →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
        )}
      </div>

      {/* Visual Media Picker Modal */}
      {mediaPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-lg font-heading font-extrabold text-slate-900">Select Image from Media Library</h3>
                <p className="text-xs text-slate-500">Choose an image previously uploaded to your school library.</p>
              </div>
              <button
                type="button"
                onClick={() => setMediaPickerOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5">
              {media.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                  <Image className="mx-auto text-slate-400" size={32} />
                  <p className="mt-2 text-sm font-bold text-slate-700">No images uploaded yet</p>
                  <p className="text-xs text-slate-400">Upload images in the Media tab to select them here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {media.map((item) => (
                    <button
                      key={item._id}
                      type="button"
                      onClick={() => handleSelectMedia(item.publicUrl)}
                      className="group overflow-hidden rounded-xl border border-slate-200 text-left transition-all hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20"
                    >
                      <div className="aspect-video bg-slate-100 overflow-hidden">
                        <img src={item.publicUrl} alt={item.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                      </div>
                      <div className="p-2">
                        <p className="truncate text-xs font-bold text-slate-800">{item.name}</p>
                        <span className="text-[10px] text-blue-600 font-semibold uppercase">Use Image →</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setMediaPickerOpen(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* Inquiry Detail CRM Modal */}
      {selectedInquiryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-heading font-extrabold text-slate-900">{selectedInquiryModal.name}</h3>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    selectedInquiryModal.status === 'CONVERTED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : selectedInquiryModal.status === 'RESPONDED'
                        ? 'bg-blue-100 text-blue-800'
                        : selectedInquiryModal.status === 'ARCHIVED'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedInquiryModal.status || 'NEW'}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  Received on {new Date(selectedInquiryModal.createdAt).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiryModal(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              {/* Contact Information & Action Shortcuts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</span>
                  <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{selectedInquiryModal.email || 'None'}</p>
                  {selectedInquiryModal.email && (
                    <a
                      href={`mailto:${selectedInquiryModal.email}?subject=Regarding your inquiry at ${school?.name || 'our school'}`}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                    >
                      <Mail size={12} /> Send Email Response
                    </a>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</span>
                  <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{selectedInquiryModal.phone || 'None'}</p>
                  {selectedInquiryModal.phone && (
                    <a
                      href={`tel:${selectedInquiryModal.phone}`}
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline"
                    >
                      <Phone size={12} /> Call Prospect
                    </a>
                  )}
                </div>
              </div>

              {/* Inquiry Message */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Inquiry Message</label>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed min-h-[90px]">
                  {selectedInquiryModal.message || 'No message content provided.'}
                </div>
              </div>

              {/* Status Updater */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Update Lead Status</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'NEW', label: 'New Lead', color: 'border-amber-300 bg-amber-50 text-amber-900' },
                    { id: 'RESPONDED', label: 'Contacted', color: 'border-blue-300 bg-blue-50 text-blue-900' },
                    { id: 'CONVERTED', label: 'Enrolled / Won', color: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
                    { id: 'ARCHIVED', label: 'Archived', color: 'border-slate-300 bg-slate-50 text-slate-700' },
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        handleUpdateInquiryStatus(selectedInquiryModal._id, st.id);
                        setSelectedInquiryModal((prev) => ({ ...prev, status: st.id }));
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                        selectedInquiryModal.status === st.id
                          ? `${st.color} ring-2 ring-blue-500/30`
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <Button variant="outline" onClick={() => setSelectedInquiryModal(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
