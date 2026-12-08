import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import ImageExtension from '@tiptap/extension-image';
import { useNavigate } from 'react-router-dom';
import { FileText, Image, Inbox, LayoutGrid, Newspaper, Palette, Plus, Search } from 'lucide-react';
import { toast } from '../../hooks/use-toast';
import { websiteService } from '../../services';
import useAuthStore from '../../store/authStore';
import PublicWebsite from '../PublicWebsite';
import {
  defaultAcademics,
  defaultAdmissions,
  defaultGallery,
  defaultPages,
  defaultPrincipal,
  defaultSections,
  defaultSettings,
  defaultStats,
  defaultThemeConfig,
} from '../../constants/websiteDefaults';
import StudioHeader from '../../components/website/StudioHeader';
import { ElementsPanel, LayersPanel } from '../../components/website/ElementsAndLayersPanel';
import { ArticlesPanel, PagesPanel } from '../../components/website/PagesAndArticlesPanel';
import { MediaPanel, SeoPanel, ThemePanel } from '../../components/website/ThemeMediaSeoPanel';
import InquiriesPanel from '../../components/website/InquiriesPanel';
import StudioInspector from '../../components/website/StudioInspector';
import { InquiryDetailModal, MediaPickerModal } from '../../components/website/StudioModals';

const navTabs = [
  { id: 'elements', label: 'Elements', icon: Plus, desc: 'Add blocks, custom sections & layouts' },
  { id: 'sections', label: 'Layers', icon: LayoutGrid, desc: 'Drag to reorder & manage sections' },
  { id: 'pages', label: 'Pages', icon: FileText, desc: 'Manage website subpages & slugs' },
  { id: 'theme', label: 'Theme', icon: Palette, desc: 'Templates, colors & typography' },
  { id: 'blog', label: 'Articles', icon: Newspaper, desc: 'School news & newsletters' },
  { id: 'media', label: 'Media', icon: Image, desc: 'Photos, hero & portrait library' },
  { id: 'inquiries', label: 'Inquiries', icon: Inbox, desc: 'Parent leads & admissions CRM' },
  { id: 'seo', label: 'SEO', icon: Search, desc: 'Google & WhatsApp link preview' },
];

const emptyEditorDoc = { type: 'doc', content: [{ type: 'paragraph' }] };

const hydrateSettings = (loaded = {}, school = null) => ({
  ...defaultSettings,
  ...loaded,
  headline: loaded.headline || (school?.name ? `Welcome to ${school.name}` : defaultSettings.headline),
  sections: loaded.sections || defaultSections,
  sectionStyles: loaded.sectionStyles || {},
  customBlocks: loaded.customBlocks || {},
  principal: { ...defaultPrincipal, ...(loaded.principal || {}) },
  faqs: loaded.faqs || defaultSettings.faqs,
  testimonials: loaded.testimonials || defaultSettings.testimonials,
  stats: loaded.stats || defaultStats,
  academics: loaded.academics || defaultAcademics,
  admissions: loaded.admissions || defaultAdmissions,
  gallery: loaded.gallery || defaultGallery,
  themeConfig: { ...defaultThemeConfig, ...(loaded.themeConfig || {}) },
});

export default function Website() {
  const school = useAuthStore((state) => state.school);
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('elements');
  const [selectedSectionId, setSelectedSectionId] = useState('hero');
  const [activePreviewPage, setActivePreviewPage] = useState('/');
  const [previewDevice, setPreviewDevice] = useState('desktop');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [canvasZoom, setCanvasZoom] = useState(100);

  const [saving, setSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [settings, setSettings] = useState(defaultSettings);
  const [pages, setPages] = useState([]);
  const [posts, setPosts] = useState([]);
  const [media, setMedia] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Undo / Redo snapshot stacks
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const [historyVersion, setHistoryVersion] = useState(0);

  // Inquiries State
  const [inquiries, setInquiries] = useState([]);
  const [inquiryFilter, setInquiryFilter] = useState('all');
  const [inquirySearch, setInquirySearch] = useState('');
  const [selectedInquiryModal, setSelectedInquiryModal] = useState(null);
  const [inquiryLoading, setInquiryLoading] = useState(false);

  // Media Picker Modal
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const [mediaPickerTarget, setMediaPickerTarget] = useState('post-featured');

  // Page & Post drafts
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
    extensions: [StarterKit, LinkExtension.configure({ openOnClick: false }), ImageExtension.configure({ inline: false })],
    content: postDraft.content,
    onUpdate: ({ editor: currentEditor }) => {
      setPostDraft((current) => ({ ...current, content: currentEditor.getJSON(), contentHtml: currentEditor.getHTML() }));
    },
  });

  const pageEditor = useEditor({
    extensions: [StarterKit, LinkExtension.configure({ openOnClick: false }), ImageExtension.configure({ inline: false })],
    content: pageDraft.contentHtml || '',
    onUpdate: ({ editor: currentEditor }) => {
      setPageDraft((current) => ({ ...current, contentHtml: currentEditor.getHTML() }));
    },
  });

  const updateSettingsWithHistory = useCallback((updater) => {
    setSettings((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      undoStackRef.current = [...undoStackRef.current.slice(-29), prev];
      redoStackRef.current = [];
      setHistoryVersion((v) => v + 1);
      setIsDirty(true);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    const stack = undoStackRef.current;
    if (!stack.length) return;
    const previous = stack[stack.length - 1];
    undoStackRef.current = stack.slice(0, -1);
    setSettings((current) => {
      redoStackRef.current = [...redoStackRef.current.slice(-29), current];
      return previous;
    });
    setHistoryVersion((v) => v + 1);
    setIsDirty(true);
  }, []);

  const handleRedo = useCallback(() => {
    const stack = redoStackRef.current;
    if (!stack.length) return;
    const next = stack[stack.length - 1];
    redoStackRef.current = stack.slice(0, -1);
    setSettings((current) => {
      undoStackRef.current = [...undoStackRef.current.slice(-29), current];
      return next;
    });
    setHistoryVersion((v) => v + 1);
    setIsDirty(true);
  }, []);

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
      toast({ variant: 'destructive', title: 'Preview blocked', description: 'Allow pop-ups for this site, then try again.' });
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
    setSettings(hydrateSettings(data.settings || {}, school));
    setPages(data.pages?.length ? data.pages : defaultPages);
    setPosts(data.posts || []);
    setMedia(data.media || []);
    setSessions(data.sessions || []);
    setAnnouncements(data.announcements || []);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setIsDirty(false);
    setHistoryVersion((v) => v + 1);
    loadInquiries();
  };

  useEffect(() => {
    loadWebsite().catch(() => {
      setSettings(hydrateSettings({}, school));
      setPages(defaultPages);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [school?.name]);

  const saveWebsiteSettings = useCallback(
    async (mode = 'draft', overrides = {}) => {
      try {
        setSaving(true);
        const payload = { ...settings, ...overrides, mode };
        const res = await websiteService.updateSettings(payload);
        setSettings(hydrateSettings(res.data || payload, school));
        setIsDirty(false);
        setLastSavedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        toast({
          variant: 'success',
          title: mode === 'discard' ? 'Draft Discarded' : mode === 'publish' ? 'Website Published' : 'Draft Saved',
          description: res.message || 'Studio changes saved.',
        });
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Save failed',
          description: err.response?.data?.error || 'Website settings could not be saved.',
        });
      } finally {
        setSaving(false);
      }
    },
    [school, settings]
  );

  // Keyboard shortcuts & unsaved changes warning
  useEffect(() => {
    const onKeyDown = (e) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveWebsiteSettings('draft');
      } else if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        handleUndo();
      } else if ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y') {
        if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRedo, handleUndo, saveWebsiteSettings]);

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Section management
  const sections = useMemo(() => settings.sections || defaultSections, [settings.sections]);

  const toggleSectionEnabled = (secId) => {
    updateSettingsWithHistory((prev) => ({
      ...prev,
      sections: (prev.sections || defaultSections).map((sec) =>
        sec.id === secId ? { ...sec, enabled: sec.enabled === false } : sec
      ),
    }));
  };

  const moveSection = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;
    reorderSection(index, targetIndex);
  };

  const reorderSection = (fromIndex, toIndex) => {
    updateSettingsWithHistory((prev) => {
      const list = [...(prev.sections || defaultSections)];
      if (fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) return prev;
      const [moved] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, moved);
      return { ...prev, sections: list };
    });
  };

  const addCustomBlock = (template) => {
    const id = `custom_${Date.now()}`;
    updateSettingsWithHistory((prev) => ({
      ...prev,
      sections: [
        ...(prev.sections || defaultSections),
        { id, type: 'custom', enabled: true, title: template.label },
      ],
      customBlocks: {
        ...(prev.customBlocks || {}),
        [id]: { kind: template.kind, ...template.defaultData },
      },
    }));
    setSelectedSectionId(id);
    setShowRightPanel(true);
    toast({ title: `${template.label} Added`, description: 'Edit its content and position in the inspector.' });
  };

  const deleteCustomBlock = (secId) => {
    updateSettingsWithHistory((prev) => {
      const nextCustom = { ...(prev.customBlocks || {}) };
      delete nextCustom[secId];
      const nextStyles = { ...(prev.sectionStyles || {}) };
      delete nextStyles[secId];
      return {
        ...prev,
        sections: (prev.sections || defaultSections).filter((s) => s.id !== secId),
        customBlocks: nextCustom,
        sectionStyles: nextStyles,
      };
    });
    if (selectedSectionId === secId) setSelectedSectionId('hero');
    toast({ title: 'Custom block removed' });
  };

  // Inquiries CRM actions
  const handleUpdateInquiryStatus = async (id, status) => {
    try {
      await websiteService.updateInquiryStatus(id, status);
      setInquiries((prev) => prev.map((inq) => (inq._id === id ? { ...inq, status } : inq)));
      if (selectedInquiryModal?._id === id) {
        setSelectedInquiryModal((prev) => (prev ? { ...prev, status } : prev));
      }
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
    } catch (_err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete lead.' });
    }
  };

  const convertInquiryToStudent = (inquiry) => {
    handleUpdateInquiryStatus(inquiry._id, 'enrolled');
    const admission = inquiry.admissionData || {};
    navigate('/dashboard/students/enroll', {
      state: {
        studentName: admission.studentName || '',
        classApplied: admission.classApplied || '',
        parentName: admission.parentName || inquiry.name || '',
        email: inquiry.email || '',
        phone: inquiry.phone || '',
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
      `"${inq.createdAt ? new Date(inq.createdAt).toISOString().slice(0, 10) : ''}"`,
      `"${(inq.message || '').replace(/"/g, '""')}"`,
    ]);
    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `school_inquiries_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.URL.revokeObjectURL(url);
    toast({ variant: 'success', title: 'Export Successful', description: 'Downloaded inquiries CSV spreadsheet.' });
  };

  // Pages CMS actions
  const startEditPage = (page) => {
    setEditingPageId(page._id);
    setPageDraft({ title: page.title, slug: page.slug, summary: page.summary || '', status: page.status || 'draft', contentHtml: page.contentHtml || '' });
    pageEditor?.commands.setContent(page.contentHtml || '');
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
      const payload = { ...pageDraft, contentHtml: htmlContent, blocks: { html: htmlContent } };
      if (editingPageId) {
        const res = await websiteService.savePage(editingPageId, payload);
        setPages((current) => current.map((item) => (item._id === editingPageId ? res.data : item)).sort((a, b) => a.slug.localeCompare(b.slug)));
        cancelEditPage();
        toast({ variant: 'success', title: 'Page updated' });
      } else {
        const res = await websiteService.createPage(payload);
        setPages((current) => [...current, res.data].sort((a, b) => a.slug.localeCompare(b.slug)));
        cancelEditPage();
        toast({ variant: 'success', title: 'Page created' });
      }
    } catch (err) {
      toast({ variant: 'destructive', title: 'Page save failed', description: err.response?.data?.error || 'Could not save page.' });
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

  // Posts CMS actions
  const startEditPost = (post) => {
    setEditingPostId(post._id);
    setPostDraft({
      title: post.title,
      slug: post.slug,
      category: post.category || 'News',
      excerpt: post.excerpt || '',
      featuredImageUrl: post.featuredImageUrl || '',
      status: post.status || 'draft',
      content: post.content || emptyEditorDoc,
      contentHtml: post.contentHtml || '',
    });
    editor?.commands.setContent(post.contentHtml || post.content || emptyEditorDoc);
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
      const payload = { ...postDraft, content: editor?.getJSON() || postDraft.content, contentHtml: editor?.getHTML() || postDraft.contentHtml };
      if (editingPostId) {
        const res = await websiteService.updatePost(editingPostId, payload);
        setPosts((current) => current.map((item) => (item._id === editingPostId ? res.data : item)));
        cancelEditPost();
        toast({ variant: 'success', title: 'Article updated' });
      } else {
        const res = await websiteService.createPost(payload);
        setPosts((current) => [res.data, ...current]);
        cancelEditPost();
        toast({ variant: 'success', title: 'Article saved' });
      }
    } catch (err) {
      toast({ variant: 'destructive', title: 'Article save failed', description: err.response?.data?.error || 'Could not save article.' });
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async (postId) => {
    try {
      await websiteService.deletePost(postId);
      setPosts((current) => current.filter((item) => item._id !== postId));
      toast({ variant: 'success', title: 'Article Deleted' });
    } catch (_err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete article.' });
    }
  };

  // Media actions
  const uploadFiles = async (files, purpose = 'gallery') => {
    const file = files?.[0];
    if (!file) return;
    try {
      setUploading(true);
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', purpose);
      const res = await websiteService.uploadMedia(form);
      setMedia((current) => [res.data, ...current]);
      toast({ variant: 'success', title: 'Image Uploaded', description: 'Asset saved to school media library.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Upload failed', description: err.response?.data?.error || 'Could not upload image.' });
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateMedia = async (id, meta) => {
    try {
      const res = await websiteService.updateMedia(id, meta);
      setMedia((current) => current.map((item) => (item._id === id ? res.data : item)));
      toast({ variant: 'success', title: 'Media updated' });
    } catch (_err) {
      toast({ variant: 'destructive', title: 'Update failed', description: 'Could not update media metadata.' });
    }
  };

  const handleDeleteMedia = async (id) => {
    try {
      await websiteService.deleteMedia(id);
      setMedia((current) => current.filter((item) => item._id !== id));
      toast({ variant: 'success', title: 'Media removed' });
    } catch (_err) {
      toast({ variant: 'destructive', title: 'Delete failed', description: 'Could not delete media asset.' });
    }
  };

  const handleSelectMedia = (url) => {
    if (mediaPickerTarget === 'post-featured') {
      setPostDraft((prev) => ({ ...prev, featuredImageUrl: url }));
    } else if (mediaPickerTarget === 'hero') {
      updateSettingsWithHistory((prev) => ({ ...prev, heroImageUrl: url }));
    } else if (mediaPickerTarget === 'principal') {
      updateSettingsWithHistory((prev) => ({ ...prev, principal: { ...prev.principal, imageUrl: url } }));
    } else if (mediaPickerTarget.startsWith('custom:')) {
      const blockId = mediaPickerTarget.slice('custom:'.length);
      updateSettingsWithHistory((prev) => ({
        ...prev,
        customBlocks: {
          ...(prev.customBlocks || {}),
          [blockId]: { ...(prev.customBlocks?.[blockId] || {}), imageUrl: url },
        },
      }));
    } else if (mediaPickerTarget === 'editor' && editor) {
      editor.chain().focus().setImage({ src: url }).run();
    } else if (mediaPickerTarget === 'page-editor' && pageEditor) {
      pageEditor.chain().focus().setImage({ src: url }).run();
    }
    setMediaPickerOpen(false);
  };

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

  const previewData = useMemo(
    () => ({ settings: { ...settings, school }, pages, posts, media, sessions, announcements }),
    [settings, school, pages, posts, media, sessions, announcements]
  );

  // Force re-evaluation of undo/redo availability via historyVersion
  const canUndo = historyVersion >= 0 && undoStackRef.current.length > 0;
  const canRedo = historyVersion >= 0 && redoStackRef.current.length > 0;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 overflow-y-auto bg-slate-100 p-4 animate-in fade-in duration-200'
          : 'space-y-4 animate-in fade-in duration-300'
      }
    >
      <StudioHeader
        school={school}
        settings={settings}
        pages={pages}
        activePreviewPage={activePreviewPage}
        setActivePreviewPage={setActivePreviewPage}
        previewDevice={previewDevice}
        setPreviewDevice={setPreviewDevice}
        canvasZoom={canvasZoom}
        setCanvasZoom={setCanvasZoom}
        showLeftPanel={showLeftPanel}
        setShowLeftPanel={setShowLeftPanel}
        showRightPanel={showRightPanel}
        setShowRightPanel={setShowRightPanel}
        isFullscreen={isFullscreen}
        setIsFullscreen={setIsFullscreen}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        isDirty={isDirty}
        lastSavedTime={lastSavedTime}
        saving={saving}
        onOpenPreview={openWebsitePreview}
        onSaveDraft={() => saveWebsiteSettings('draft')}
        onPublishChanges={() => saveWebsiteSettings('publish', { isPublished: true })}
        onTogglePublishStatus={() => saveWebsiteSettings('publish', { isPublished: !settings.isPublished })}
        onDiscardDraft={() => saveWebsiteSettings('discard')}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {showLeftPanel && (
          <aside className="xl:col-span-3 space-y-3">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="grid grid-cols-4 gap-1 p-2 bg-slate-50 border-b border-slate-100">
                {navTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex flex-col items-center justify-center rounded-xl p-2 text-center transition-all ${
                        isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-200/60 hover:text-slate-900'
                      }`}
                      title={tab.desc}
                    >
                      <Icon size={16} />
                      <span className="mt-1 text-[10px] font-bold leading-none">{tab.label}</span>
                      {tab.id === 'inquiries' && inquiries.filter((i) => i.status === 'new').length > 0 && (
                        <span
                          className={`absolute right-1.5 top-1 rounded-full px-1 text-[9px] font-black ${
                            isActive ? 'bg-white text-blue-700' : 'bg-blue-600 text-white'
                          }`}
                        >
                          {inquiries.filter((i) => i.status === 'new').length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="p-4 max-h-[calc(100vh-250px)] overflow-y-auto space-y-4">
                {activeTab === 'elements' && (
                  <ElementsPanel
                    sections={sections}
                    selectedSectionId={selectedSectionId}
                    onSelectSection={(secId) => {
                      setSelectedSectionId(secId);
                      setShowRightPanel(true);
                    }}
                    onToggleSection={toggleSectionEnabled}
                    onAddCustomBlock={addCustomBlock}
                  />
                )}
                {activeTab === 'sections' && (
                  <LayersPanel
                    sections={sections}
                    selectedSectionId={selectedSectionId}
                    onSelectSection={(secId) => {
                      setSelectedSectionId(secId);
                      setShowRightPanel(true);
                    }}
                    onMoveSection={moveSection}
                    onReorderSection={reorderSection}
                    onToggleSection={toggleSectionEnabled}
                    onDeleteCustomBlock={deleteCustomBlock}
                  />
                )}
                {activeTab === 'pages' && (
                  <PagesPanel
                    pages={pages}
                    activePreviewPage={activePreviewPage}
                    setActivePreviewPage={setActivePreviewPage}
                    pageDraft={pageDraft}
                    setPageDraft={setPageDraft}
                    editingPageId={editingPageId}
                    pageEditor={pageEditor}
                    saving={saving}
                    onSavePage={savePage}
                    onStartEditPage={startEditPage}
                    onCancelEditPage={cancelEditPage}
                    onDeletePage={deletePage}
                    onOpenPageMediaPicker={() => {
                      setMediaPickerTarget('page-editor');
                      setMediaPickerOpen(true);
                    }}
                  />
                )}
                {activeTab === 'theme' && <ThemePanel settings={settings} onUpdateSettings={updateSettingsWithHistory} />}
                {activeTab === 'blog' && (
                  <ArticlesPanel
                    posts={posts}
                    postDraft={postDraft}
                    setPostDraft={setPostDraft}
                    editingPostId={editingPostId}
                    editor={editor}
                    saving={saving}
                    onSavePost={savePost}
                    onStartEditPost={startEditPost}
                    onCancelEditPost={cancelEditPost}
                    onDeletePost={deletePost}
                    onOpenFeaturedPicker={() => {
                      setMediaPickerTarget('post-featured');
                      setMediaPickerOpen(true);
                    }}
                    onOpenEditorPicker={() => {
                      setMediaPickerTarget('editor');
                      setMediaPickerOpen(true);
                    }}
                  />
                )}
                {activeTab === 'media' && (
                  <MediaPanel
                    media={media}
                    uploading={uploading}
                    onUploadFiles={uploadFiles}
                    onUpdateMedia={handleUpdateMedia}
                    onDeleteMedia={handleDeleteMedia}
                  />
                )}
                {activeTab === 'inquiries' && (
                  <InquiriesPanel
                    inquiries={inquiries}
                    filteredInquiries={filteredInquiries}
                    inquiryFilter={inquiryFilter}
                    setInquiryFilter={setInquiryFilter}
                    inquirySearch={inquirySearch}
                    setInquirySearch={setInquirySearch}
                    inquiryLoading={inquiryLoading}
                    onExportCsv={exportInquiriesCSV}
                    onSelectInquiry={setSelectedInquiryModal}
                    onUpdateStatus={handleUpdateInquiryStatus}
                    onConvertInquiry={convertInquiryToStudent}
                    onDeleteInquiry={handleDeleteInquiry}
                  />
                )}
                {activeTab === 'seo' && (
                  <SeoPanel settings={settings} school={school} liveUrl={liveUrl} onUpdateSettings={updateSettingsWithHistory} />
                )}
              </div>
            </div>
          </aside>
        )}

        <main
          className={
            showLeftPanel && showRightPanel
              ? 'xl:col-span-6'
              : (!showLeftPanel && showRightPanel) || (showLeftPanel && !showRightPanel)
                ? 'xl:col-span-9'
                : 'xl:col-span-12'
          }
        >
          <div className="sticky top-4 rounded-2xl border border-slate-200 bg-slate-900/5 p-3 shadow-inner">
            <div className="mb-2.5 flex items-center justify-between rounded-xl bg-white px-3 py-2 border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-extrabold text-slate-800 shrink-0">Live Canvas</span>
                <span className="hidden sm:inline-block text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[240px]">
                  {liveUrl}
                  {activePreviewPage === '/' ? '' : activePreviewPage}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {previewDevice === 'desktop' && canvasZoom !== 100 && (
                  <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{canvasZoom}% Zoom</span>
                )}
                <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                  <span>{previewDevice === 'mobile' ? '375 × 812' : previewDevice === 'tablet' ? '768 × 1024' : '100% Fluid'}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-center overflow-x-auto p-1">
              <div
                style={{ zoom: previewDevice === 'desktop' && canvasZoom !== 100 ? `${canvasZoom}%` : undefined }}
                className={`transition-all duration-300 overflow-y-auto max-h-[calc(100vh-230px)] shadow-2xl ${
                  previewDevice === 'mobile'
                    ? 'w-[375px] rounded-[36px] border-[10px] border-slate-900 bg-white ring-4 ring-slate-800/20'
                    : previewDevice === 'tablet'
                      ? 'w-[768px] rounded-2xl border-[6px] border-slate-800 bg-white shadow-xl'
                      : 'w-full rounded-xl border border-slate-200 bg-white'
                }`}
              >
                {previewDevice === 'mobile' && (
                  <div className="sticky top-0 z-50 flex h-6 w-full items-center justify-between bg-slate-900 px-6 text-[10px] text-white">
                    <span>9:41</span>
                    <div className="h-3 w-20 rounded-full bg-slate-800" />
                    <span>100%</span>
                  </div>
                )}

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
                  onToggleSection={toggleSectionEnabled}
                />
              </div>
            </div>
          </div>
        </main>

        {showRightPanel && (
          <StudioInspector
            selectedSectionId={selectedSectionId}
            sections={sections}
            settings={settings}
            media={media}
            posts={posts}
            onUpdateSettings={updateSettingsWithHistory}
            onToggleSection={toggleSectionEnabled}
            onMoveSection={moveSection}
            onDeleteCustomBlock={deleteCustomBlock}
            onOpenMediaPicker={(target) => {
              setMediaPickerTarget(target);
              setMediaPickerOpen(true);
            }}
            onSwitchTab={setActiveTab}
            onNavigate={navigate}
          />
        )}
      </div>

      <MediaPickerModal open={mediaPickerOpen} media={media} onSelect={handleSelectMedia} onClose={() => setMediaPickerOpen(false)} />
      <InquiryDetailModal
        inquiry={selectedInquiryModal}
        school={school}
        onClose={() => setSelectedInquiryModal(null)}
        onUpdateStatus={handleUpdateInquiryStatus}
        onConvertInquiry={convertInquiryToStudent}
      />
    </div>
  );
}
