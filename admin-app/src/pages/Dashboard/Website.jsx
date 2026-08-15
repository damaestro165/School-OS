import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import {
  Bold,
  CheckCircle2,
  Clock,
  Columns,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Heading2,
  Image,
  Inbox,
  Italic,
  LayoutTemplate,
  Link,
  List,
  Mail,
  Maximize2,
  Minimize2,
  Monitor,
  Newspaper,
  Palette,
  Pencil,
  Phone,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Input, { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { websiteService } from '../../services';
import useAuthStore from '../../store/authStore';
import PublicWebsite from '../PublicWebsite';

const tabs = [
  { id: 'overview', label: 'Overview', icon: Globe },
  { id: 'inquiries', label: 'Inquiries & Leads', icon: Inbox },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'media', label: 'Images', icon: Image },
  { id: 'blog', label: 'Blogs and Articles', icon: Newspaper },
  { id: 'contact', label: 'Contact and SEO', icon: Search },
];

const templates = [
  { id: 'classic', name: 'Classic School', description: 'Formal layout for established schools.', tone: 'Traditional' },
  { id: 'modern', name: 'Modern Campus', description: 'Clean image-led layout for admissions and events.', tone: 'Modern' },
  { id: 'community', name: 'Community Hub', description: 'Warm layout centered on news and student life.', tone: 'Community' },
];

const defaultSettings = {
  templateId: 'modern',
  isPublished: true,
  headline: 'Welcome to our school',
  intro: 'A complete school website managed directly from the admin portal.',
  primaryAction: 'Apply for admission',
  announcement: 'Admissions are open for the new academic session.',
  facebook: '',
  instagram: '',
  x: '',
  metaTitle: 'School Website',
  metaDescription: 'Official website for school news, admissions, academics, events, and parent updates.',
};

const defaultPages = [
  { _id: 'home', title: 'Home', slug: '/', status: 'published', updatedAt: new Date().toISOString() },
  { _id: 'about', title: 'About Us', slug: '/about', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'academics', title: 'Academics', slug: '/academics', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'admissions', title: 'Admissions', slug: '/admissions', status: 'draft', updatedAt: new Date().toISOString() },
  { _id: 'contact', title: 'Contact', slug: '/contact', status: 'published', updatedAt: new Date().toISOString() },
];

const initialPosts = [
  { _id: 'p1', title: 'Welcome to the new term', category: 'News', status: 'draft', createdAt: new Date().toISOString() },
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
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-2">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              onClick={tool.action}
              className={`rounded-md p-2 transition-colors ${tool.active ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
            >
              <Icon size={16} />
            </button>
          );
        })}
      </div>
      <EditorContent editor={editor} className="prose prose-sm max-w-none p-4 [&_.ProseMirror]:min-h-40 [&_.ProseMirror]:outline-none" />
    </div>
  );
}

export default function Website() {
  const school = useAuthStore((state) => state.school);
  const fileInputRef = useRef(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [settings, setSettings] = useState(null);
  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([]);
  const [media, setMedia] = useState([]);

  // Split View & Device Preview State
  const [splitView, setSplitView] = useState(true);
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'tablet' | 'mobile'
  const [previewKey, setPreviewKey] = useState(0);

  // Inquiries State
  const [inquiries, setInquiries] = useState([]);
  const [inquiryFilter, setInquiryFilter] = useState('all');
  const [inquiryLoading, setInquiryLoading] = useState(false);

  // Media Picker Modal State
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState('post-featured'); // 'post-featured' | 'editor'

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
    setSettings(data.settings || { ...defaultSettings, headline: school?.name ? `Welcome to ${school.name}` : defaultSettings.headline });
    setPages(data.pages && data.pages.length ? data.pages : defaultPages);
    setPosts(data.posts && data.posts.length ? data.posts : initialPosts);
    setMedia(data.media || []);
    loadInquiries();
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await loadWebsite();
      } catch (_err) {
        setSettings({ ...defaultSettings, headline: school?.name ? `Welcome to ${school.name}` : defaultSettings.headline });
        setPages(defaultPages);
        setPosts(initialPosts);
        setMedia([]);
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, [school?.name]);

  const saveSettings = async (payload = settings) => {
    try {
      setSaving(true);
      const res = await websiteService.updateSettings(payload);
      setSettings(res.data);
      toast({ variant: 'success', title: 'Website saved', description: 'Website settings were updated.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Save failed', description: err.response?.data?.error || 'Website settings could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  const selectTemplate = async (templateId) => {
    const next = { ...settings, templateId };
    setSettings(next);
    await saveSettings(next);
  };

  const togglePublished = async () => {
    await saveSettings({ ...settings, isPublished: !settings.isPublished });
  };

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

  const updatePageStatus = async (page) => {
    const nextStatus = page.status === 'published' ? 'draft' : 'published';
    try {
      const res = await websiteService.savePage(page._id, { ...page, status: nextStatus });
      setPages((current) => current.map((item) => (item._id === page._id ? res.data : item)));
    } catch (err) {
      toast({ variant: 'destructive', title: 'Status update failed', description: err.response?.data?.error || 'The page status could not be updated.' });
    }
  };

  const deletePage = async (pageId) => {
    try {
      await websiteService.deletePage(pageId);
      setPages((current) => current.filter((item) => item._id !== pageId));
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err.response?.data?.error || 'The page could not be deleted.' });
    }
  };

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

  const updatePostStatus = async (post) => {
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    try {
      const res = await websiteService.updatePost(post._id, { ...post, status: nextStatus });
      setPosts((current) => current.map((item) => (item._id === post._id ? res.data : item)));
    } catch (err) {
      toast({ variant: 'destructive', title: 'Status update failed', description: err.response?.data?.error || 'The article status could not be updated.' });
    }
  };

  const deletePost = async (postId) => {
    try {
      await websiteService.deletePost(postId);
      setPosts((current) => current.filter((item) => item._id !== postId));
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err.response?.data?.error || 'The article could not be deleted.' });
    }
  };

  const uploadFiles = async (files) => {
    const file = files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', 'gallery');
      form.append('altText', file.name.replace(/\.[^.]+$/, ''));
      const res = await websiteService.uploadMedia(form);
      setMedia((current) => [res.data, ...current]);
      toast({ variant: 'success', title: 'Image uploaded', description: 'The image is now available in the media library.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Upload failed', description: err.response?.data?.error || 'The image could not be uploaded.' });
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      const res = await websiteService.updateInquiryStatus(id, status);
      setInquiries((current) => current.map((item) => (item._id === id ? res.data : item)));
      toast({ variant: 'success', title: 'Inquiry updated', description: `Inquiry status changed to ${status}` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Update failed', description: err.response?.data?.error || 'Could not update inquiry status.' });
    }
  };

  const handleDeleteInquiry = async (id) => {
    try {
      await websiteService.deleteInquiry(id);
      setInquiries((current) => current.filter((item) => item._id !== id));
      toast({ variant: 'success', title: 'Inquiry deleted', description: 'The inquiry was removed.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: err.response?.data?.error || 'Could not delete inquiry.' });
    }
  };

  const handleSelectMedia = (url) => {
    if (mediaPickerTarget === 'post-featured') {
      setPostDraft((prev) => ({ ...prev, featuredImageUrl: url }));
    } else if (mediaPickerTarget === 'editor') {
      editor?.chain().focus().setImage({ src: url }).run();
    }
    setMediaPickerOpen(false);
    toast({ variant: 'success', title: 'Image selected', description: 'Image applied successfully.' });
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading website...</div>;
  if (!settings) return <div className="p-8 text-center text-slate-500">Website settings are not available.</div>;

  const selectedTemplateData = templates.find((item) => item.id === settings.templateId) || templates[1];

  const filteredInquiries = inquiries.filter((inq) => {
    if (inquiryFilter === 'all') return true;
    return inq.status === inquiryFilter;
  });

  const previewData = {
    settings: { ...settings, school },
    pages,
    posts,
    media,
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-500">
      {/* Top Header Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Website Studio <Globe className="text-blue-500" size={24} />
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">Edit content, design templates, and manage prospective parent inquiries.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Split Screen Mode Switcher */}
          <div className="flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setSplitView(true)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                splitView ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Split View: Editor + Live Preview"
            >
              <Columns size={14} /> Side-by-Side Customizer
            </button>
            <button
              type="button"
              onClick={() => setSplitView(false)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                !splitView ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
              title="Full Width Editor"
            >
              <Maximize2 size={14} /> Full Width
            </button>
          </div>

          <Button variant="outline" size="sm" icon={ExternalLink} onClick={openWebsitePreview}>
            Open Live Site
          </Button>
          <Button size="sm" icon={Save} loading={saving} onClick={() => saveSettings()}>
            Save Draft
          </Button>
        </div>
      </div>

      {/* Main Studio Area */}
      <div className={`grid gap-5 ${splitView ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Left Side: Editor Workspace */}
        <div className={splitView ? 'xl:col-span-5 2xl:col-span-5' : 'w-full'}>
          <section className="card overflow-hidden">
            {/* Tabs Header */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 p-2.5 bg-slate-50/50">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                      isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                    }`}
                  >
                    <Icon size={14} />
                    {tab.label}
                    {tab.id === 'inquiries' && inquiries.length > 0 ? (
                      <span className={`ml-1 rounded-full px-1.5 py-0.2 text-[10px] font-black ${isActive ? 'bg-white text-blue-700' : 'bg-blue-100 text-blue-700'}`}>
                        {inquiries.filter((i) => i.status === 'new').length || inquiries.length}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Tab Panes */}
            <div className="p-4 sm:p-5 max-h-[calc(100vh-210px)] overflow-y-auto">
              {activeTab === 'overview' ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Site Status</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{settings.isPublished ? 'Live' : 'Unpublished'}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Active Theme</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{selectedTemplateData.name}</p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 col-span-2 sm:col-span-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Content</p>
                      <p className="mt-1 text-sm font-bold text-slate-900">{pages.length} pages, {posts.length} posts</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 p-4">
                    <h2 className="text-base font-heading font-extrabold text-slate-900">Homepage Hero Section</h2>
                    <div className="mt-3 space-y-3">
                      <Input label="Headline" value={settings.headline} onChange={(event) => setSettings((current) => ({ ...current, headline: event.target.value }))} />
                      <Input label="Primary Button Text" value={settings.primaryAction} onChange={(event) => setSettings((current) => ({ ...current, primaryAction: event.target.value }))} />
                      <Textarea label="Introduction Text" rows={3} value={settings.intro} onChange={(event) => setSettings((current) => ({ ...current, intro: event.target.value }))} />
                      <Input label="Top Announcement Bar" value={settings.announcement} placeholder="e.g. Admissions now open for 2026/2027" onChange={(event) => setSettings((current) => ({ ...current, announcement: event.target.value }))} />
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-heading font-extrabold text-slate-900">Publishing State</h2>
                        <p className="text-xs text-slate-500">Toggle public visitor access.</p>
                      </div>
                      <Badge variant={settings.isPublished ? 'success' : 'warning'}>{settings.isPublished ? 'Live' : 'Draft'}</Badge>
                    </div>
                    <Button fullWidth size="sm" className="mt-3" variant={settings.isPublished ? 'outline' : 'primary'} onClick={togglePublished}>
                      {settings.isPublished ? 'Unpublish Website' : 'Publish Website'}
                    </Button>
                  </div>
                </div>
              ) : null}

              {activeTab === 'inquiries' ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-heading font-extrabold text-slate-900">Inquiries & Leads</h2>
                    <div className="flex flex-wrap gap-1">
                      {['all', 'new', 'contacted', 'enrolled', 'archived'].map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setInquiryFilter(status)}
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold capitalize transition-colors ${
                            inquiryFilter === status ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>

                  {inquiryLoading ? (
                    <p className="p-8 text-center text-xs text-slate-500">Loading inquiries...</p>
                  ) : filteredInquiries.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
                      <Inbox className="mx-auto text-slate-400" size={28} />
                      <p className="mt-2 text-xs font-bold text-slate-700">No inquiries found</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                      {filteredInquiries.map((inquiry) => (
                        <div key={inquiry._id} className="p-3.5 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 text-sm">{inquiry.name}</span>
                            <Badge variant={statusVariant(inquiry.status)}>{statusLabel(inquiry.status)}</Badge>
                          </div>
                          <div className="flex flex-wrap gap-3 text-xs text-slate-600">
                            <a href={`mailto:${inquiry.email}`} className="text-blue-600 hover:underline flex items-center gap-1">
                              <Mail size={12} /> {inquiry.email}
                            </a>
                            {inquiry.phone ? (
                              <a href={`tel:${inquiry.phone}`} className="text-slate-700 hover:underline flex items-center gap-1">
                                <Phone size={12} /> {inquiry.phone}
                              </a>
                            ) : null}
                          </div>
                          <p className="font-semibold text-slate-800 text-xs">{inquiry.subject}</p>
                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">{inquiry.message}</p>
                          <div className="flex items-center justify-between pt-1 border-t border-slate-50">
                            <span className="text-[10px] text-slate-400">{new Date(inquiry.createdAt).toLocaleDateString()}</span>
                            <div className="flex items-center gap-1.5">
                              <select
                                value={inquiry.status}
                                onChange={(e) => handleUpdateInquiryStatus(inquiry._id, e.target.value)}
                                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-bold text-slate-700"
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="enrolled">Enrolled</option>
                                <option value="archived">Archived</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inquiry._id)}
                                className="rounded p-1 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              {activeTab === 'templates' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-heading font-extrabold text-slate-900">Select Template</h2>
                    <Palette className="text-blue-500" size={18} />
                  </div>
                  <div className="space-y-3">
                    {templates.map((template) => {
                      const isSelected = settings.templateId === template.id;
                      return (
                        <button
                          key={template.id}
                          type="button"
                          onClick={() => selectTemplate(template.id)}
                          className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                            isSelected ? 'border-blue-500 bg-blue-50/50 shadow-sm ring-2 ring-blue-500/20' : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-heading font-extrabold text-slate-900 text-sm">{template.name}</span>
                            {isSelected ? <CheckCircle2 size={16} className="text-blue-600" /> : null}
                          </div>
                          <p className="mt-1 text-xs text-slate-600">{template.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {activeTab === 'pages' ? (
                <div className="space-y-5">
                  <form onSubmit={savePage} className="rounded-xl border border-slate-100 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="text-sm font-heading font-extrabold text-slate-900">{editingPageId ? 'Edit Page' : 'New Subpage'}</h2>
                      {editingPageId ? (
                        <button type="button" onClick={cancelEditPage} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                          Cancel
                        </button>
                      ) : null}
                    </div>
                    <div className="space-y-3">
                      <Input label="Page Title" value={pageDraft.title} onChange={(e) => setPageDraft((prev) => ({ ...prev, title: e.target.value }))} required />
                      <Input label="URL Slug" value={pageDraft.slug} placeholder="/academics" onChange={(e) => setPageDraft((prev) => ({ ...prev, slug: e.target.value }))} required />
                      <Textarea label="Summary" rows={2} value={pageDraft.summary} onChange={(e) => setPageDraft((prev) => ({ ...prev, summary: e.target.value }))} />
                      <Select label="Status" value={pageDraft.status} onChange={(e) => setPageDraft((prev) => ({ ...prev, status: e.target.value }))}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </Select>
                    </div>
                    <Button type="submit" size="sm" className="mt-3" icon={editingPageId ? Save : Plus} loading={saving}>
                      {editingPageId ? 'Update Page' : 'Create Page'}
                    </Button>
                  </form>

                  <div className="space-y-2">
                    {pages.map((page) => (
                      <div key={page._id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-white">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-xs">{page.title}</span>
                            <Badge variant={statusVariant(page.status)}>{statusLabel(page.status)}</Badge>
                          </div>
                          <span className="text-[11px] text-slate-400">{page.slug}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => startEditPage(page)} className="rounded p-1 text-slate-400 hover:text-blue-600" title="Edit">
                            <Pencil size={14} />
                          </button>
                          <button type="button" onClick={() => deletePage(page._id)} className="rounded p-1 text-slate-400 hover:text-red-600" title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeTab === 'media' ? (
                <div className="space-y-4">
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadFiles(e.target.files)} />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center hover:border-blue-300 transition-colors"
                  >
                    <Upload className="mx-auto text-blue-500" size={24} />
                    <p className="mt-2 text-xs font-bold text-slate-800">{uploading ? 'Uploading...' : 'Upload Image'}</p>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    {media.map((item) => (
                      <div key={item._id} className="overflow-hidden rounded-lg border border-slate-100">
                        <div className="aspect-video bg-slate-100">
                          <img src={item.publicUrl} alt={item.name} className="h-full w-full object-cover" />
                        </div>
                        <p className="p-1.5 truncate text-[10px] font-bold text-slate-800">{item.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeTab === 'blog' ? (
                <div className="space-y-4">
                  <form onSubmit={savePost} className="rounded-xl border border-slate-100 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-heading font-extrabold text-slate-900">{editingPostId ? 'Edit Article' : 'New Article'}</h2>
                      {editingPostId ? (
                        <button type="button" onClick={cancelEditPost} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
                          Cancel
                        </button>
                      ) : null}
                    </div>
                    <Input label="Title" value={postDraft.title} onChange={(e) => setPostDraft((prev) => ({ ...prev, title: e.target.value }))} required />
                    <div className="grid grid-cols-2 gap-2">
                      <Input label="Slug" value={postDraft.slug} placeholder="term-update" onChange={(e) => setPostDraft((prev) => ({ ...prev, slug: e.target.value }))} />
                      <Select label="Status" value={postDraft.status} onChange={(e) => setPostDraft((prev) => ({ ...prev, status: e.target.value }))}>
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </Select>
                    </div>
                    <Input label="Category" value={postDraft.category} onChange={(e) => setPostDraft((prev) => ({ ...prev, category: e.target.value }))} />
                    
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-bold uppercase text-slate-500">Featured Image URL</label>
                        <button
                          type="button"
                          onClick={() => {
                            setMediaPickerTarget('post-featured');
                            setMediaPickerOpen(true);
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:underline"
                        >
                          Media Library
                        </button>
                      </div>
                      <Input value={postDraft.featuredImageUrl} onChange={(e) => setPostDraft((prev) => ({ ...prev, featuredImageUrl: e.target.value }))} />
                    </div>

                    <Textarea label="Excerpt" rows={2} value={postDraft.excerpt} onChange={(e) => setPostDraft((prev) => ({ ...prev, excerpt: e.target.value }))} />
                    <RichTextEditor
                      editor={editor}
                      onOpenMediaPicker={() => {
                        setMediaPickerTarget('editor');
                        setMediaPickerOpen(true);
                      }}
                    />
                    <Button type="submit" size="sm" icon={editingPostId ? Save : Plus} loading={saving}>
                      {editingPostId ? 'Update Article' : 'Add Article'}
                    </Button>
                  </form>

                  <div className="space-y-2">
                    {posts.map((post) => (
                      <div key={post._id} className="flex items-center justify-between p-3 rounded-lg border border-slate-100 bg-white">
                        <div>
                          <p className="font-bold text-slate-900 text-xs">{post.title}</p>
                          <span className="text-[10px] text-slate-400">{post.category}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={() => startEditPost(post)} className="rounded p-1 text-slate-400 hover:text-blue-600">
                            <Pencil size={14} />
                          </button>
                          <button type="button" onClick={() => deletePost(post._id)} className="rounded p-1 text-slate-400 hover:text-red-600">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeTab === 'contact' ? (
                <div className="space-y-4">
                  <Input label="Facebook" value={settings.facebook} onChange={(e) => setSettings((prev) => ({ ...prev, facebook: e.target.value }))} />
                  <Input label="Instagram" value={settings.instagram} onChange={(e) => setSettings((prev) => ({ ...prev, instagram: e.target.value }))} />
                  <Input label="X / Twitter" value={settings.x} onChange={(e) => setSettings((prev) => ({ ...prev, x: e.target.value }))} />
                  <Input label="Meta Title" value={settings.metaTitle} onChange={(e) => setSettings((prev) => ({ ...prev, metaTitle: e.target.value }))} />
                  <Textarea label="Meta Description" rows={3} value={settings.metaDescription} onChange={(e) => setSettings((prev) => ({ ...prev, metaDescription: e.target.value }))} />
                </div>
              ) : null}
            </div>
          </section>
        </div>

        {/* Right Side: Real-Time Live Preview Panel */}
        {splitView ? (
          <div className="xl:col-span-7 2xl:col-span-7">
            <div className="sticky top-4 rounded-2xl border border-slate-200 bg-slate-900/5 p-3.5 shadow-sm backdrop-blur-sm">
              {/* Preview Controls Bar */}
              <div className="mb-3 flex items-center justify-between rounded-xl bg-white p-2.5 shadow-sm border border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-extrabold text-slate-800">Live Customizer Preview</span>
                </div>

                {/* Device Viewport Selector */}
                <div className="flex items-center rounded-lg bg-slate-100 p-1 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={`rounded-md p-1.5 transition-colors ${previewDevice === 'desktop' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    title="Desktop Preview"
                  >
                    <Monitor size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('tablet')}
                    className={`rounded-md p-1.5 transition-colors ${previewDevice === 'tablet' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    title="Tablet Preview"
                  >
                    <Tablet size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={`rounded-md p-1.5 transition-colors ${previewDevice === 'mobile' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                    title="Mobile Screen Preview"
                  >
                    <Smartphone size={15} />
                  </button>
                </div>
              </div>

              {/* Responsive Device Canvas Wrapper */}
              <div className="flex justify-center overflow-x-auto p-1">
                <div
                  key={previewKey}
                  className={`transition-all duration-300 overflow-y-auto max-h-[calc(100vh-230px)] shadow-2xl ${
                    previewDevice === 'mobile'
                      ? 'w-[375px] rounded-[36px] border-[10px] border-slate-900 bg-white ring-4 ring-slate-800/20'
                      : previewDevice === 'tablet'
                        ? 'w-[768px] rounded-2xl border-[6px] border-slate-800 bg-white shadow-xl'
                        : 'w-full rounded-xl border border-slate-200 bg-white'
                  }`}
                >
                  {/* Mobile Top Notch Mockup */}
                  {previewDevice === 'mobile' ? (
                    <div className="sticky top-0 z-50 flex h-6 w-full items-center justify-between bg-slate-900 px-6 text-[10px] text-white">
                      <span>9:41</span>
                      <div className="h-3 w-20 rounded-full bg-slate-800" />
                      <span>100%</span>
                    </div>
                  ) : null}

                  {/* Render Embedded Live Public Website */}
                  <PublicWebsite data={previewData} embedded={true} schoolHint={school?.subdomain || school?.customDomain || ''} />
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* Visual Media Picker Modal */}
      {mediaPickerOpen ? (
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
      ) : null}
    </div>
  );
}
