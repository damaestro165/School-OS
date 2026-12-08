import { useRef, useState } from 'react';
import { CheckCircle2, GraduationCap, Search, Share2, Trash2, Upload } from 'lucide-react';
import Input, { Textarea } from '../common/Input';
import { colorPalettes, defaultThemeConfig, websiteTemplates } from '../../constants/websiteDefaults';

export function ThemePanel({ settings, onUpdateSettings }) {
  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Design Templates</span>
          <span className="text-[11px] font-semibold text-blue-600">Switch Live</span>
        </div>
        <div className="space-y-2.5">
          {websiteTemplates.map((tpl) => {
            const active = settings.templateId === tpl.id;
            return (
              <div
                key={tpl.id}
                onClick={() => onUpdateSettings((prev) => ({ ...prev, templateId: tpl.id, primaryColor: tpl.primary }))}
                className={`cursor-pointer rounded-xl border p-3 transition-all ${
                  active ? 'border-blue-600 bg-blue-50/40 shadow-sm ring-1 ring-blue-600' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className={`mb-2 h-10 w-full rounded-lg ${tpl.themeBg} p-2 flex items-center justify-between text-white`}>
                  <span className="text-xs font-bold">{tpl.name}</span>
                  <span className="rounded bg-white/20 px-1.5 py-0.5 text-[10px] uppercase font-bold">{tpl.badge}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">{tpl.desc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Color Palettes */}
      <div className="pt-2 border-t border-slate-100 space-y-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Brand Color Palette</span>
        <div className="grid grid-cols-2 gap-1.5">
          {colorPalettes.map((pal) => (
            <button
              key={pal.name}
              type="button"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  primaryColor: pal.primary,
                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), accentColor: pal.secondary, buttonColor: pal.primary },
                }))
              }
              className={`flex items-center gap-2 rounded-xl border p-2 text-left text-xs font-bold transition-all ${
                settings.primaryColor === pal.primary
                  ? 'border-blue-600 bg-blue-50/60 text-blue-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="h-4 w-4 rounded-full shrink-0 border border-black/10" style={{ backgroundColor: pal.primary }} />
              <span className="truncate">{pal.name}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-xl border border-slate-200 p-2 bg-slate-50/50">
            <label className="block text-[10px] font-bold text-slate-500 mb-1">Primary Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={settings.primaryColor || '#1e40af'}
                onChange={(e) => onUpdateSettings((prev) => ({ ...prev, primaryColor: e.target.value }))}
                className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] font-bold text-slate-700">{settings.primaryColor || '#1e40af'}</span>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 p-2 bg-slate-50/50">
            <label className="block text-[10px] font-bold text-slate-500 mb-1">Button Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={settings.themeConfig?.buttonColor || settings.primaryColor || '#1e40af'}
                onChange={(e) =>
                  onUpdateSettings((prev) => ({
                    ...prev,
                    themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonColor: e.target.value },
                  }))
                }
                className="h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
              />
              <span className="font-mono text-[11px] font-bold text-slate-700">
                {settings.themeConfig?.buttonColor || settings.primaryColor || '#1e40af'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Typography, Radius & Font Family */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">Typography &amp; Radius</label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'sans', label: 'Modern Sans' },
            { id: 'serif', label: 'Classic Serif' },
            { id: 'rounded', label: 'Friendly' },
          ].map((ff) => (
            <button
              key={ff.id}
              type="button"
              onClick={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), fontFamily: ff.id },
                }))
              }
              className={`py-1.5 rounded-lg border text-[11px] font-bold ${
                (settings.themeConfig?.fontFamily || 'sans') === ff.id
                  ? 'border-blue-600 bg-blue-50 text-blue-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              {ff.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Base Font Scale</label>
            <select
              value={settings.themeConfig?.baseFontSize || 'base'}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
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
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Button Radius</label>
            <select
              value={settings.themeConfig?.buttonRadius || 'rounded-xl'}
              onChange={(e) =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  themeConfig: { ...(prev.themeConfig || defaultThemeConfig), buttonRadius: e.target.value },
                }))
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
            >
              <option value="rounded-none">Square (0px)</option>
              <option value="rounded-md">Soft (6px)</option>
              <option value="rounded-xl">Rounded (12px)</option>
              <option value="rounded-full">Pill</option>
            </select>
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100">
        <Input
          label="Top Announcement Bar Text"
          value={settings.announcement}
          placeholder="e.g. Admissions now open for 2026/2027"
          onChange={(e) => onUpdateSettings((prev) => ({ ...prev, announcement: e.target.value }))}
        />
      </div>
    </div>
  );
}

export function MediaPanel({ media, uploading, onUploadFiles, onUpdateMedia, onRequestDeleteMedia }) {
  const fileInputRef = useRef(null);
  const [uploadPurpose, setUploadPurpose] = useState('gallery');
  const [draggingOver, setDraggingOver] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [altDraft, setAltDraft] = useState('');
  const [purposeDraft, setPurposeDraft] = useState('general');

  const openMediaEditor = (item) => {
    setEditingMedia(item);
    setAltDraft(item.altText || '');
    setPurposeDraft(item.purpose || 'general');
  };

  return (
    <div className="space-y-3">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          onUploadFiles(e.target.files, uploadPurpose);
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
        <span className="text-[11px] font-bold text-slate-600">Upload Tag:</span>
        <select
          value={uploadPurpose}
          onChange={(e) => setUploadPurpose(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none"
        >
          <option value="gallery">Campus Gallery</option>
          <option value="hero">Hero Banner</option>
          <option value="principal">Principal Portrait</option>
          <option value="blog">Blog / Article</option>
          <option value="general">General</option>
        </select>
      </div>

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDraggingOver(true);
        }}
        onDragLeave={() => setDraggingOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDraggingOver(false);
          if (e.dataTransfer.files?.length) {
            onUploadFiles(e.dataTransfer.files, uploadPurpose);
          }
        }}
        className={`w-full rounded-xl border-2 border-dashed p-4 text-center transition-all ${
          draggingOver
            ? 'border-blue-500 bg-blue-50/70'
            : 'border-slate-300 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/20'
        }`}
      >
        <Upload className="mx-auto text-blue-600" size={20} />
        <p className="mt-1 text-xs font-bold text-slate-800">
          {uploading ? 'Uploading...' : 'Drop images here or click to browse'}
        </p>
        <p className="text-[10px] text-slate-400">Supports multiple PNG, JPG, WEBP files</p>
      </button>

      {editingMedia && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-900 truncate">{editingMedia.name}</span>
            <button type="button" onClick={() => setEditingMedia(null)} className="text-[10px] font-bold text-slate-500 hover:underline">
              Done
            </button>
          </div>
          <select
            value={purposeDraft}
            onChange={(e) => {
              setPurposeDraft(e.target.value);
              onUpdateMedia(editingMedia._id, { purpose: e.target.value, altText: altDraft });
            }}
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700"
          >
            <option value="gallery">Campus Gallery</option>
            <option value="hero">Hero Banner</option>
            <option value="principal">Principal Portrait</option>
            <option value="blog">Blog / Article</option>
            <option value="general">General</option>
          </select>
          <input
            type="text"
            value={altDraft}
            placeholder="Describe image for SEO & accessibility..."
            onChange={(e) => setAltDraft(e.target.value)}
            onBlur={() => onUpdateMedia(editingMedia._id, { purpose: purposeDraft, altText: altDraft })}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
          />
        </div>
      )}

      {media.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
          No images uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {media.map((item) => {
            const isSelected = editingMedia?._id === item._id;
            return (
              <div
                key={item._id}
                onClick={() => openMediaEditor(item)}
                className={`group relative cursor-pointer overflow-hidden rounded-xl border bg-slate-100 transition-all ${
                  isSelected ? 'border-blue-600 ring-2 ring-blue-500/30' : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <img src={item.publicUrl} alt={item.altText || item.name} className="aspect-square w-full object-cover" />
                <span className="absolute left-1.5 top-1.5 rounded bg-slate-900/75 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                  {item.purpose || 'general'}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRequestDeleteMedia(item);
                  }}
                  className="absolute right-1.5 top-1.5 rounded-lg bg-slate-900/75 p-1 text-white opacity-0 group-hover:opacity-100 hover:bg-red-600 transition-all"
                  title="Delete asset"
                >
                  <Trash2 size={11} />
                </button>
                <div className="bg-white/95 px-2 py-1 text-[10px] font-bold text-slate-700 truncate border-t border-slate-100">
                  {item.name}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function SeoPanel({ settings, school, liveUrl, onUpdateSettings }) {
  const socialPreviewImage = settings.heroImageUrl || school?.logo || '';
  let hostname = 'schoolos.app';
  try {
    hostname = new URL(liveUrl).hostname;
  } catch (_err) {
    hostname = 'schoolos.app';
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <Input
          label="Meta Title (SEO Title)"
          value={settings.metaTitle}
          onChange={(e) => onUpdateSettings((prev) => ({ ...prev, metaTitle: e.target.value }))}
        />
        <Textarea
          label="Meta Description"
          rows={3}
          value={settings.metaDescription}
          onChange={(e) => onUpdateSettings((prev) => ({ ...prev, metaDescription: e.target.value }))}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1 shadow-sm">
        <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
          <Search size={12} /> Google Search Simulator
        </span>
        <p className="text-[11px] text-emerald-700 font-mono truncate">{liveUrl}</p>
        <h4 className="text-sm font-bold text-blue-700 truncate">
          {settings.metaTitle || `${school?.name || 'School'} - Official Portal`}
        </h4>
        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
          {settings.metaDescription || 'Official school portal for admissions, news, academics, and parent updates.'}
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5 shadow-sm">
        <span className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
          <Share2 size={12} /> Social / WhatsApp Link Preview
        </span>
        <div className="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-xs">
          {socialPreviewImage ? (
            <img src={socialPreviewImage} alt="Social preview" className="aspect-video w-full object-cover" />
          ) : (
            <div className="aspect-video bg-blue-900 flex items-center justify-center text-white">
              <GraduationCap size={36} className="text-blue-300" />
            </div>
          )}
          <div className="p-2.5">
            <p className="text-xs font-bold text-slate-900 truncate">{settings.metaTitle || school?.name}</p>
            <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">{settings.metaDescription}</p>
            <span className="text-[9px] font-mono text-slate-400 mt-1 block uppercase">{hostname}</span>
          </div>
        </div>
      </div>

      {school?.customDomain && (
        <div className="rounded-xl border border-slate-200 bg-white p-3 flex items-center gap-2 text-xs">
          <CheckCircle2 size={15} className={school.customDomainVerified ? 'text-emerald-600' : 'text-amber-500'} />
          <span className="font-semibold text-slate-700">
            {school.customDomainVerified ? `Custom domain ${school.customDomain} is verified.` : `${school.customDomain} is pending DNS verification in Settings.`}
          </span>
        </div>
      )}
    </div>
  );
}
