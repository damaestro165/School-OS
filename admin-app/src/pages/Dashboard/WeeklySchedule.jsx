import { useState, useEffect } from 'react';
import { Printer, Download, CalendarPlus, ChevronRight } from 'lucide-react';
import Button from '../../components/common/Button';
import { portalService } from '../../services';

// Mock schedule data for the visual blocks
const blocks = [
  // col 1 is Time, days are col 2-6
  // Math (Mon/Wed 8:00-9:45)
  { day: 2, startHour: 8, duration: 1.75, title: 'Math', room: 'Room 301', teacher: 'Mr. Anderson', color: 'bg-blue-100 border-l-4 border-blue-500 text-blue-700' },
  { day: 4, startHour: 8, duration: 1.75, title: 'Math', room: 'Room 301', teacher: 'Mr. Anderson', color: 'bg-blue-100 border-l-4 border-blue-500 text-blue-700' },
  // History (Tue 9:00-10:45)
  { day: 3, startHour: 9, duration: 1.75, title: 'History', room: 'Room 204', teacher: 'Mrs. Roberts', color: 'bg-orange-100 border-l-4 border-orange-500 text-orange-700' },
  // Physics (Mon 10:00-11:15, Fri 9:30-10:45)
  { day: 2, startHour: 10, duration: 1.25, title: 'Physics', room: 'Lab 2', teacher: 'Dr. Chen', color: 'bg-purple-100 border-l-4 border-purple-500 text-purple-700' },
  { day: 6, startHour: 9.5, duration: 1.25, title: 'Physics', room: 'Lab 2', teacher: 'Dr. Chen', color: 'bg-purple-100 border-l-4 border-purple-500 text-purple-700' },
  // Literature (Tue 10:00-11:15)
  { day: 3, startHour: 10, duration: 1.25, title: 'Literature', room: 'Lib Hall', teacher: 'Mr. Lewis', color: 'bg-rose-100 border-l-4 border-rose-500 text-rose-700' },
  // Chemistry (Wed 10:00-11:30)
  { day: 4, startHour: 10, duration: 1.5, title: 'Chemistry Lab', room: 'Science Lab 4', teacher: 'Mr. White', color: 'bg-emerald-100 border-l-4 border-emerald-500 text-emerald-700' },
  // Comp Sci (Mon 11:00-12:30, Thu 10:00-11:30)
  { day: 2, startHour: 11, duration: 1.5, title: 'Comp Sci', room: 'Lab 105', teacher: 'Ms. Carter', color: 'bg-teal-100 border-l-4 border-teal-500 text-teal-700' },
  { day: 5, startHour: 10, duration: 1.5, title: 'Comp Sci', room: 'Lab 105', teacher: 'Ms. Carter', color: 'bg-teal-100 border-l-4 border-teal-500 text-teal-700' },
  // Art (Thu 9:00-10:30)
  { day: 5, startHour: 9, duration: 1.5, title: 'Art', room: 'Studio B', teacher: 'Ms. Palette', color: 'bg-indigo-100 border-l-4 border-indigo-500 text-indigo-700' },
  // Phys Ed (Fri 8:00-9:30)
  { day: 6, startHour: 8, duration: 1.5, title: 'Phys Ed', room: 'Gym', teacher: 'Coach B.', color: 'bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700' },
];

const timeline = [
  { time: 'NOW (09:00 - 10:00)', title: 'World History', room: 'Room 204', person: 'Mrs. Roberts', color: 'bg-emerald-50 border-emerald-500', dot: 'bg-emerald-500', line: 'border-emerald-500', text: 'text-slate-900', active: true },
  { time: '11:00 AM - 12:00 PM', title: 'Lunch Break', room: 'Cafeteria', person: '', color: 'bg-slate-50 border-transparent', dot: 'bg-slate-300', line: 'border-slate-100', text: 'text-slate-900', active: false },
  { time: '12:00 PM - 01:00 PM', title: 'English Literature', room: 'Library Hall', person: 'Mr. Lewis', color: 'bg-slate-50 border-transparent', dot: 'bg-slate-300', line: 'border-slate-100', text: 'text-slate-900', active: false },
  { time: '02:00 PM - 03:30 PM', title: 'Varsity Soccer Practice', room: 'Field A', person: 'Coach Mike', color: 'bg-slate-50 border-transparent', dot: 'bg-slate-300', line: 'border-transparent', text: 'text-slate-900', active: false },
];

export default function WeeklySchedule() {
  const [scheduleData, setScheduleData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    portalService.getStudentDashboard()
      .then(res => setScheduleData(res.data?.schedule || []))
      .catch(err => console.error("Error fetching schedule data:", err))
      .finally(() => setLoading(false));
  }, []);

  const times = [8, 9, 10, 11, 12, 13, 14, 15];
  const formatTime = (h) => `${h === 12 ? 12 : h % 12}:00 ${h >= 12 ? 'PM' : 'AM'}`;
  const rowHeight = 100; // px per hour

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const currentBlocks = scheduleData?.length ? scheduleData.map(s => {
    const dayMap = { "Monday": 2, "Tuesday": 3, "Wednesday": 4, "Thursday": 5, "Friday": 6 };
    const startMatch = s.time.match(/(\d+):(\d+)\s*(AM|PM)/i);
    let startHour = 8;
    if (startMatch) {
      let h = parseInt(startMatch[1]);
      if (startMatch[3].toUpperCase() === 'PM' && h !== 12) h += 12;
      startHour = h + (parseInt(startMatch[2]) / 60);
    }
    return {
      day: dayMap[s.day] || 2,
      startHour,
      duration: 1.5,
      title: s.subject,
      room: s.room,
      teacher: s.teacher,
      color: `bg-${s.color || 'blue'}-100 border-l-4 border-${s.color || 'blue'}-500 text-${s.color || 'blue'}-700`
    };
  }) : blocks;

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-slate-900">
            Weekly Class Schedule 📅
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">Plan your week efficiently and stay on top of your classes.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" icon={Printer} className="font-semibold bg-white border-slate-200 text-slate-700">Print Schedule</Button>
          <Button variant="primary" icon={Download} className="font-semibold shadow-sm">Download PDF</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* Calendar Grid (Left 3 cols) */}
        <div className="xl:col-span-3 bg-white rounded-xl border border-slate-100 shadow-sm overflow-x-auto relative min-w-[700px]">
          {/* Header Row */}
          <div className="grid grid-cols-6 border-b border-slate-100">
            <div className="p-4 text-center font-extrabold text-[10px] text-slate-400 uppercase tracking-widest self-center flex-1">TIME</div>
            {[
              { d: 'Mon', d2: 'Oct 23' },
              { d: 'Tue', d2: 'Oct 24', active: true },
              { d: 'Wed', d2: 'Oct 25' },
              { d: 'Thu', d2: 'Oct 26' },
              { d: 'Fri', d2: 'Oct 27' }
            ].map((day) => (
              <div key={day.d} className="p-4 text-center border-l border-slate-50 flex-1">
                <p className={`text-[15px] font-extrabold ${day.active ? 'text-blue-600' : 'text-slate-900'}`}>{day.d}</p>
                <p className={`text-[12px] font-semibold mt-0.5 ${day.active ? 'text-blue-500' : 'text-slate-400'}`}>{day.d2}</p>
              </div>
            ))}
          </div>

          {/* Grid Body */}
          <div className="relative" style={{ height: `${times.length * rowHeight}px` }}>
            {/* Background Lines & Time Labels */}
            {times.map((t, i) => (
              <div key={t} className="grid grid-cols-6 absolute w-full" style={{ top: `${i * rowHeight}px`, height: rowHeight }}>
                {/* Time Label */}
                <div className="border-b border-r border-slate-50 flex items-start justify-center pt-2">
                  <span className="text-[11px] font-bold text-slate-400 -translate-y-1/2 bg-white px-2 mt-[-4px]">{formatTime(t)}</span>
                </div>
                {/* 5 Day cells */}
                {[1,2,3,4,5].map(d => (
                  <div key={d} className={`border-b border-r border-slate-50 border-dashed ${d===2 ? 'bg-blue-50/10' : ''}`} />
                ))}
              </div>
            ))}

            {/* Event Blocks absolutely positioned */}
            {currentBlocks.map((b, i) => {
              const top = (b.startHour - times[0]) * rowHeight;
              const height = b.duration * rowHeight;
              const left = `${(b.day - 1) * (100 / 6)}%`;
              const width = `${100 / 6}%`;

              return (
                <div 
                  key={i} 
                  className="absolute p-1 z-10 hover:z-20 transition-all hover:scale-[1.02]"
                  style={{ top: `${top}px`, height: `${height}px`, left, width }}
                >
                  <div className={`w-full h-full rounded-md p-2.5 flex flex-col justify-start ${b.color} shadow-sm overflow-hidden`}>
                    <p className="text-[12px] font-extrabold leading-tight mb-1">{b.title}</p>
                    <p className="text-[10px] font-bold opacity-80">{b.room}</p>
                    <p className="text-[10px] font-bold opacity-80">{b.teacher}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Sync Calendar */}
          <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
            <h2 className="text-lg font-heading font-extrabold text-slate-900 mb-2">Sync Calendar</h2>
            <p className="text-[13px] font-medium text-slate-500 mb-5 leading-relaxed">Connect your schedule with external calendars.</p>
            <div className="space-y-3">
              <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-xl text-[13px] font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                <span className="w-4 h-4 bg-[url('https://www.svgrepo.com/show/475656/google-color.svg')] bg-cover shrink-0" /> Sync to Google
              </button>
              <button className="w-full flex items-center justify-center gap-2 py-2.5 border border-slate-200 rounded-xl text-[13px] font-bold text-slate-700 hover:bg-slate-50 transition-colors">
                <span className="w-4 h-4 bg-[url('https://www.svgrepo.com/show/303115/microsoft-outlook-1-logo.svg')] bg-cover shrink-0" /> Sync to Outlook
              </button>
            </div>
          </div>

          {/* Today's Agenda */}
          <div className="bg-white rounded-xl border border-slate-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Today's Agenda</h2>
              <span className="bg-blue-50 text-blue-600 font-extrabold text-[11px] px-2 py-1 rounded-md tracking-wider uppercase">Tue, Oct 24</span>
            </div>
            
            <div className="ml-2 mt-2">
              {timeline.map((item, i) => (
                <div key={i} className={`relative border-l-2 pl-6 pb-6 ${item.line} last:pb-0`}>
                  {/* Dot */}
                  <div className={`absolute w-2.5 h-2.5 rounded-full -left-[6px] top-1.5 ring-4 ring-white ${item.dot}`} />
                  
                  {/* Content */}
                  <span className={`text-[10px] font-extrabold uppercase ${item.active ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {item.time}
                  </span>
                  
                  <div className={`mt-2 p-4 rounded-xl border ${item.color}`}>
                    <p className={`text-[14px] font-extrabold mb-1.5 ${item.text}`}>{item.title}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-[12px] font-medium text-slate-500">{item.room}</p>
                      {item.person && <p className="text-[12px] font-semibold text-slate-600">{item.person}</p>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
