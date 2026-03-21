import { useState, useEffect } from 'react';
import { BookOpen, Calendar, Mail, FileText, Sparkles, Bookmark, LifeBuoy, Users } from 'lucide-react';
import Button from '../../components/common/Button';
import { portalService } from '../../services';
import useAuthStore from '../../store/authStore';

// Mock Data for Assessments Timeline
const assessments = [
  { day: 'TOMORROW', type: 'ESSAY', title: 'History Term Paper', due: 'Due by 11:59 PM', pill: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
  { day: 'FRIDAY, OCT 27', type: 'LAB', title: 'Physics Lab Report', due: 'Weekly submission', pill: 'bg-orange-100 text-orange-700', dot: 'bg-orange-500' },
  { day: 'MONDAY, OCT 30', type: 'EXAM', title: 'Algebra Midterm', due: 'In-class Examination', pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-300' },
  { day: 'NOV 2', type: 'QUIZ', title: 'Literature Quiz', due: 'Modernism Module', pill: 'bg-slate-100 text-slate-600', dot: 'bg-slate-300' },
];

const miniSchedule = {
  MON: [
    { time: '08:30 - 09:45', name: 'Physics I', room: 'Room 402', bg: 'bg-blue-50', fg: 'text-slate-900', sub: 'text-slate-500' },
    { time: '10:00 - 11:15', name: 'Advanced Algebra', room: 'Room 105', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' }
  ],
  TUE: [
    { time: '08:30 - 09:45', name: 'Literature', room: 'Lab B', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' },
    { time: '10:00 - 11:15', name: 'History 101', room: 'Room 303', bg: 'bg-blue-600', fg: 'text-white', sub: 'text-blue-100', active: true },
    { time: '13:00 - 14:15', name: 'Computer Science', room: 'Lab C', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' }
  ],
  WED: [
    { time: '08:30 - 09:45', name: 'Physics I', room: 'Room 402', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' },
    { time: '10:00 - 11:15', name: 'Advanced Algebra', room: 'Room 105', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' }
  ],
  THU: [
    { time: '09:00 - 10:30', name: 'Physical Education', room: 'Gymnasium', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' },
    { time: '11:00 - 12:30', name: 'Art History', room: 'Studio 4', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' }
  ],
  FRI: [
    { time: '08:30 - 11:00', name: 'Physics Lab', room: 'Lab A', bg: 'bg-slate-50', fg: 'text-slate-900', sub: 'text-slate-500' },
    { time: '13:00 - 14:15', name: 'Weekly Quiz', room: 'Online', bg: 'bg-blue-50', fg: 'text-slate-900', sub: 'text-slate-500' }
  ]
};

export default function StudentDashboard() {
  const { user } = useAuthStore();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    portalService.getStudentDashboard()
      .then(res => setDashboardData(res.data))
      .catch(err => console.error("Error fetching student dashboard:", err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const currentAssessments = dashboardData?.upcomingAssessments || assessments;
  const currentAnnouncements = dashboardData?.announcements || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-slate-900">
            Welcome back, {user?.firstName || 'Alex'}! 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1 font-medium">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} • Academic Semester 1
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="primary" icon={FileText} className="font-semibold shadow-sm">Submit Assignment</Button>
          <Button variant="outline" icon={Mail} className="font-semibold bg-white border-slate-200">Contact Teachers</Button>
        </div>
      </div>

      {/* Top Value Props / Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Attendance Ring */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 flex flex-row items-center gap-5 shadow-sm">
          <div className="relative w-16 h-16 flex items-center justify-center rounded-full border-4 border-slate-100 border-t-blue-600 border-r-blue-600 border-b-blue-600">
            <span className="text-lg font-extrabold text-slate-900">{dashboardData?.attendancePercent || 0}%</span>
          </div>
          <div>
            <p className="text-[13px] font-medium text-slate-500 mb-0.5">My Attendance %</p>
            <p className="text-[20px] font-extrabold text-slate-900 leading-tight">On Track</p>
            <p className="text-[11px] font-bold text-emerald-500 mt-1">↗ +2% from last month</p>
          </div>
        </div>

        {/* Latest Exam Grade */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 flex flex-row items-center gap-5 shadow-sm">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-blue-50 text-blue-600 text-[24px] font-extrabold">
            A-
          </div>
          <div>
            <p className="text-[13px] font-medium text-slate-500 mb-0.5">Latest Exam Grade</p>
            <p className="text-[20px] font-extrabold text-slate-900 leading-tight">Physics I</p>
            <p className="text-[12px] font-medium text-slate-400 mt-1">Class Average: B</p>
          </div>
        </div>

        {/* Outstanding Fees */}
        <div className="bg-white rounded-xl border border-slate-100 p-6 flex flex-row items-center gap-5 shadow-sm">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-orange-50 text-orange-500">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          </div>
          <div>
            <p className="text-[13px] font-medium text-slate-500 mb-0.5">Outstanding Fees</p>
            <p className="text-[20px] font-extrabold text-slate-900 leading-tight">${(dashboardData?.outstandingFees || 0).toLocaleString()}</p>
            <button className="text-[12px] font-bold text-orange-600 mt-1 hover:underline">Pay Now</button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Col (Schedule + Tips) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Schedule */}
          <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-heading font-extrabold flex items-center gap-2 text-slate-900">
                <FileText size={18} className="text-blue-500" /> Weekly Class Schedule
              </h2>
              <button className="text-[13px] font-bold text-blue-600 hover:text-blue-700">View Full Schedule</button>
            </div>
            <div className="grid grid-cols-5 gap-4">
              {['MON', 'TUE', 'WED', 'THU', 'FRI'].map((day) => (
                <div key={day} className="flex flex-col gap-3">
                  <div className="text-center font-bold text-[11px] text-slate-500 mb-1">{day}</div>
                  {miniSchedule[day].map((slot, i) => (
                    <div 
                      key={i} 
                      className={`${slot.bg} rounded-xl p-3 relative ${slot.active ? 'shadow-md shadow-blue-500/20' : ''}`}
                    >
                      {slot.active && (
                        <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-white" />
                      )}
                      <p className={`text-[10px] font-bold mb-1 ${slot.active ? 'text-blue-200' : 'text-slate-500'}`}>{slot.time}</p>
                      <p className={`text-[12px] font-extrabold leading-tight mb-1 ${slot.fg}`}>{slot.name}</p>
                      <p className={`text-[11px] font-medium ${slot.sub}`}>{slot.room}</p>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Announcements */}
            <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-heading font-extrabold flex items-center gap-2 text-slate-900 mb-6">
                <BookOpen size={18} className="text-blue-500" /> School Announcements
              </h2>
              <div className="relative border-l-2 border-slate-100 ml-2 space-y-6 pb-2">
                <div className="relative pl-6">
                  <div className="absolute w-2.5 h-2.5 bg-blue-500 rounded-full -left-[6px] top-1.5 ring-4 ring-white" />
                  <p className="text-[13px] font-extrabold text-slate-900 mb-1">Inter-School Sports Meet 2023</p>
                  <p className="text-[12px] font-medium text-slate-500 leading-relaxed">Registrations open until Friday. Contact the sports department for more details.</p>
                </div>
                <div className="relative pl-6">
                  <div className="absolute w-2 h-2 bg-slate-300 rounded-full -left-[5px] top-1.5 ring-4 ring-white" />
                  <p className="text-[13px] font-extrabold text-slate-900 mb-1">New Library Catalog System</p>
                  <p className="text-[12px] font-medium text-slate-500 leading-relaxed">Access now available through dashboard. Tutorials available in resources.</p>
                </div>
              </div>
            </div>

            {/* Academic Tip */}
            <div className="bg-blue-600 rounded-xl p-6 text-white shadow-sm relative overflow-hidden flex flex-col justify-between">
              <div className="absolute -right-4 top-1/2 -translate-y-1/2 w-48 h-48 bg-white/10 rounded-full blur-xl pointer-events-none" />
              <div className="absolute right-6 top-6 opacity-20"><Sparkles size={80} /></div>
              
              <div>
                <h2 className="text-lg font-heading font-extrabold flex items-center gap-2 text-white mb-4">
                  <Sparkles size={18} /> Academic Tip
                </h2>
                <p className="text-[14px] font-medium text-blue-50 italic leading-relaxed">
                  "Remember to review your Physics notes before Friday's lab session. Research shows active recall increases retention by 40%!"
                </p>
              </div>
              <button className="mt-8 self-start px-4 py-2 bg-blue-500 hover:bg-blue-400 rounded-lg text-[11px] font-extrabold uppercase tracking-wide transition-colors relative z-10">
                Learn Study Skills
              </button>
            </div>
          </div>
        </div>

        {/* Right Col */}
        <div className="space-y-6">
          {/* Assessments */}
          <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm flex flex-col h-[400px]">
            <h2 className="text-lg font-heading font-extrabold flex items-center gap-2 text-slate-900 mb-6">
              <Calendar size={18} className="text-blue-500" /> Upcoming Assessments
            </h2>
            <div className="relative border-l border-slate-100 ml-2 space-y-6 flex-1 overflow-auto pl-6">
              {assessments.map((a, i) => (
                <div key={i} className="relative">
                  <div className={`absolute w-2.5 h-2.5 ${a.dot} rounded-full -left-[29px] top-1.5 ring-4 ring-white`} />
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-extrabold uppercase text-slate-500">{a.day}</span>
                    <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded px ${a.pill}`}>
                      {a.type}
                    </span>
                  </div>
                  <p className="text-[13px] font-extrabold text-slate-900">{a.title}</p>
                  <p className="text-[12px] font-medium text-slate-500 mt-0.5">{a.due}</p>
                </div>
              ))}
            </div>
            <button className="w-full mt-4 py-2.5 border border-slate-200 rounded-xl text-[13px] font-bold text-slate-700 hover:bg-slate-50 transition-colors">
              View Academic Calendar
            </button>
          </div>

          {/* Quick Resources */}
          <div className="bg-white border border-slate-100 rounded-xl p-6 shadow-sm">
            <h2 className="text-base font-heading font-extrabold flex items-center gap-2 text-slate-900 mb-4">
              <Bookmark size={16} className="text-blue-500" /> Quick Resources
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { name: 'Library', icon: Bookmark },
                { name: 'Support', icon: LifeBuoy },
                { name: 'Policies', icon: FileText },
                { name: 'Clubs', icon: Users },
              ].map((res) => (
                <button key={res.name} className="flex flex-col items-center justify-center p-4 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 transition-colors group">
                  <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-2 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <res.icon size={20} />
                  </div>
                  <span className="text-[11px] font-extrabold text-slate-700 uppercase">{res.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
