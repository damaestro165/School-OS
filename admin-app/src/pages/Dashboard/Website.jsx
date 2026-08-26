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
  Smartphone,
  Sparkles,
  Star,
  Tablet,
  Trash2,
  Type,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  X,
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
  { id: 'sections', label: 'Sections', icon: LayoutGrid, desc: 'Reorder & customize page blocks' },
  { id: 'pages', label: 'Pages', icon: FileText, desc: 'Manage website subpages & slugs' },
  { id: 'theme', label: 'Theme & Brand', icon: Palette, desc: 'Colors, typography & logos' },
  { id: 'blog', label: 'Articles', icon: Newspaper, desc: 'School news & newsletters' },
  { id: 'media', label: 'Media Assets', icon: Image, desc: 'Photos & banners' },
  { id: 'inquiries', label: 'Inquiries CRM', icon: Inbox, desc: 'Parent leads & admission forms' },
  { id: 'seo', label: 'SEO & Social', icon: Search, desc: 'Google preview & social cards' },
];

const colorPalettes = [
  { name: 'Oxford Navy', primary: '#1e40af', secondary: '#3b82f6', bg: '#eff6ff' },
  { name: 'Emerald Academy', primary: '#047857', secondary: '#10b981', bg: '#ecfdf5' },
  { name: 'Royal Crimson', primary: '#881337', secondary: '#e11d48', bg: '#fff1f2' },
  { name: 'Midnight Indigo', primary: '#312e81', secondary: '#6366f1', bg: '#eef2ff' },
  { name: 'Regal Amber', primary: '#b45309', secondary: '#f59e0b', bg: '#fffbeb' },
  { name: 'Modern Slate', primary: '#334155', secondary: '#64748b', bg: '#f8fafc' },
];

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
  const [activeTab, setActiveTab] = useState('sections');
  const [selectedSectionId, setSelectedSectionId] = useState('hero');
  const [activePreviewPage, setActivePreviewPage] = useState('/');
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [viewMode, setViewMode] = useState('studio'); // 'studio' (3-column) | 'canvas-only' | 'editor-only'
  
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
  const [inquiryLoading, setInquiryLoading] = useState(false);

  // Media Picker Modal State
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState('post-featured'); // 'post-featured' | 'editor' | 'principal' | 'hero'

  // Page and Post editing drafts
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPostId, setEditingPostId] = useState(null);
  const [pageDraft, setPageDraft] = useState({ title: '', slug: '', summary: '', status: 'draft' });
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

  // Pages Actions
  const startEditPage = (page) => {
    setEditingPageId(page._id);
    setPageDraft({
      title: page.title,
      slug: page.slug,
      summary: page.summary || '',
      status: page.status || 'draft',
    });
  };

  const cancelEditPage = () => {
    setEditingPageId(null);
    setPageDraft({ title: '', slug: '', summary: '', status: 'draft' });
  };

  const savePage = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      if (editingPageId) {
        const res = await websiteService.savePage(editingPageId, { ...pageDraft, blocks: [] });
        setPages((current) => current.map((item) => (item._id === editingPageId ? res.data : item)).sort((a, b) => a.slug.localeCompare(b.slug)));
        toast({ variant: 'success', title: 'Page updated', description: 'The website page was updated.' });
        cancelEditPage();
      } else {
        const res = await websiteService.createPage({ ...pageDraft, blocks: [] });
        setPages((current) => [...current, res.data].sort((a, b) => a.slug.localeCompare(b.slug)));
        setPageDraft({ title: '', slug: '', summary: '', status: 'draft' });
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
    }
    setMediaPickerOpen(false);
  };

  // Filtered inquiries
  const filteredInquiries = useMemo(() => {
    if (inquiryFilter === 'all') return inquiries;
    return inquiries.filter((inquiry) => inquiry.status === inquiryFilter);
  }, [inquiries, inquiryFilter]);

  const previewData = useMemo(() => ({
    settings: { ...settings, school },
    pages,
    posts,
    media,
    sessions,
    announcements,
  }), [settings, school, pages, posts, media, sessions, announcements]);

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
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

        {/* Studio Center Controls: Device Frame Selector & Page Switcher */}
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
              title="Desktop View (100%)"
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

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'studio' ? 'canvas-only' : 'studio')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                viewMode === 'studio' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Toggle Studio 3-Zone vs Focus Canvas"
            >
              {viewMode === 'studio' ? <Columns size={14} /> : <Maximize2 size={14} />}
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
        {viewMode === 'studio' && (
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
                {/* 1. SECTIONS & BLOCK TREE */}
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

                {/* 2. PAGES */}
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
                      <Input
                        label="URL Slug"
                        value={pageDraft.slug}
                        placeholder="/admissions"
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
                      <Button type="submit" size="sm" fullWidth icon={editingPageId ? Save : Plus} loading={saving}>
                        {editingPageId ? 'Update Page' : 'Add Page'}
                      </Button>
                    </form>

                    <div className="space-y-1.5">
                      {pages.map((p) => (
                        <div key={p._id} className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white">
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-slate-800">{p.title}</span>
                              <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                            </div>
                            <span className="text-[10px] font-mono text-slate-400">{p.slug}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button type="button" onClick={() => startEditPage(p)} className="p-1 text-slate-400 hover:text-blue-600">
                              <Pencil size={13} />
                            </button>
                            {p.slug !== '/' && (
                              <button type="button" onClick={() => deletePage(p._id)} className="p-1 text-slate-400 hover:text-red-600">
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 3. THEME & BRANDING */}
                {activeTab === 'theme' && (
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">School Color Presets</label>
                      <div className="grid grid-cols-2 gap-2">
                        {colorPalettes.map((palette) => (
                          <button
                            key={palette.name}
                            type="button"
                            onClick={() => setSettings((prev) => ({ ...prev, primaryColor: palette.primary }))}
                            className={`flex items-center gap-2 rounded-xl border p-2 text-left transition-all ${
                              settings.primaryColor === palette.primary
                                ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <span className="h-5 w-5 rounded-lg shadow-inner" style={{ backgroundColor: palette.primary }} />
                            <span className="text-[11px] font-bold text-slate-800">{palette.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3 pt-2">
                      <Input
                        label="Custom Primary Color Hex"
                        value={settings.primaryColor || '#1e40af'}
                        onChange={(e) => setSettings((prev) => ({ ...prev, primaryColor: e.target.value }))}
                      />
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
                    <div className="flex flex-wrap gap-1">
                      {['all', 'new', 'contacted', 'enrolled', 'archived'].map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setInquiryFilter(status)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-bold capitalize transition-colors ${
                            inquiryFilter === status ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>

                    {filteredInquiries.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                        No inquiries in this folder
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredInquiries.map((inq) => (
                          <div key={inq._id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-900">{inq.name}</span>
                              <Badge variant={statusVariant(inq.status)}>{statusLabel(inq.status)}</Badge>
                            </div>
                            <p className="text-[11px] font-semibold text-slate-700">{inq.subject}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{inq.message}</p>
                            
                            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                              <div className="flex items-center gap-2">
                                <a href={`mailto:${inq.email}`} className="text-blue-600 hover:text-blue-800" title="Send Email">
                                  <Mail size={13} />
                                </a>
                                {inq.phone && (
                                  <a href={`tel:${inq.phone}`} className="text-slate-600 hover:text-slate-900" title="Call">
                                    <Phone size={13} />
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => convertInquiryToStudent(inq)}
                                  className="flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100"
                                  title="Convert to Enrolled Student in School-OS"
                                >
                                  <UserPlus size={11} /> Enroll
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInquiry(inq._id)}
                                  className="text-slate-400 hover:text-red-600 p-0.5"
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
        {/* ZONE 2: CENTER LIVE CANVAS (Interactive Viewport Preview) - 6 Columns     */}
        {/* ========================================================================= */}
        <main className={viewMode === 'studio' ? 'xl:col-span-6' : 'xl:col-span-9'}>
          <div className="sticky top-4 rounded-2xl border border-slate-200 bg-slate-900/5 p-3 shadow-inner">
            {/* Viewport Frame Header Mockup */}
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-extrabold text-slate-800">Interactive Canvas View</span>
              </div>
              <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                <span>{previewDevice === 'mobile' ? '375 × 812' : previewDevice === 'tablet' ? '768 × 1024' : '100% Fluid'}</span>
              </div>
            </div>

            {/* Device Canvas Frame */}
            <div className="flex justify-center overflow-x-auto p-1">
              <div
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
                    setActiveTab('sections');
                  }}
                />
              </div>
            </div>
          </div>
        </main>

        {/* ========================================================================= */}
        {/* ZONE 3: RIGHT INSPECTOR PANEL (Dynamic Block Properties) - 3 Columns      */}
        {/* ========================================================================= */}
        {viewMode === 'studio' && (
          <aside className="xl:col-span-3 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-3.5 bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <Sliders size={16} className="text-blue-600" />
                  <h3 className="text-xs font-heading font-extrabold text-slate-900 uppercase tracking-wider">
                    Block Inspector
                  </h3>
                </div>
                <span className="text-[10px] font-mono font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                  {selectedSectionId}
                </span>
              </div>

              <div className="p-4 max-h-[calc(100vh-250px)] overflow-y-auto space-y-4">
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

                {['stats', 'academics', 'admissions', 'gallery', 'news'].includes(selectedSectionId) && (
                  <div className="rounded-xl bg-blue-50/50 p-4 border border-blue-100 space-y-2 text-center">
                    <Sparkles className="mx-auto text-blue-600" size={24} />
                    <h4 className="text-xs font-bold text-blue-950">Dynamic School Data Block</h4>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      This block automatically formats content based on your active academic terms, photo gallery, and published school posts.
                    </p>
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
    </div>
  );
}
