import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ExternalLink,
  Image,
  Megaphone,
  Newspaper,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
} from 'lucide-react';
import Input, { Select, Textarea } from '../common/Input';

export default function StudioInspector({
  selectedSectionId,
  sections,
  settings,
  media,
  posts,
  onUpdateSettings,
  onToggleSection,
  onMoveSection,
  onDeleteCustomBlock,
  onOpenMediaPicker,
  onSwitchTab,
  onNavigate,
}) {
  const [inspectorTab, setInspectorTab] = useState('content');
  const selectedSection = sections.find((s) => s.id === selectedSectionId);
  const isCustomBlock = selectedSection?.type === 'custom';
  const customBlock = isCustomBlock ? settings.customBlocks?.[selectedSectionId] || {} : null;
  const sectionStyle = settings.sectionStyles?.[selectedSectionId] || {
    background: 'default',
    padding: 'normal',
    layout: 'grid',
  };

  const updateSectionStyle = (patch) => {
    onUpdateSettings((prev) => ({
      ...prev,
      sectionStyles: {
        ...(prev.sectionStyles || {}),
        [selectedSectionId]: {
          ...(prev.sectionStyles?.[selectedSectionId] || {}),
          ...patch,
        },
      },
    }));
  };

  const updateCustomBlock = (patch) => {
    onUpdateSettings((prev) => ({
      ...prev,
      customBlocks: {
        ...(prev.customBlocks || {}),
        [selectedSectionId]: {
          ...(prev.customBlocks?.[selectedSectionId] || {}),
          ...patch,
        },
      },
    }));
  };

  return (
    <aside className="xl:col-span-3 space-y-3">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 p-3 bg-slate-50/70">
          <div className="flex items-center gap-2">
            <Sliders size={15} className="text-blue-600" />
            <h3 className="text-xs font-heading font-extrabold text-slate-900 uppercase tracking-wider">Inspector</h3>
          </div>
          <span className="text-[10px] font-mono font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded truncate max-w-[140px]">
            {selectedSection?.title || selectedSectionId}
          </span>
        </div>

        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-100/60 p-1 gap-1">
          {[
            { id: 'content', label: 'Content' },
            { id: 'design', label: 'Design' },
            { id: 'advanced', label: 'Advanced' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setInspectorTab(tab.id)}
              className={`rounded-lg py-1.5 text-center text-xs font-extrabold transition-all ${
                inspectorTab === tab.id ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-4 max-h-[calc(100vh-280px)] overflow-y-auto space-y-4">
          {/* DESIGN TAB: PER-SECTION APPEARANCE */}
          {inspectorTab === 'design' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="space-y-2">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Section Surface
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: 'default', label: 'Template Default' },
                    { id: 'light', label: 'Clean White' },
                    { id: 'tinted', label: 'Soft Tint' },
                    { id: 'dark', label: 'Dark Contrast' },
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => updateSectionStyle({ background: bg.id })}
                      className={`py-2 px-2 text-center text-xs font-bold rounded-lg border transition-all ${
                        (sectionStyle.background || 'default') === bg.id
                          ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-500'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {bg.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                  Vertical Spacing
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'compact', label: 'Compact' },
                    { id: 'normal', label: 'Normal' },
                    { id: 'spacious', label: 'Spacious' },
                  ].map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => updateSectionStyle({ padding: sp.id })}
                      className={`py-1.5 text-center text-xs font-bold rounded-lg border transition-all ${
                        (sectionStyle.padding || 'normal') === sp.id
                          ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-500'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>

              {(selectedSectionId === 'gallery' || selectedSectionId === 'news') && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 block">
                    Layout Variant
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(selectedSectionId === 'gallery'
                      ? [
                          { id: 'grid', label: 'Uniform Grid' },
                          { id: 'spotlight', label: 'Featured Spotlight' },
                        ]
                      : [
                          { id: 'grid', label: 'Card Grid' },
                          { id: 'list', label: 'Compact List' },
                        ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateSectionStyle({ layout: opt.id })}
                        className={`py-2 text-center text-xs font-bold rounded-lg border transition-all ${
                          (sectionStyle.layout || 'grid') === opt.id
                            ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-500'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => updateSectionStyle({ background: 'default', padding: 'normal', layout: 'grid' })}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                <RotateCcw size={13} /> Reset Section Style
              </button>
            </div>
          )}

          {/* ADVANCED TAB */}
          {inspectorTab === 'advanced' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-800">Display section</p>
                  <p className="text-[10px] text-slate-500">Show or hide on public site</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSection(selectedSectionId)}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
                    selectedSection?.enabled !== false ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {selectedSection?.enabled !== false ? 'Enabled' : 'Hidden'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const idx = sections.findIndex((s) => s.id === selectedSectionId);
                    if (idx > 0) onMoveSection(idx, -1);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowUp size={13} /> Move Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const idx = sections.findIndex((s) => s.id === selectedSectionId);
                    if (idx < sections.length - 1) onMoveSection(idx, 1);
                  }}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowDown size={13} /> Move Down
                </button>
              </div>

              {isCustomBlock && (
                <button
                  type="button"
                  onClick={() => onDeleteCustomBlock(selectedSectionId)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  <Trash2 size={13} /> Delete Custom Block
                </button>
              )}
            </div>
          )}

          {/* CONTENT TAB */}
          {inspectorTab === 'content' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {selectedSectionId === 'hero' && (
                <div className="space-y-3">
                  <Input
                    label="Main Headline"
                    value={settings.headline}
                    onChange={(e) => onUpdateSettings((prev) => ({ ...prev, headline: e.target.value }))}
                  />
                  <Textarea
                    label="Introduction Subtext"
                    rows={3}
                    value={settings.intro}
                    onChange={(e) => onUpdateSettings((prev) => ({ ...prev, intro: e.target.value }))}
                  />
                  <Input
                    label="Primary Button CTA"
                    value={settings.primaryAction}
                    onChange={(e) => onUpdateSettings((prev) => ({ ...prev, primaryAction: e.target.value }))}
                  />
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase text-slate-500">Hero Banner Image</label>
                      <button
                        type="button"
                        onClick={() => onOpenMediaPicker('hero')}
                        className="text-[10px] font-bold text-blue-600 hover:underline"
                      >
                        Choose from Media
                      </button>
                    </div>
                    <Input
                      placeholder="https://... or pick from Media Library"
                      value={settings.heroImageUrl || ''}
                      onChange={(e) => onUpdateSettings((prev) => ({ ...prev, heroImageUrl: e.target.value }))}
                    />
                  </div>
                </div>
              )}

              {selectedSectionId === 'calendar' && (
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800">
                    <CalendarDays size={16} />
                    <span className="text-xs font-extrabold">Academic Term Database Sync</span>
                  </div>
                  <p className="text-[11px] text-emerald-950 leading-relaxed">
                    Term resumption and closing dates synchronize automatically from School-OS Academics.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard/academics')}
                    className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
                  >
                    Configure Term Dates <ExternalLink size={12} />
                  </button>
                </div>
              )}

              {selectedSectionId === 'announcements' && (
                <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3 space-y-2">
                  <div className="flex items-center gap-2 text-blue-800">
                    <Megaphone size={16} />
                    <span className="text-xs font-extrabold">Announcements Sync</span>
                  </div>
                  <p className="text-[11px] text-blue-950 leading-relaxed">
                    Published announcements with audience set to &ldquo;All&rdquo; appear here automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/dashboard/announcements')}
                    className="flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:underline"
                  >
                    Manage Announcements <ExternalLink size={12} />
                  </button>
                </div>
              )}

              {selectedSectionId === 'principal' && (
                <div className="space-y-3">
                  <Input
                    label="Principal Full Name"
                    value={settings.principal?.name || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, principal: { ...prev.principal, name: e.target.value } }))
                    }
                  />
                  <Input
                    label="Leadership Title"
                    value={settings.principal?.title || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, principal: { ...prev.principal, title: e.target.value } }))
                    }
                  />
                  <Textarea
                    label="Welcome Quote"
                    rows={3}
                    value={settings.principal?.quote || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, principal: { ...prev.principal, quote: e.target.value } }))
                    }
                  />
                  <Textarea
                    label="Bio & Background"
                    rows={3}
                    value={settings.principal?.bio || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, principal: { ...prev.principal, bio: e.target.value } }))
                    }
                  />
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase text-slate-500">Principal Photo</label>
                      <button
                        type="button"
                        onClick={() => onOpenMediaPicker('principal')}
                        className="text-[10px] font-bold text-blue-600 hover:underline"
                      >
                        Choose from Media
                      </button>
                    </div>
                    <Input
                      value={settings.principal?.imageUrl || ''}
                      onChange={(e) =>
                        onUpdateSettings((prev) => ({ ...prev, principal: { ...prev.principal, imageUrl: e.target.value } }))
                      }
                    />
                  </div>
                </div>
              )}

              {selectedSectionId === 'stats' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Key Metrics</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          stats: [...(prev.stats || []), { id: String(Date.now()), label: 'New Metric', value: '100+' }],
                        }))
                      }
                      className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Metric
                    </button>
                  </div>
                  {(settings.stats || []).map((statItem, idx) => (
                    <div key={statItem.id || idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700">Metric #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({ ...prev, stats: prev.stats.filter((_, i) => i !== idx) }))
                          }
                          className="text-slate-400 hover:text-red-600"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <Input
                        placeholder="Value (e.g. 99.4%)"
                        value={statItem.value}
                        onChange={(e) => {
                          const next = [...(settings.stats || [])];
                          next[idx] = { ...next[idx], value: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, stats: next }));
                        }}
                        className="!mb-1 font-bold"
                      />
                      <Input
                        placeholder="Label"
                        value={statItem.label}
                        onChange={(e) => {
                          const next = [...(settings.stats || [])];
                          next[idx] = { ...next[idx], label: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, stats: next }));
                        }}
                        className="!mb-0"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSectionId === 'academics' && (
                <div className="space-y-3">
                  <Input
                    label="Section Headline"
                    value={settings.academics?.title || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, academics: { ...prev.academics, title: e.target.value } }))
                    }
                  />
                  <Textarea
                    label="Section Subtitle"
                    rows={2}
                    value={settings.academics?.subtitle || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, academics: { ...prev.academics, subtitle: e.target.value } }))
                    }
                  />
                  {(settings.academics?.programs || []).map((prog, idx) => (
                    <div key={prog.id || idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <span className="text-[11px] font-bold text-slate-700">Program #{idx + 1}</span>
                      <Input
                        placeholder="Program Title"
                        value={prog.title || ''}
                        onChange={(e) => {
                          const next = [...(settings.academics?.programs || [])];
                          next[idx] = { ...next[idx], title: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, academics: { ...prev.academics, programs: next } }));
                        }}
                        className="!mb-1 font-medium"
                      />
                      <Textarea
                        placeholder="Program description"
                        rows={2}
                        value={prog.description || ''}
                        onChange={(e) => {
                          const next = [...(settings.academics?.programs || [])];
                          next[idx] = { ...next[idx], description: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, academics: { ...prev.academics, programs: next } }));
                        }}
                        className="!mb-0"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSectionId === 'admissions' && (
                <div className="space-y-3">
                  <Input
                    label="Badge Pill Tagline"
                    value={settings.admissions?.badge || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, admissions: { ...prev.admissions, badge: e.target.value } }))
                    }
                  />
                  <Input
                    label="Main Headline"
                    value={settings.admissions?.headline || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, admissions: { ...prev.admissions, headline: e.target.value } }))
                    }
                  />
                  <Textarea
                    label="Description"
                    rows={3}
                    value={settings.admissions?.description || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, admissions: { ...prev.admissions, description: e.target.value } }))
                    }
                  />
                  <Input
                    label="Button Label"
                    value={settings.admissions?.buttonText || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, admissions: { ...prev.admissions, buttonText: e.target.value } }))
                    }
                  />
                </div>
              )}

              {selectedSectionId === 'gallery' && (
                <div className="space-y-3">
                  <Input
                    label="Gallery Title"
                    value={settings.gallery?.title || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, gallery: { ...prev.gallery, title: e.target.value } }))
                    }
                  />
                  <Input
                    label="Gallery Subtitle"
                    value={settings.gallery?.subtitle || ''}
                    onChange={(e) =>
                      onUpdateSettings((prev) => ({ ...prev, gallery: { ...prev.gallery, subtitle: e.target.value } }))
                    }
                  />
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-700">Photo Library</span>
                      <span className="text-blue-600">{media.length} files</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSwitchTab('media')}
                      className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Image size={13} /> Manage Photos in Media Tab →
                    </button>
                  </div>
                </div>
              )}

              {selectedSectionId === 'news' && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">Published Articles</span>
                    <span className="text-emerald-600">{posts.length} posts</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Published articles appear dynamically here with cover photos and excerpts.</p>
                  <button
                    type="button"
                    onClick={() => onSwitchTab('blog')}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                  >
                    <Newspaper size={13} /> Write or Manage Articles →
                  </button>
                </div>
              )}

              {selectedSectionId === 'testimonials' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Parent Reviews</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          testimonials: [...(prev.testimonials || []), { name: 'Parent Name', role: 'Parent', comment: 'Great school!', rating: 5 }],
                        }))
                      }
                      className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Review
                    </button>
                  </div>
                  {(settings.testimonials || []).map((testItem, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700">Review #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({ ...prev, testimonials: prev.testimonials.filter((_, i) => i !== idx) }))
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
                          next[idx] = { ...next[idx], name: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, testimonials: next }));
                        }}
                        className="!mb-1"
                      />
                      <Input
                        placeholder="Role"
                        value={testItem.role}
                        onChange={(e) => {
                          const next = [...settings.testimonials];
                          next[idx] = { ...next[idx], role: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, testimonials: next }));
                        }}
                        className="!mb-1"
                      />
                      <Textarea
                        placeholder="Comment"
                        rows={2}
                        value={testItem.comment}
                        onChange={(e) => {
                          const next = [...settings.testimonials];
                          next[idx] = { ...next[idx], comment: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, testimonials: next }));
                        }}
                        className="!mb-0"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSectionId === 'faq' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Questions &amp; Answers</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          faqs: [...(prev.faqs || []), { q: 'New Question?', a: 'Answer details here.' }],
                        }))
                      }
                      className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add FAQ
                    </button>
                  </div>
                  {(settings.faqs || []).map((faqItem, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-slate-700">FAQ #{idx + 1}</span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateSettings((prev) => ({ ...prev, faqs: prev.faqs.filter((_, i) => i !== idx) }))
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
                          next[idx] = { ...next[idx], q: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, faqs: next }));
                        }}
                        className="!mb-1"
                      />
                      <Textarea
                        placeholder="Answer"
                        rows={2}
                        value={faqItem.a}
                        onChange={(e) => {
                          const next = [...settings.faqs];
                          next[idx] = { ...next[idx], a: e.target.value };
                          onUpdateSettings((prev) => ({ ...prev, faqs: next }));
                        }}
                        className="!mb-0"
                      />
                    </div>
                  ))}
                </div>
              )}

              {selectedSectionId === 'contact' && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600">Contact details sync from School Settings. Add social links below:</p>
                  <Input label="Facebook URL" value={settings.facebook} onChange={(e) => onUpdateSettings((prev) => ({ ...prev, facebook: e.target.value }))} />
                  <Input label="Instagram URL" value={settings.instagram} onChange={(e) => onUpdateSettings((prev) => ({ ...prev, instagram: e.target.value }))} />
                  <Input label="X / Twitter URL" value={settings.x} onChange={(e) => onUpdateSettings((prev) => ({ ...prev, x: e.target.value }))} />
                </div>
              )}

              {isCustomBlock && customBlock && (
                <div className="space-y-3">
                  <Input label="Eyebrow Tag" value={customBlock.eyebrow || ''} onChange={(e) => updateCustomBlock({ eyebrow: e.target.value })} />
                  <Input label="Block Title" value={customBlock.title || ''} onChange={(e) => updateCustomBlock({ title: e.target.value })} />
                  <Textarea label="Body Text" rows={3} value={customBlock.body || ''} onChange={(e) => updateCustomBlock({ body: e.target.value })} />

                  {customBlock.kind === 'rich_text' && (
                    <>
                      <Input label="CTA Button Label" value={customBlock.ctaLabel || ''} onChange={(e) => updateCustomBlock({ ctaLabel: e.target.value })} />
                      <Input label="CTA Target Slug" value={customBlock.ctaSlug || '/about'} onChange={(e) => updateCustomBlock({ ctaSlug: e.target.value })} />
                    </>
                  )}

                  {customBlock.kind === 'split_feature' && (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-bold uppercase text-slate-500">Feature Image</label>
                          <button type="button" onClick={() => onOpenMediaPicker(`custom:${selectedSectionId}`)} className="text-[10px] font-bold text-blue-600 hover:underline">
                            Choose from Media
                          </button>
                        </div>
                        <Input value={customBlock.imageUrl || ''} onChange={(e) => updateCustomBlock({ imageUrl: e.target.value })} />
                      </div>
                      <Select label="Image Alignment" value={customBlock.imagePosition || 'right'} onChange={(e) => updateCustomBlock({ imagePosition: e.target.value })}>
                        <option value="right">Image on Right</option>
                        <option value="left">Image on Left</option>
                      </Select>
                      <Textarea
                        label="Highlight Bullets (one per line)"
                        rows={3}
                        value={(customBlock.bullets || []).join('\n')}
                        onChange={(e) => updateCustomBlock({ bullets: e.target.value.split('\n') })}
                      />
                    </>
                  )}

                  {customBlock.kind === 'video_embed' && (
                    <Input
                      label="YouTube or Vimeo URL"
                      placeholder="https://www.youtube.com/watch?v=..."
                      value={customBlock.videoUrl || ''}
                      onChange={(e) => updateCustomBlock({ videoUrl: e.target.value })}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
