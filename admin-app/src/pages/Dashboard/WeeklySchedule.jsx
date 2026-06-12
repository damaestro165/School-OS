import { useEffect, useState } from 'react';
import { Calendar, Clock } from 'lucide-react';
import { portalService } from '../../services';

const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function WeeklySchedule() {
  const [scheduleData, setScheduleData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    portalService.getStudentDashboard()
      .then((res) => setScheduleData(Array.isArray(res.data?.schedule) ? res.data.schedule : []))
      .catch((err) => {
        console.error('Error fetching schedule data:', err);
        setScheduleData([]);
      })
      .finally(() => setLoading(false));
  }, []);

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
            Published timetable entries for your assigned class.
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
    </div>
  );
}
