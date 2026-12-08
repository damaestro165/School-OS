import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Columns,
  ExternalLink,
  Eye,
  Globe,
  Monitor,
  Pencil,
  Redo2,
  RotateCcw,
  Save,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
} from 'lucide-react';
import Button from '../common/Button';
import { Badge } from '../common/Badge';

export default function StudioHeader({
  school,
  settings,
  pages,
  media,
  activePreviewPage,
  setActivePreviewPage,
  previewDevice,
  setPreviewDevice,
  canvasZoom,
  setCanvasZoom,
  previewClean,
  setPreviewClean,
  showLeftPanel,
  setShowLeftPanel,
  showRightPanel,
  setShowRightPanel,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isDirty,
  autoSaving,
  lastSavedTime,
  saving,
  onBackToDashboard,
  onOpenPreview,
  onSaveDraft,
  onPublishChanges,
  onTogglePublishStatus,
  onRequestDiscardDraft,
  onSelectReadinessTarget,
}) {
  const [publishMenuOpen, setPublishMenuOpen] = useState(false);
  const [checklistOpen, setChecklistOpen] = useState(false);

  const readinessItems = [
    {
      id: 'headline',
      label: 'Customize welcome headline',
      done: Boolean(settings.headline && settings.headline !== 'Welcome to our school'),
      action: () => onSelectReadinessTarget('elements', 'hero'),
    },
    {
      id: 'heroImage',
      label: 'Add a hero or campus photo',
      done: Boolean(settings.heroImageUrl || (media && media.length > 0)),
      action: () => onSelectReadinessTarget('media', 'hero'),
    },
    {
      id: 'contact',
      label: 'Verify school contact info',
      done: Boolean(school?.email || school?.phone || school?.address),
      action: () => onSelectReadinessTarget('elements', 'contact'),
    },
    {
      id: 'published',
      label: 'Publish website live',
      done: Boolean(settings.isPublished),
      action: () => onTogglePublishStatus(),
    },
  ];
  const completedCount = readinessItems.filter((item) => item.done).length;

  const domainLabel = school?.customDomain
    ? school.customDomainVerified
      ? `${school.customDomain} · Verified`
      : `${school.customDomain} · Pending DNS`
    : school?.subdomain
      ? `${school.subdomain}.schoolos.app`
      : null;

  return (
    <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 shadow-xs sm:px-4">
      {/* LEFT CLUSTER: Back + Studio Identity + Launch Readiness */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          title="Return to School-OS Dashboard"
        >
          <ArrowLeft size={14} />
          <span className="hidden sm:inline">Dashboard</span>
        </button>

        <div className="hidden md:flex items-center gap-2 pl-1 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white">
            <Globe size={15} />
          </div>
          <span className="text-sm font-heading font-extrabold text-slate-900 truncate">Website Studio</span>
        </div>

        <Badge variant={settings.isPublished ? 'success' : 'warning'}>
          {settings.isPublished ? 'Live' : 'Draft'}
        </Badge>

        {domainLabel && (
          <span className="hidden xl:inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-mono font-semibold text-slate-600 truncate max-w-[200px]">
            {domainLabel}
          </span>
        )}

        {/* Launch Readiness Checklist Popover */}
        {completedCount < readinessItems.length && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setChecklistOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition-colors"
            >
              <Sparkles size={12} />
              <span>Launch {completedCount}/{readinessItems.length}</span>
            </button>
            {checklistOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setChecklistOpen(false)} />
                <div className="absolute left-0 top-9 z-50 w-72 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">Launch Checklist</span>
                    <span className="text-[11px] font-bold text-blue-600">{completedCount}/{readinessItems.length} ready</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all"
                      style={{ width: `${(completedCount / readinessItems.length) * 100}%` }}
                    />
                  </div>
                  <div className="space-y-1.5 pt-1">
                    {readinessItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          item.action();
                          setChecklistOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-slate-50 transition-colors"
                      >
                        {item.done ? (
                          <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                        ) : (
                          <Circle size={15} className="text-slate-300 shrink-0" />
                        )}
                        <span className={item.done ? 'text-slate-400 line-through' : 'font-semibold text-slate-700'}>
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* CENTER CLUSTER: Page, Device Frame, Zoom & Edit/Preview Mode */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
          <select
            value={activePreviewPage}
            onChange={(e) => setActivePreviewPage(e.target.value)}
            className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
            title="Switch active page preview"
          >
            <option value="/">Home (/)</option>
            {pages
              .filter((p) => p.slug !== '/')
              .map((p) => (
                <option key={p._id} value={p.slug}>
                  {p.title} ({p.slug})
                </option>
              ))}
          </select>
        </div>

        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
          {[
            { id: 'desktop', icon: Monitor, title: 'Desktop' },
            { id: 'tablet', icon: Tablet, title: 'Tablet (768px)' },
            { id: 'mobile', icon: Smartphone, title: 'Mobile (375px)' },
          ].map((dev) => {
            const Icon = dev.icon;
            return (
              <button
                key={dev.id}
                type="button"
                onClick={() => setPreviewDevice(dev.id)}
                className={`rounded-lg p-1.5 transition-all ${
                  previewDevice === dev.id ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                }`}
                title={dev.title}
              >
                <Icon size={14} />
              </button>
            );
          })}
        </div>

        {previewDevice === 'desktop' && (
          <select
            value={canvasZoom}
            onChange={(e) => setCanvasZoom(Number(e.target.value))}
            className="hidden sm:block rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 focus:outline-none cursor-pointer"
            title="Canvas Zoom"
          >
            <option value={80}>80%</option>
            <option value={90}>90%</option>
            <option value={100}>100%</option>
          </select>
        )}

        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5">
          <button
            type="button"
            onClick={() => setPreviewClean(false)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
              !previewClean ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Edit Mode (click sections to inspect)"
          >
            <Pencil size={12} /> <span className="hidden sm:inline">Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewClean(true)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all ${
              previewClean ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
            title="Clean Visitor Preview (hides editor overlays)"
          >
            <Eye size={12} /> <span className="hidden sm:inline">Preview</span>
          </button>
        </div>

        {!previewClean && (
          <div className="hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowLeftPanel(!showLeftPanel)}
              className={`rounded-lg border p-1.5 transition-all ${
                showLeftPanel ? 'border-slate-200 bg-slate-100 text-slate-800' : 'border-dashed border-slate-300 text-slate-400'
              }`}
              title="Toggle Left Drawer"
            >
              <Columns size={14} />
            </button>
            <button
              type="button"
              onClick={() => setShowRightPanel(!showRightPanel)}
              className={`rounded-lg border p-1.5 transition-all ${
                showRightPanel ? 'border-slate-200 bg-slate-100 text-slate-800' : 'border-dashed border-slate-300 text-slate-400'
              }`}
              title="Toggle Inspector"
            >
              <Sliders size={14} />
            </button>
          </div>
        )}
      </div>

      {/* RIGHT CLUSTER: Undo/Redo, Auto-save indicator, Save Draft & Split Publish Menu */}
      <div className="flex items-center gap-2">
        <div className="flex items-center rounded-xl border border-slate-200 bg-white p-0.5">
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            disabled={!canRedo}
            onClick={onRedo}
            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 size={14} />
          </button>
        </div>

        <span className="hidden xl:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 min-w-[95px]">
          {autoSaving || saving ? (
            <>
              <span className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
              Saving draft...
            </>
          ) : isDirty ? (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Unsaved edits
            </>
          ) : lastSavedTime ? (
            <>
              <Check size={13} className="text-emerald-500" />
              Saved {lastSavedTime}
            </>
          ) : settings.hasUnpublishedChanges ? (
            <>
              <span className="h-2 w-2 rounded-full bg-blue-500" />
              Draft ready
            </>
          ) : null}
        </span>

        <Button variant="outline" size="sm" icon={Save} loading={saving} onClick={onSaveDraft}>
          Save Draft
        </Button>

        {/* Split Publish Action + Dropdown */}
        <div className="relative flex items-center">
          <Button
            size="sm"
            loading={saving}
            onClick={settings.isPublished ? onPublishChanges : onTogglePublishStatus}
            className="!rounded-r-none"
          >
            {settings.isPublished ? (settings.hasUnpublishedChanges || isDirty ? 'Publish Changes' : 'Published') : 'Publish Live'}
          </Button>
          <button
            type="button"
            onClick={() => setPublishMenuOpen((v) => !v)}
            className="flex h-[34px] items-center justify-center rounded-r-xl border-l border-blue-500/40 bg-blue-600 px-2 text-white hover:bg-blue-700 transition-colors"
            title="More publish options"
          >
            <ChevronDown size={14} />
          </button>

          {publishMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setPublishMenuOpen(false)} />
              <div className="absolute right-0 top-10 z-50 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onOpenPreview();
                    setPublishMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ExternalLink size={14} /> Open Live Site Tab
                </button>
                {settings.hasUnpublishedChanges && (
                  <button
                    type="button"
                    onClick={() => {
                      onRequestDiscardDraft();
                      setPublishMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 font-semibold text-amber-700 hover:bg-amber-50"
                  >
                    <RotateCcw size={14} /> Discard Unpublished Draft
                  </button>
                )}
                {settings.isPublished && (
                  <button
                    type="button"
                    onClick={() => {
                      onTogglePublishStatus();
                      setPublishMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 font-semibold text-red-600 hover:bg-red-50"
                  >
                    Take Site Offline (Draft)
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
