import { Mail, Phone, UserPlus, X, Image as ImageIcon } from 'lucide-react';
import Button from '../common/Button';

export function MediaPickerModal({ open, media, onSelect, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-lg font-heading font-extrabold text-slate-900">Select Image from Media Library</h3>
            <p className="text-xs text-slate-500">Choose an image uploaded to your school library.</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>

        <div className="mt-5">
          {media.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center">
              <ImageIcon className="mx-auto text-slate-400" size={32} />
              <p className="mt-2 text-sm font-bold text-slate-700">No images uploaded yet</p>
              <p className="text-xs text-slate-400">Upload images in the Media tab to select them here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {media.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => onSelect(item.publicUrl)}
                  className="group overflow-hidden rounded-xl border border-slate-200 text-left transition-all hover:border-blue-500 hover:ring-2 hover:ring-blue-500/20"
                >
                  <div className="aspect-video bg-slate-100 overflow-hidden">
                    <img src={item.publicUrl} alt={item.altText || item.name} className="h-full w-full object-cover transition-transform group-hover:scale-105" />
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
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

export function InquiryDetailModal({ inquiry, school, onClose, onUpdateStatus, onConvertInquiry }) {
  if (!inquiry) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-heading font-extrabold text-slate-900">{inquiry.name}</h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase ${
                  inquiry.status === 'enrolled'
                    ? 'bg-emerald-100 text-emerald-800'
                    : inquiry.status === 'contacted'
                      ? 'bg-blue-100 text-blue-800'
                      : inquiry.status === 'archived'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-amber-100 text-amber-800'
                }`}
              >
                {inquiry.status || 'new'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Received on {new Date(inquiry.createdAt).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</span>
              <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{inquiry.email || 'None'}</p>
              {inquiry.email && (
                <a
                  href={`mailto:${inquiry.email}?subject=Regarding your inquiry at ${school?.name || 'our school'}`}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline"
                >
                  <Mail size={12} /> Send Email Response
                </a>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</span>
              <p className="text-xs font-semibold text-slate-800 truncate mt-0.5">{inquiry.phone || 'None'}</p>
              {inquiry.phone && (
                <a href={`tel:${inquiry.phone}`} className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:underline">
                  <Phone size={12} /> Call Prospect
                </a>
              )}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Inquiry Message</label>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed min-h-[90px]">
              {inquiry.message || 'No message content provided.'}
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">Update Lead Status</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'new', label: 'New Lead', color: 'border-amber-300 bg-amber-50 text-amber-900' },
                { id: 'contacted', label: 'Contacted', color: 'border-blue-300 bg-blue-50 text-blue-900' },
                { id: 'enrolled', label: 'Enrolled', color: 'border-emerald-300 bg-emerald-50 text-emerald-900' },
                { id: 'archived', label: 'Archived', color: 'border-slate-300 bg-slate-50 text-slate-700' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onUpdateStatus(inquiry._id, st.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all text-center ${
                    inquiry.status === st.id
                      ? `${st.color} ring-2 ring-blue-500/30`
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
          <Button icon={UserPlus} onClick={() => onConvertInquiry(inquiry)}>
            Enroll Student
          </Button>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
