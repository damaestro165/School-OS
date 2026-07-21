import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Eye, Send, XCircle } from 'lucide-react';
import { portalService } from '../../services';
import Button from '../../components/common/Button';
import { toast } from '../../hooks/use-toast';
import useAuthStore from '../../store/authStore';

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

function getSuggestionStatus(status) {
  if (status === 'approved') return { label: 'Approved', icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (status === 'rejected') return { label: 'Rejected', icon: XCircle, className: 'bg-red-50 text-red-700 border-red-200' };
  if (status === 'seen') return { label: 'Seen by admin', icon: Eye, className: 'bg-blue-50 text-blue-700 border-blue-200' };
  return { label: 'Pending review', icon: Clock, className: 'bg-amber-50 text-amber-700 border-amber-200' };
}

export default function WeeklySchedule() {
  const role = useAuthStore((state) => state.user?.role);
  const [scheduleData, setScheduleData] = useState([]);
  const [suggestionLog, setSuggestionLog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [suggestion, setSuggestion] = useState('');

  useEffect(() => {
    const scheduleRequest = role === 'teacher' ? portalService.getTeacherDashboard() : portalService.getStudentDashboard();
    const requests = [
      scheduleRequest,
      role === 'teacher' ? portalService.getTimetableSuggestions().catch(() => ({ data: [] })) : Promise.resolve({ data: [] }),
    ];

    Promise.all(requests)
      .then(([scheduleRes, suggestionRes]) => {
        setScheduleData(Array.isArray(scheduleRes.data?.schedule) ? scheduleRes.data.schedule : []);
        setSuggestionLog(Array.isArray(suggestionRes.data) ? suggestionRes.data : []);
      })
      .catch((err) => {
        console.error('Error fetching schedule data:', err);
        setScheduleData([]);
      })
      .finally(() => setLoading(false));
  }, [role]);

  const submitSuggestion = () => {
    if (!suggestion.trim()) return;
    portalService.submitTimetableSuggestion(suggestion.trim())
      .then(async () => {
        toast({
          variant: 'success',
          title: 'Timetable suggestion noted',
          description: 'An administrator will need to approve timetable modifications.',
        });
        setSuggestion('');
        const res = await portalService.getTimetableSuggestions().catch(() => ({ data: [] }));
        setSuggestionLog(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        toast({
          variant: 'destructive',
          title: 'Failed to submit suggestion',
          description: err.response?.data?.error || 'Something went wrong.',
        });
      });
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <div>
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-slate-900">
            Weekly Class Schedule
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Published timetable entries for your assigned class or teaching load.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-6 shadow-sm">
        {scheduleData.length ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
            {weekDays.map((dayName) => {
              const dayBlocks = scheduleData.filter((block) => block.day === dayName || block.dayName === dayName);

              return (
                <div key={dayName} className="space-y-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <h2 className="border-b border-slate-200 pb-1.5 text-center text-sm font-black text-slate-800">
                    {dayName}
                  </h2>

                  {dayBlocks.length ? (
                    dayBlocks.map((block, index) => (
                      <div
                        key={block.id || `${dayName}-${index}`}
                        className="rounded-xl border border-slate-200/80 border-l-4 border-l-blue-500 bg-white p-3 shadow-sm"
                      >
                        <p className="flex items-center gap-1 text-[11px] font-extrabold text-slate-400">
                          <Clock size={11} /> {block.time || 'Time not set'}
                        </p>
                        <p className="mt-1 text-xs font-extrabold text-slate-800">
                          {block.subject || block.title || 'Lesson name not set'}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-500">
                          <span>{block.room || 'Room not set'}</span>
                          <span className="max-w-[80px] truncate">{block.teacher || 'Teacher not set'}</span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-4 text-center text-[11px] text-slate-400">No published lessons</p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Calendar size={28} />
            </div>
            <h2 className="text-base font-extrabold text-slate-900">No schedule published</h2>
            <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
              Timetable entries will appear here after the school publishes them.
            </p>
          </div>
        )}
      </div>

      {role === 'teacher' ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-heading font-extrabold text-slate-900">Suggest Timetable Edit</h2>
          <p className="mt-1 text-sm text-slate-500">Suggestions are reviewed by school administration before any timetable change is official.</p>
          <textarea
            value={suggestion}
            onChange={(event) => setSuggestion(event.target.value)}
            className="mt-4 min-h-[120px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-300 focus:bg-white"
            placeholder="Describe the class, subject, time, and proposed change."
          />
          <div className="mt-4 flex justify-end">
            <Button icon={Send} onClick={submitSuggestion}>Submit Suggestion</Button>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">Suggestion Log</h3>
            <div className="mt-3 space-y-3">
              {suggestionLog.length ? suggestionLog.map((item) => {
                const status = getSuggestionStatus(item.status);
                const StatusIcon = status.icon;
                return (
                  <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <p className="text-sm font-medium text-slate-700">{item.suggestion}</p>
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${status.className}`}>
                        <StatusIcon size={12} /> {status.label}
                      </span>
                    </div>
                    <p className="mt-2 text-xs font-medium text-slate-400">
                      Sent {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'recently'}
                    </p>
                  </div>
                );
              }) : (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">No timetable edit suggestions sent yet.</p>
              )}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
