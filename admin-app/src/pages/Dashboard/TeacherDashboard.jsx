import { useState } from 'react';
import {
  Users, BookOpen, ClipboardList, Calendar,
  ChevronLeft, ChevronRight, Clock, MapPin,
  AlertCircle, Bell, CheckCircle2, ArrowUpRight,
  Upload, Play, Send,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

/* ── timetable data ── */
const days = ['MON', 'TUE', 'WED', 'THU', 'FRI'];
const slots = [
  { time: '09:00 - 10:00', classes: ['Math G10', 'Math G10', 'Math G10', 'Algebra G11', 'Geometry G9'] },
  { time: '10:15 - 11:15', classes: ['Prep Period', 'Algebra G11', 'Prep Period', 'Geometry G9', 'Prep Period'] },
  { time: '11:30 - 12:30', classes: ['Geometry G9', 'Algebra G11', 'Algebra G11', 'Math G10', 'Algebra G11'] },
];

/* ── results submission ── */
const results = [
  { title: 'Grade 10 Math Midterm', due: 'Due by Friday, Oct 27', status: 'IN PROGRESS', statusColor: 'info', progress: 75, graded: '24/32', action: 'Continue' },
  { title: 'Algebra Quiz 3', due: 'Overdue by 1 day', status: 'OVERDUE', statusColor: 'danger', progress: 10, graded: '3/28', action: 'Start Now' },
  { title: 'Geometry Weekly Test', due: 'Due in 4 days', status: 'NOT STARTED', statusColor: 'gray', progress: 0, graded: '0/30', action: 'Upload' },
];

/* ── announcements ── */
const announcements = [
  { type: 'URGENT',  time: '2h ago',     title: 'Emergency Faculty Meeting',      desc: 'All teachers must attend the brief meeting in the Auditorium at 3:15 PM regarding upcoming events.', color: 'text-danger-600', bgIcon: 'bg-danger-50', link: 'Read more' },
  { type: 'GENERAL', time: 'Yesterday',  title: 'Annual Science Fair 2023',        desc: 'Project registration for the Science Fair is now open. Encourage students to submit by Oct 31.',       color: 'text-info-600',   bgIcon: 'bg-info-50',   link: 'View details' },
  { type: 'UPDATE',  time: '2 days ago', title: 'New Lesson Planning Tool',        desc: 'The v2.1 update for the lesson planner is now live with enhanced AI suggestions.',                     color: 'text-success-600', bgIcon: 'bg-success-50', link: 'Try it out' },
];

/* ── upcoming classes ── */
const upcoming = [
  { title: 'Advanced Algebra', grade: 'Grade 11 • Section B', room: 'Room 405', time: '11:30 AM', color: 'bg-secondary-100' },
  { title: 'Geometry Essentials', grade: 'Grade 9 • Section A', room: 'Room 201', time: '01:45 PM', color: 'bg-primary-100' },
];

export default function TeacherDashboard() {
  const todayIndex = 1; // Tuesday

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">Good morning, Mr. Smith</h1>
          <p className="page-subtitle">Tuesday, October 24th, 2023 • Term 2, Week 4</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" icon={Calendar}>My Schedule</Button>
          <Button variant="primary" icon={Users}>Take Attendance</Button>
        </div>
      </div>

      {/* Top row: stat cards + results panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: stat cards */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Attendance */}
          <div className="stat-card card-hover flex-col items-start">
            <div className="flex items-center justify-between w-full">
              <p className="text-xs font-medium text-slate-500">Today's Attendance</p>
              <div className="p-2 rounded-xl bg-info-50"><Users size={16} className="text-info-600" /></div>
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-1">94%<span className="text-sm text-success-600 ml-1 font-medium">↑2%</span></p>
            <p className="text-xs text-slate-400 mt-0.5">282 of 300 students present</p>
          </div>
          {/* Classes Today */}
          <div className="stat-card card-hover flex-col items-start">
            <div className="flex items-center justify-between w-full">
              <p className="text-xs font-medium text-slate-500">Classes Today</p>
              <div className="p-2 rounded-xl bg-success-50"><BookOpen size={16} className="text-success-600" /></div>
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-1">5 <span className="text-sm text-slate-400 font-medium">Assigned</span></p>
            <p className="text-xs text-slate-400 mt-0.5">Next: Grade 10 Math (11:30)</p>
          </div>
          {/* Pending Results */}
          <div className="stat-card card-hover flex-col items-start">
            <div className="flex items-center justify-between w-full">
              <p className="text-xs font-medium text-slate-500">Pending Results</p>
              <div className="p-2 rounded-xl bg-warning-50"><ClipboardList size={16} className="text-warning-600" /></div>
            </div>
            <p className="text-3xl font-bold text-slate-800 mt-1">3 <span className="text-sm text-warning-500 font-medium">Due soon</span></p>
            <p className="text-xs text-slate-400 mt-0.5">Latest: Physics Quiz 2</p>
          </div>
        </div>

        {/* Right: Results Submission */}
        <div className="card p-5">
          <h2 className="text-base font-heading font-bold text-slate-800 mb-4">Results Submission</h2>
          <div className="space-y-4">
            {results.map((r, i) => (
              <div key={i} className="pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold text-slate-800">{r.title}</p>
                  <Badge variant={r.statusColor}>{r.status}</Badge>
                </div>
                <p className="text-xs text-slate-400 mb-1.5">{r.due}</p>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1.5">
                  <div
                    className={`h-full rounded-full ${r.statusColor === 'danger' ? 'bg-danger-500' : r.statusColor === 'info' ? 'bg-info-500' : 'bg-slate-300'}`}
                    style={{ width: `${r.progress}%` }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">{r.graded} students graded</span>
                  <button className={`text-xs font-semibold ${r.statusColor === 'danger' ? 'text-danger-600' : 'text-info-600'}`}>
                    {r.action}
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-3 text-center text-sm text-slate-500 hover:text-slate-700 py-2 border-t border-slate-100">
            View All Submissions
          </button>
        </div>
      </div>

      {/* Timetable + Announcements */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Timetable */}
        <div className="lg:col-span-3 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-heading font-bold text-slate-800">Weekly Timetable</h2>
            <div className="flex items-center gap-2">
              <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><ChevronLeft size={16} /></button>
              <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><ChevronRight size={16} /></button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-400 uppercase w-24">Time</th>
                  {days.map((d, i) => (
                    <th key={d} className={`px-3 py-2 text-center text-xs font-semibold uppercase ${i === todayIndex ? 'text-info-600' : 'text-slate-400'}`}>
                      {d}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {slots.map((slot) => (
                  <tr key={slot.time} className="border-t border-slate-50">
                    <td className="px-3 py-3 text-xs text-slate-400 whitespace-nowrap">{slot.time}</td>
                    {slot.classes.map((cls, ci) => {
                      const isToday = ci === todayIndex;
                      const isHighlight = isToday && cls !== 'Prep Period';
                      return (
                        <td key={ci} className="px-1.5 py-2 text-center">
                          <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            isHighlight
                              ? 'bg-info-500 text-white'
                              : cls === 'Prep Period'
                                ? 'bg-slate-50 text-slate-400'
                                : 'bg-slate-50 text-slate-700'
                          }`}>
                            {cls}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Announcements */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-heading font-bold text-slate-800">Announcements</h2>
            <span className="w-6 h-6 rounded-full bg-success-500 text-white text-xs flex items-center justify-center font-bold">2</span>
          </div>
          <div className="space-y-4">
            {announcements.map((a, i) => (
              <div key={i} className="pb-4 border-b border-slate-50 last:border-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-xl ${a.bgIcon} shrink-0 mt-0.5`}>
                    {a.type === 'URGENT' ? <AlertCircle size={16} className="text-danger-600" />
                      : a.type === 'GENERAL' ? <Calendar size={16} className="text-info-600" />
                      : <CheckCircle2 size={16} className="text-success-600" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-[10px] font-bold uppercase tracking-wider ${a.color}`}>{a.type}</span>
                      <span className="text-[10px] text-slate-400">{a.time}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-800">{a.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{a.desc}</p>
                    <button className={`text-xs font-medium mt-1 ${a.color}`}>{a.link}</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upcoming Classes */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-heading font-bold text-slate-800">Upcoming Classes Today</h2>
          <button className="text-xs font-medium text-info-600">View Full Day</button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {upcoming.map((u, i) => (
            <div key={i} className="card card-hover p-5 flex items-start gap-4">
              <div className={`w-14 h-14 rounded-xl ${u.color} flex items-center justify-center shrink-0`}>
                <BookOpen size={22} className="text-slate-600" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-800">{u.title}</p>
                <p className="text-xs text-slate-400">{u.grade}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                  <span className="flex items-center gap-1"><MapPin size={12} /> {u.room}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {u.time}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-100">
        <p>© 2023 School OS Platform • Version 2.4.0</p>
        <div className="flex gap-4 mt-2 sm:mt-0">
          <a href="#" className="hover:text-slate-600">Privacy Policy</a>
          <a href="#" className="hover:text-slate-600">Terms of Service</a>
          <a href="#" className="hover:text-slate-600">Help Center</a>
        </div>
      </footer>
    </div>
  );
}
