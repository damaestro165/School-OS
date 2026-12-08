import { Save, X } from 'lucide-react';
import Input, { Select, Textarea } from '../common/Input';
import Button from '../common/Button';
import RichTextEditor from './RichTextEditor';

export function PageEditorModal({
  open,
  editingPageId,
  pageDraft,
  setPageDraft,
  pageEditor,
  saving,
  onSave,
  onClose,
  onOpenMediaPicker,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <form
        onSubmit={onSave}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-heading font-extrabold text-slate-900">
              {editingPageId ? `Edit Page: ${pageDraft.title}` : 'Create New Website Page'}
            </h2>
            <p className="text-xs text-slate-500">Write and format full subpage content with rich text and images.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Page Title"
              value={pageDraft.title}
              onChange={(e) => setPageDraft((prev) => ({ ...prev, title: e.target.value }))}
              required
              className="!mb-0"
            />
            <Input
              label="URL Slug"
              value={pageDraft.slug}
              placeholder="/about"
              onChange={(e) => setPageDraft((prev) => ({ ...prev, slug: e.target.value }))}
              required
              className="!mb-0"
            />
            <Select
              label="Visibility Status"
              value={pageDraft.status}
              onChange={(e) => setPageDraft((prev) => ({ ...prev, status: e.target.value }))}
              className="!mb-0"
            >
              <option value="draft">Draft (Hidden)</option>
              <option value="published">Published (Live)</option>
            </Select>
          </div>

          <Textarea
            label="Page Meta Summary"
            rows={2}
            value={pageDraft.summary}
            placeholder="Brief description shown in page header and search results..."
            onChange={(e) => setPageDraft((prev) => ({ ...prev, summary: e.target.value }))}
            className="!mb-0"
          />

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Page Content</label>
            <RichTextEditor editor={pageEditor} onOpenMediaPicker={onOpenMediaPicker} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            {editingPageId ? 'Save Page Changes' : 'Create Page'}
          </Button>
        </div>
      </form>
    </div>
  );
}

export function ArticleEditorModal({
  open,
  editingPostId,
  postDraft,
  setPostDraft,
  editor,
  saving,
  onSave,
  onClose,
  onOpenFeaturedPicker,
  onOpenEditorPicker,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-150">
      <form
        onSubmit={onSave}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-lg font-heading font-extrabold text-slate-900">
              {editingPostId ? `Edit Article: ${postDraft.title}` : 'Write New School Article'}
            </h2>
            <p className="text-xs text-slate-500">Publish news, newsletters, and event recaps to your school site.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                label="Article Headline"
                value={postDraft.title}
                onChange={(e) => setPostDraft((prev) => ({ ...prev, title: e.target.value }))}
                required
                className="!mb-0"
              />
            </div>
            <Select
              label="Status"
              value={postDraft.status}
              onChange={(e) => setPostDraft((prev) => ({ ...prev, status: e.target.value }))}
              className="!mb-0"
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Category"
              value={postDraft.category}
              onChange={(e) => setPostDraft((prev) => ({ ...prev, category: e.target.value }))}
              className="!mb-0"
            />
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600">Featured Cover Image</label>
                <button type="button" onClick={onOpenFeaturedPicker} className="text-xs font-bold text-blue-600 hover:underline">
                  Browse Media
                </button>
              </div>
              <Input
                placeholder="https://... or choose from Media"
                value={postDraft.featuredImageUrl}
                onChange={(e) => setPostDraft((prev) => ({ ...prev, featuredImageUrl: e.target.value }))}
                className="!mb-0"
              />
            </div>
          </div>

          <Textarea
            label="Short Excerpt"
            rows={2}
            value={postDraft.excerpt}
            placeholder="One or two sentences summarizing the article..."
            onChange={(e) => setPostDraft((prev) => ({ ...prev, excerpt: e.target.value }))}
            className="!mb-0"
          />

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Article Body</label>
            <RichTextEditor editor={editor} onOpenMediaPicker={onOpenEditorPicker} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-6 py-3.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={Save} loading={saving}>
            {editingPostId ? 'Update Article' : 'Save Article'}
          </Button>
        </div>
      </form>
    </div>
  );
}
