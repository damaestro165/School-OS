import { Eye, FileText, Newspaper, Pencil, Plus, Trash2 } from 'lucide-react';
import Button from '../common/Button';
import { Badge } from '../common/Badge';

function statusVariant(status) {
  if (status === 'published' || status === 'enrolled') return 'success';
  if (status === 'contacted') return 'info';
  if (status === 'archived') return 'secondary';
  return 'warning';
}

export function PagesPanel({
  pages,
  activePreviewPage,
  setActivePreviewPage,
  onCreateNewPage,
  onStartEditPage,
  onRequestDeletePage,
}) {
  return (
    <div className="space-y-3">
      <Button size="sm" fullWidth icon={Plus} onClick={onCreateNewPage}>
        New Website Page
      </Button>

      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Site Pages</span>
        <span className="text-[10px] font-semibold text-slate-500">{pages.length} total</span>
      </div>

      <div className="space-y-1.5">
        {pages.map((p) => {
          const isCurrentPreview = activePreviewPage === p.slug;
          return (
            <div
              key={p._id}
              className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                isCurrentPreview
                  ? 'border-blue-500 bg-blue-50/60 shadow-xs ring-1 ring-blue-400'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="cursor-pointer min-w-0 flex-1 pr-2" onClick={() => setActivePreviewPage(p.slug)}>
                <div className="flex items-center gap-1.5">
                  <FileText size={13} className="text-slate-400 shrink-0" />
                  <span className="text-xs font-bold text-slate-800 truncate">{p.title}</span>
                  <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                </div>
                <span className="text-[10px] font-mono text-slate-400 truncate block pl-5">{p.slug}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setActivePreviewPage(p.slug)}
                  className={`p-1.5 rounded-lg ${isCurrentPreview ? 'text-blue-700 bg-blue-100' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'}`}
                  title="Preview on Canvas"
                >
                  <Eye size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onStartEditPage(p)}
                  className="p-1.5 text-slate-400 hover:bg-blue-50 hover:text-blue-600 rounded-lg"
                  title="Edit page in full editor"
                >
                  <Pencil size={13} />
                </button>
                {p.slug !== '/' && (
                  <button
                    type="button"
                    onClick={() => onRequestDeletePage(p)}
                    className="p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 rounded-lg"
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
  );
}

export function ArticlesPanel({
  posts,
  onCreateNewPost,
  onStartEditPost,
  onRequestDeletePost,
}) {
  return (
    <div className="space-y-3">
      <Button size="sm" fullWidth icon={Plus} onClick={onCreateNewPost}>
        Write New Article
      </Button>

      <div className="flex items-center justify-between px-1">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">News &amp; Stories</span>
        <span className="text-[10px] font-semibold text-slate-500">{posts.length} total</span>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center space-y-1">
          <Newspaper size={22} className="mx-auto text-slate-400" />
          <p className="text-xs font-bold text-slate-700">No articles yet</p>
          <p className="text-[11px] text-slate-400">Click Write New Article above to publish school news.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {posts.map((post) => (
            <div key={post._id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-colors">
              <div className="min-w-0 flex-1 cursor-pointer" onClick={() => onStartEditPost(post)}>
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-bold text-slate-800 truncate">{post.title}</p>
                  <Badge variant={statusVariant(post.status)}>{post.status || 'draft'}</Badge>
                </div>
                <span className="text-[10px] font-semibold text-blue-600">{post.category || 'News'}</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onStartEditPost(post)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                  title="Edit article"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeletePost(post)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete article"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
