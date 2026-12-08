import { Download, Mail, Phone, Search, Trash2, UserPlus, X } from 'lucide-react';
import Button from '../common/Button';
import { Badge } from '../common/Badge';

function statusVariant(status) {
  if (status === 'enrolled') return 'success';
  if (status === 'contacted') return 'info';
  if (status === 'archived') return 'secondary';
  return 'warning';
}

function statusLabel(status) {
  if (status === 'enrolled') return 'Enrolled';
  if (status === 'contacted') return 'Contacted';
  if (status === 'archived') return 'Archived';
  return 'New';
}

export default function InquiriesPanel({
  inquiries,
  filteredInquiries,
  inquiryFilter,
  setInquiryFilter,
  inquirySearch,
  setInquirySearch,
  inquiryLoading,
  onExportCsv,
  onSelectInquiry,
  onUpdateStatus,
  onConvertInquiry,
  onDeleteInquiry,
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads, parents, email..."
            value={inquirySearch}
            onChange={(e) => setInquirySearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-7 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          {inquirySearch && (
            <button
              type="button"
              onClick={() => setInquirySearch('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X size={12} />
            </button>
          )}
        </div>
        <Button variant="outline" size="sm" icon={Download} onClick={onExportCsv} title="Download Inquiries CSV">
          CSV
        </Button>
      </div>

      <div className="flex flex-wrap gap-1">
        {[
          { id: 'all', label: 'All', count: inquiries.length },
          { id: 'new', label: 'New', count: inquiries.filter((i) => i.status === 'new').length },
          { id: 'contacted', label: 'Contacted', count: inquiries.filter((i) => i.status === 'contacted').length },
          { id: 'enrolled', label: 'Enrolled', count: inquiries.filter((i) => i.status === 'enrolled').length },
          { id: 'archived', label: 'Archived', count: inquiries.filter((i) => i.status === 'archived').length },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setInquiryFilter(item.id)}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold capitalize transition-colors ${
              inquiryFilter === item.id ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>{item.label}</span>
            <span className={`rounded-full px-1 text-[9px] font-black ${inquiryFilter === item.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'}`}>
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {inquiryLoading ? (
        <div className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-400">
          Loading admission leads...
        </div>
      ) : filteredInquiries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
          {inquirySearch ? 'No inquiries matching your search' : 'No inquiries in this folder'}
        </div>
      ) : (
        <div className="space-y-2">
          {filteredInquiries.map((inq) => (
            <div key={inq._id} className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 hover:border-slate-300 transition-all shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 truncate">{inq.name}</span>
                <Badge variant={statusVariant(inq.status)}>{statusLabel(inq.status)}</Badge>
              </div>
              {inq.subject && <p className="text-[11px] font-semibold text-slate-700 truncate">{inq.subject}</p>}
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">{inq.message}</p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px]">
                <div className="flex items-center gap-2">
                  <a href={`mailto:${inq.email}`} className="text-blue-600 hover:text-blue-800" title={`Email ${inq.email}`}>
                    <Mail size={13} />
                  </a>
                  {inq.phone && (
                    <a href={`tel:${inq.phone}`} className="text-emerald-600 hover:text-emerald-800" title={`Call ${inq.phone}`}>
                      <Phone size={13} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectInquiry(inq)}
                    className="text-[10px] font-bold text-slate-500 hover:text-blue-600 underline"
                  >
                    Details
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={inq.status}
                    onChange={(e) => onUpdateStatus(inq._id, e.target.value)}
                    className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 border-none cursor-pointer focus:outline-none"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="enrolled">Enrolled</option>
                    <option value="archived">Archived</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => onConvertInquiry(inq)}
                    className="flex items-center gap-1 rounded bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 transition-colors"
                    title="Convert to Enrolled Student"
                  >
                    <UserPlus size={11} /> Enroll
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteInquiry(inq._id)}
                    className="text-slate-400 hover:text-red-600 p-0.5"
                    title="Delete Lead"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
