import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import {
  Bold,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Heading2,
  Image,
  Italic,
  LayoutTemplate,
  Link,
  List,
  Monitor,
  Newspaper,
  Palette,
  Plus,
  Quote,
  Save,
  Search,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
} from 'lucide-react';
import Input, { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { toast } from '../../hooks/use-toast';
import { websiteService } from '../../services';
import useAuthStore from '../../store/authStore';
import PublicWebsite from '../PublicWebsite';

const tabs = [
  { id: 'overview', label: 'Overview', icon: Globe },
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
const previewSizes = {
  desktop: 'max-w-6xl',
  tablet: 'max-w-3xl',
  mobile: 'max-w-sm',
};

function statusVariant(status) {
  return status === 'published' ? 'success' : 'warning';
}

function statusLabel(status) {
  return status === 'published' ? 'Published' : 'Draft';
}

function RichTextEditor({ editor }) {
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt('Enter link URL');
    if (!url) return;
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addImage = () => {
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
    { label: 'Image', icon: Image, active: false, action: addImage },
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [settings, setSettings] = useState(null);
  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([]);
  const [media, setMedia] = useState([]);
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

  const loadWebsite = async () => {
    const res = await websiteService.getSettings();
    const data = res.data || {};
    setSettings(data.settings || { ...defaultSettings, headline: school?.name ? `Welcome to ${school.name}` : defaultSettings.headline });
    setPages(data.pages && data.pages.length ? data.pages : defaultPages);
    setPosts(data.posts && data.posts.length ? data.posts : initialPosts);
    setMedia(data.media || []);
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

  const savePage = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const res = await websiteService.createPage({ ...pageDraft, blocks: [] });
      setPages((current) => [...current, res.data].sort((a, b) => a.slug.localeCompare(b.slug)));
      setPageDraft({ title: '', slug: '', summary: '', status: 'draft' });
      toast({ variant: 'success', title: 'Page saved', description: 'The website page was created.' });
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

  const savePost = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = {
        ...postDraft,
        content: editor?.getJSON() || postDraft.content,
        contentHtml: editor?.getHTML() || postDraft.contentHtml,
      };
      const res = await websiteService.createPost(payload);
      setPosts((current) => [res.data, ...current]);
      setPostDraft({ title: '', slug: '', category: 'News', excerpt: '', featuredImageUrl: '', status: 'draft', content: emptyEditorDoc, contentHtml: '' });
      editor?.commands.setContent(emptyEditorDoc);
      toast({ variant: 'success', title: 'Article saved', description: 'The article was added to the website.' });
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

  if (loading) return <div className="p-8 text-center text-slate-500">Loading website...</div>;
  if (!settings) return <div className="p-8 text-center text-slate-500">Website settings are not available.</div>;

  const selectedTemplateData = templates.find((item) => item.id === settings.templateId) || templates[1];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Website <Globe className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">Manage the public school website: templates, pages, images, blog posts, contact details, and publishing status.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" icon={ExternalLink} onClick={() => setPreviewOpen(true)}>Preview</Button>
          <Button icon={Save} loading={saving} onClick={() => saveSettings()}>Save Draft</Button>
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex gap-2 overflow-x-auto border-b border-slate-100 p-3">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}>
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {activeTab === 'overview' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_0.8fr]">
              <div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">Status</p>
                    <p className="mt-2 font-bold text-slate-900">{settings.isPublished ? 'Live' : 'Unpublished'}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">Template</p>
                    <p className="mt-2 font-bold text-slate-900">{selectedTemplateData.name}</p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <p className="text-xs font-bold uppercase text-slate-400">Content</p>
                    <p className="mt-2 font-bold text-slate-900">{pages.length} pages, {posts.length} articles</p>
                  </div>
                </div>
                <div className="mt-6 rounded-xl border border-slate-100 p-5">
                  <h2 className="text-lg font-heading font-extrabold text-slate-900">Homepage Content</h2>
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input label="Headline" value={settings.headline} onChange={(event) => setSettings((current) => ({ ...current, headline: event.target.value }))} />
                    <Input label="Primary Button" value={settings.primaryAction} onChange={(event) => setSettings((current) => ({ ...current, primaryAction: event.target.value }))} />
                  </div>
                  <Textarea label="Intro Text" rows={4} value={settings.intro} onChange={(event) => setSettings((current) => ({ ...current, intro: event.target.value }))} />
                  <Input label="Announcement Bar" value={settings.announcement} onChange={(event) => setSettings((current) => ({ ...current, announcement: event.target.value }))} />
                </div>
              </div>
              <aside className="rounded-xl border border-slate-100 bg-slate-50 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-heading font-extrabold text-slate-900">Publishing</h2>
                    <p className="mt-1 text-sm text-slate-500">Control whether families can access the public website.</p>
                  </div>
                  <Badge variant={settings.isPublished ? 'success' : 'warning'}>{settings.isPublished ? 'Published' : 'Draft'}</Badge>
                </div>
                <div className="mt-5 rounded-lg bg-white p-4">
                  <p className="text-xs font-bold uppercase text-slate-400">Live URL</p>
                  <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-blue-700">
                    <Link size={16} />
                    <span className="break-all">{liveUrl}</span>
                  </div>
                </div>
                <Button fullWidth className="mt-5" variant={settings.isPublished ? 'outline' : 'primary'} onClick={togglePublished}>
                  {settings.isPublished ? 'Unpublish' : 'Publish'}
                </Button>
              </aside>
            </div>
          ) : null}

          {activeTab === 'templates' ? (
            <div>
              <div className="mb-5 flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-heading font-extrabold text-slate-900">Choose Website Template</h2>
                  <p className="mt-1 text-sm text-slate-500">Switch the website structure without losing page content.</p>
                </div>
                <Palette className="text-blue-500" size={22} />
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {templates.map((template) => {
                  const isSelected = settings.templateId === template.id;
                  const previewGradients = {
                    classic: 'from-amber-900 via-amber-950 to-stone-900 border-amber-300',
                    modern: 'from-slate-900 via-blue-950 to-indigo-950 border-blue-300',
                    community: 'from-teal-800 via-teal-900 to-emerald-950 border-teal-300',
                  };
                  return (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => selectTemplate(template.id)}
                      className={`group relative text-left rounded-2xl border p-5 transition-all ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/60 shadow-md ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-heading font-extrabold text-slate-900">{template.name}</p>
                          <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                            {template.tone}
                          </span>
                        </div>
                        {isSelected ? (
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white shadow-sm">
                            <CheckCircle2 size={18} />
                          </div>
                        ) : null}
                      </div>

                      {/* Visual Template Preview Banner */}
                      <div className={`mt-4 aspect-[16/9] overflow-hidden rounded-xl border bg-gradient-to-br p-3 shadow-inner ${previewGradients[template.id]}`}>
                        <div className="h-2 w-1/3 rounded-full bg-white/30" />
                        <div className="mt-3 space-y-1.5">
                          <div className="h-3 w-3/4 rounded-md bg-white/90" />
                          <div className="h-2 w-1/2 rounded-md bg-white/40" />
                        </div>
                        <div className="mt-4 flex gap-2">
                          <div className="h-5 w-14 rounded-md bg-white/20" />
                          <div className="h-5 w-10 rounded-md bg-white/10" />
                        </div>
                      </div>

                      <p className="mt-4 text-xs leading-relaxed text-slate-600">{template.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {activeTab === 'pages' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.75fr_1fr]">
              <form onSubmit={savePage} className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">New Page</h2>
                <div className="mt-4">
                  <Input label="Title" value={pageDraft.title} onChange={(event) => setPageDraft((current) => ({ ...current, title: event.target.value }))} required />
                  <Input label="Slug" value={pageDraft.slug} placeholder="/admissions" onChange={(event) => setPageDraft((current) => ({ ...current, slug: event.target.value }))} required />
                  <Textarea label="Summary" value={pageDraft.summary} onChange={(event) => setPageDraft((current) => ({ ...current, summary: event.target.value }))} />
                  <Select label="Status" value={pageDraft.status} onChange={(event) => setPageDraft((current) => ({ ...current, status: event.target.value }))}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </Select>
                </div>
                <Button type="submit" icon={Plus} loading={saving}>Create Page</Button>
              </form>
              <section className="rounded-xl border border-slate-100">
                {pages.map((page) => (
                  <div key={page._id} className="flex flex-col gap-3 border-b border-slate-100 p-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-900">{page.title}</p>
                        <Badge variant={statusVariant(page.status)}>{statusLabel(page.status)}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{page.slug} - {page.summary || 'No summary yet'}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant={page.status === 'published' ? 'outline' : 'primary'} onClick={() => updatePageStatus(page)}>{page.status === 'published' ? 'Draft' : 'Publish'}</Button>
                      <button type="button" onClick={() => deletePage(page._id)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          ) : null}

          {activeTab === 'media' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.8fr_1fr]">
              <div className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Upload Images</h2>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => uploadFiles(event.target.files)} />
                <button type="button" onClick={() => fileInputRef.current?.click()} onDrop={(event) => { event.preventDefault(); uploadFiles(event.dataTransfer.files); }} onDragOver={(event) => event.preventDefault()} className="mt-5 w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center transition-colors hover:border-blue-300 hover:bg-blue-50/50">
                  <Upload className="mx-auto text-blue-500" size={30} />
                  <p className="mt-3 text-sm font-bold text-slate-800">{uploading ? 'Uploading image...' : 'Drop files here or choose from your computer'}</p>
                  <p className="mt-1 text-xs text-slate-500">PNG, JPG, or WEBP images for the school website.</p>
                </button>
              </div>
              <div className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Media Library</h2>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {media.map((item) => (
                    <div key={item._id} className="overflow-hidden rounded-lg border border-slate-100">
                      <div className="aspect-video bg-slate-100"><img src={item.publicUrl} alt={item.altText || item.name} className="h-full w-full object-cover" /></div>
                      <div className="p-3">
                        <p className="truncate font-bold text-slate-900">{item.name}</p>
                        <p className="text-sm text-slate-500">{item.purpose} - {Math.round((item.fileSize || 0) / 1024)} KB</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {activeTab === 'blog' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-[0.9fr_1fr]">
              <form onSubmit={savePost} className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">New Blog or Article</h2>
                <div className="mt-4">
                  <Input label="Title" value={postDraft.title} onChange={(event) => setPostDraft((current) => ({ ...current, title: event.target.value }))} required />
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <Input label="Slug" value={postDraft.slug} placeholder="admission-update" onChange={(event) => setPostDraft((current) => ({ ...current, slug: event.target.value }))} />
                    <Select label="Status" value={postDraft.status} onChange={(event) => setPostDraft((current) => ({ ...current, status: event.target.value }))}>
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </Select>
                  </div>
                  <Input label="Category" value={postDraft.category} onChange={(event) => setPostDraft((current) => ({ ...current, category: event.target.value }))} />
                  <Input label="Featured Image URL" value={postDraft.featuredImageUrl} onChange={(event) => setPostDraft((current) => ({ ...current, featuredImageUrl: event.target.value }))} />
                  <Textarea label="Excerpt" value={postDraft.excerpt} onChange={(event) => setPostDraft((current) => ({ ...current, excerpt: event.target.value }))} />
                  <RichTextEditor editor={editor} />
                </div>
                <div className="mt-4 flex justify-end">
                  <Button type="submit" icon={Plus} loading={saving}>Add Article</Button>
                </div>
              </form>
              <section className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Content Queue</h2>
                <div className="mt-4 space-y-3">
                  {posts.map((post) => (
                    <div key={post._id} className="flex flex-col gap-3 rounded-lg border border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900">{post.title}</p>
                          <Badge variant={statusVariant(post.status)}>{statusLabel(post.status)}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-slate-500">{post.category} - /blog/{post.slug}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant={post.status === 'published' ? 'outline' : 'primary'} onClick={() => updatePostStatus(post)}>{post.status === 'published' ? 'Draft' : 'Publish'}</Button>
                        <button type="button" onClick={() => deletePost(post._id)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600"><Trash2 size={16} /></button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          ) : null}

          {activeTab === 'contact' ? (
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <div className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Social Links</h2>
                <div className="mt-4">
                  <Input label="Facebook" value={settings.facebook} onChange={(event) => setSettings((current) => ({ ...current, facebook: event.target.value }))} />
                  <Input label="Instagram" value={settings.instagram} onChange={(event) => setSettings((current) => ({ ...current, instagram: event.target.value }))} />
                  <Input label="X / Twitter" value={settings.x} onChange={(event) => setSettings((current) => ({ ...current, x: event.target.value }))} />
                </div>
              </div>
              <div className="rounded-xl border border-slate-100 p-5">
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Search Engine Preview</h2>
                <div className="mt-4">
                  <Input label="Meta Title" value={settings.metaTitle} onChange={(event) => setSettings((current) => ({ ...current, metaTitle: event.target.value }))} />
                  <Textarea label="Meta Description" value={settings.metaDescription} onChange={(event) => setSettings((current) => ({ ...current, metaDescription: event.target.value }))} />
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-blue-700">{settings.metaTitle}</p>
                  <p className="mt-1 text-xs text-emerald-700">{liveUrl}</p>
                  <p className="mt-2 text-sm text-slate-600">{settings.metaDescription}</p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-h-[92vh] max-w-7xl overflow-hidden p-4 sm:p-6">
          <DialogHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3">
            <div>
              <DialogTitle className="text-xl font-heading font-extrabold text-slate-900">Website Live Preview</DialogTitle>
              <DialogDescription className="text-xs text-slate-500">Preview your public school website across responsive viewports.</DialogDescription>
            </div>
            <div className="flex items-center gap-2 pr-8">
              <Button size="sm" variant="outline" icon={ExternalLink} onClick={() => window.open(previewUrl, '_blank')}>
                Open in New Tab
              </Button>
            </div>
          </DialogHeader>

          <div className="my-3 flex items-center justify-between">
            <div className="flex gap-2">
              {[
                { id: 'desktop', label: 'Desktop', icon: Monitor },
                { id: 'tablet', label: 'Tablet', icon: Tablet },
                { id: 'mobile', label: 'Mobile', icon: Smartphone },
              ].map((item) => {
                const Icon = item.icon;
                const active = previewDevice === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPreviewDevice(item.id)}
                    className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                      active ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    <Icon size={14} />
                    {item.label}
                  </button>
                );
              })}
            </div>
            <span className="text-xs font-medium text-slate-400">
              Active Theme: <strong className="text-slate-700">{selectedTemplateData?.name || 'Modern Campus'}</strong>
            </span>
          </div>

          <div className="max-h-[70vh] overflow-y-auto rounded-xl border border-slate-200 bg-slate-100 p-4">
            <div className={`mx-auto transition-all duration-300 min-h-[65vh] overflow-hidden rounded-xl bg-white shadow-sm ${previewSizes[previewDevice]}`}>
              <PublicWebsite
                embedded
                initialSlug="/"
                data={{
                  settings: settings || defaultSettings,
                  pages: pages && pages.length ? pages : defaultPages,
                  posts: posts && posts.length ? posts : initialPosts,
                  media: media || [],
                }}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
