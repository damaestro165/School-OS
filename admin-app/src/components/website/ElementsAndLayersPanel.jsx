import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  CalendarDays,
  Eye,
  EyeOff,
  GripVertical,
  HelpCircle,
  Image,
  LayoutTemplate,
  Megaphone,
  Newspaper,
  Phone,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { CUSTOM_BLOCK_TEMPLATES } from '../../constants/websiteDefaults';
import { toast } from '../../hooks/use-toast';

const builderElementCatalog = [
  {
    category: 'CORE',
    items: [
      { id: 'hero', label: 'Hero Banner', icon: LayoutTemplate, sectionId: 'hero', desc: 'Headline, subtext, photo & CTA' },
      { id: 'stats', label: 'Key Metrics', icon: Award, sectionId: 'stats', desc: 'Highlight KPI stat cards' },
      { id: 'principal', label: 'Principal Note', icon: UserCheck, sectionId: 'principal', desc: 'Leadership message & portrait' },
    ],
  },
  {
    category: 'ACADEMICS & ADMISSIONS',
    items: [
      { id: 'academics', label: 'Curricula Grid', icon: BookOpen, sectionId: 'academics', desc: 'School pathways & programs' },
      { id: 'calendar', label: 'Term Calendar', icon: CalendarDays, sectionId: 'calendar', desc: 'Synced term dates' },
      { id: 'admissions', label: 'Admissions CTA', icon: Sparkles, sectionId: 'admissions', desc: 'Online application banner' },
    ],
  },
  {
    category: 'MEDIA & COMMUNITY',
    items: [
      { id: 'gallery', label: 'Campus Gallery', icon: Image, sectionId: 'gallery', desc: 'Photos of facilities & life' },
      { id: 'news', label: 'Articles Feed', icon: Newspaper, sectionId: 'news', desc: 'School news & newsletters' },
      { id: 'announcements', label: 'Notice Board', icon: Megaphone, sectionId: 'announcements', desc: 'Live admin bulletins' },
    ],
  },
  {
    category: 'TRUST & CONVERSION',
    items: [
      { id: 'testimonials', label: 'Parent Reviews', icon: Star, sectionId: 'testimonials', desc: 'Family testimonials' },
      { id: 'faq', label: 'FAQ Accordion', icon: HelpCircle, sectionId: 'faq', desc: 'Common parent questions' },
      { id: 'contact', label: 'Contact & Social', icon: Phone, sectionId: 'contact', desc: 'Inquiry form & campus details' },
    ],
  },
];

export function ElementsPanel({
  sections,
  selectedSectionId,
  onSelectSection,
  onToggleSection,
  onAddCustomBlock,
}) {
  const [elementSearch, setElementSearch] = useState('');

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Add &amp; Edit Blocks</h3>
          <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Click to inspect</span>
        </div>
        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search blocks (Hero, Stats, Video...)"
            value={elementSearch}
            onChange={(e) => setElementSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Repeatable Custom Blocks */}
      <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/40 p-2.5">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 block">
          Insert Custom Section
        </span>
        <div className="space-y-1.5">
          {CUSTOM_BLOCK_TEMPLATES.map((tpl) => (
            <button
              key={tpl.kind}
              type="button"
              onClick={() => onAddCustomBlock(tpl)}
              className="flex w-full items-center justify-between rounded-lg border border-blue-200/80 bg-white px-2.5 py-2 text-left transition-all hover:border-blue-500 hover:shadow-xs"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">{tpl.label}</p>
                <p className="text-[10px] text-slate-500">{tpl.desc}</p>
              </div>
              <Plus size={14} className="text-blue-600 shrink-0" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        {builderElementCatalog.map((cat) => {
          const filteredItems = cat.items.filter((item) => {
            if (!elementSearch.trim()) return true;
            const q = elementSearch.toLowerCase();
            return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
          });
          if (!filteredItems.length) return null;

          return (
            <div key={cat.category} className="space-y-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">{cat.category}</span>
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
                        onSelectSection(item.sectionId);
                        if (!isSectionEnabled) onToggleSection(item.sectionId);
                        toast({ title: `${item.label} selected`, description: 'Customize it in the right inspector.' });
                      }}
                      className={`group flex flex-col items-start rounded-xl border p-2.5 text-left transition-all ${
                        isCurrent
                          ? 'border-blue-600 bg-blue-50/80 ring-1 ring-blue-500'
                          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between mb-1.5">
                        <div
                          className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                            isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 group-hover:bg-blue-100 group-hover:text-blue-700'
                          }`}
                        >
                          <ItemIcon size={15} />
                        </div>
                        <span
                          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            isSectionEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                          }`}
                        >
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
  );
}

export function LayersPanel({
  sections,
  selectedSectionId,
  onSelectSection,
  onMoveSection,
  onReorderSection,
  onToggleSection,
  onDeleteCustomBlock,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Page Section Stack</h3>
        <span className="text-[11px] font-bold text-blue-600">{sections.filter((s) => s.enabled !== false).length} Active</span>
      </div>
      <p className="text-[11px] text-slate-500">Drag rows to reorder sections or click to edit in the inspector.</p>

      <div className="space-y-1.5">
        {sections.map((sec, idx) => {
          const isSelected = selectedSectionId === sec.id;
          const isDropTarget = dragOverIndex === idx && dragIndex !== idx;
          return (
            <div
              key={sec.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverIndex(idx);
              }}
              onDragLeave={() => setDragOverIndex((curr) => (curr === idx ? null : curr))}
              onDrop={(e) => {
                e.preventDefault();
                if (dragIndex !== null && dragIndex !== idx) {
                  onReorderSection(dragIndex, idx);
                }
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setDragOverIndex(null);
              }}
              onClick={() => onSelectSection(sec.id)}
              className={`flex items-center justify-between rounded-xl border p-2.5 transition-all cursor-pointer ${
                isDropTarget
                  ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-400'
                  : isSelected
                    ? 'border-blue-500 bg-blue-50/70 shadow-sm ring-1 ring-blue-500'
                    : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <GripVertical size={14} className="text-slate-300 shrink-0 cursor-grab" />
                <span className={`text-xs font-bold truncate ${isSelected ? 'text-blue-900' : 'text-slate-800'}`}>
                  {sec.title}
                </span>
                {sec.type === 'custom' && (
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-bold text-indigo-700">Custom</span>
                )}
              </div>

              <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onMoveSection(idx, -1)}
                  className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  title="Move Up"
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  disabled={idx === sections.length - 1}
                  onClick={() => onMoveSection(idx, 1)}
                  className="rounded p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                  title="Move Down"
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleSection(sec.id)}
                  className={`rounded p-1 transition-colors ${
                    sec.enabled !== false ? 'text-blue-600 hover:text-blue-800' : 'text-slate-300 hover:text-slate-500'
                  }`}
                  title={sec.enabled !== false ? 'Hide Section' : 'Show Section'}
                >
                  {sec.enabled !== false ? <Eye size={14} /> : <EyeOff size={14} />}
                </button>
                {sec.type === 'custom' && (
                  <button
                    type="button"
                    onClick={() => onDeleteCustomBlock(sec.id)}
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                    title="Delete custom block"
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
