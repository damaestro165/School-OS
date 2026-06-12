import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users, BookOpen, ClipboardList, Calendar,
  ChevronRight,
  AlertCircle, Bell, CheckCircle2,
  Megaphone, BarChart2, FileCheck2,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { portalService } from '../../services';
import useAuthStore from '../../store/authStore';

const PRIORITY_MAP = {
  URGENT:    { color: 'text-red-600',     bg: 'bg-red-50',     icon: AlertCircle },
  IMPORTANT: { color: 'text-amber-600',   bg: 'bg-amber-50',   icon: Bell },
  GENERAL:   { color: 'text-blue-600',    bg: 'bg-blue-50',    icon: Megaphone },
};

const LEVEL_COLORS = {
  NURSERY:          'bg-pink-100 text-pink-700',
  PRIMARY:          'bg-emerald-100 text-emerald-700',
  JUNIOR_SECONDARY: 'bg-blue-100 text-blue-700',
  SENIOR_SECONDARY: 'bg-violet-100 text-violet-700',
};

const normalizePriority = (value) => String(value || 'GENERAL').toUpperCase();

const formatDate = (value) => {
  if (!value) return 'Not available';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString();
};

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    portalService
      .getTeacherDashboard()
      .then((res) => {
        if (!ignore) {
          setData(res.data || {});
          setError('');
        }
      })
      .catch((err) => {
        console.error('Teacher dashboard error:', err);
        if (!ignore) {
          setError(err.response?.data?.error || 'Unable to load teacher dashboard data right now.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return <PageLoader label="Loading teacher dashboard..." />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-red-900">
        <h1 className="text-lg font-heading font-extrabold">Teacher dashboard unavailable</h1>
        <p className="mt-2 text-sm">{error}</p>
        <Button
          variant="outline"
          className="mt-4 bg-white font-semibold"
          onClick={() => window.location.reload()}
        >
          Try Again
        </Button>
      </div>
    );
  }

  const {
    myClassesCount = 0,
    mySubjectsCount = 0,
    pendingResultsCount = 0,
    attendancePercent,
    myClasses = [],
    mySubjects = [],
    classTeacherOf = [],
    pendingResults = [],
    announcements = [],
    currentTerm = 'Current Term',
  } = data || {};

  const firstName = user?.firstName || 'Teacher';
  const today = new Date();
  const dateStr = today.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const statCards = [
    {
      label: 'My Classes',
      value: myClassesCount,
      helper: `${myClasses.reduce((sum, c) => sum + (c.studentCount || 0), 0)} total students`,
      icon: Users,
      accent: 'bg-blue-100 text-blue-600',
    },
    {
      label: 'My Subjects',
      value: mySubjectsCount,
      helper: mySubjects.slice(0, 2).map((s) => s.name).join(', ') || 'None assigned',
      icon: BookOpen,
      accent: 'bg-emerald-100 text-emerald-600',
    },
    {
      label: 'Pending Results',
      value: pendingResultsCount,
      helper: pendingResultsCount > 0 ? 'Awaiting admin approval' : 'All results submitted',
      icon: ClipboardList,
      accent: 'bg-amber-100 text-amber-600',
    },
    {
      label: "Today's Attendance",
      value: attendancePercent !== null ? `${attendancePercent}%` : '--',
      helper: attendancePercent !== null ? 'Across your classes' : 'Not yet recorded',
      icon: CheckCircle2,
      accent: 'bg-violet-100 text-violet-600',
      progress: attendancePercent === null ? null : Math.min(Math.max(Number(attendancePercent || 0), 0), 100),
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-900">
            Good morning, {firstName} <BarChart2 className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {dateStr} | {currentTerm}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            icon={Calendar}
            className="bg-white font-semibold"
            onClick={() => navigate('/dashboard/attendance')}
          >
            Open Register
          </Button>
          <Button
            variant="primary"
            icon={Users}
            className="font-semibold"
            onClick={() => navigate('/dashboard/attendance')}
          >
            Take Attendance
          </Button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-4">
              <div className={`rounded-xl p-3 ${card.accent}`}>
                <card.icon size={20} />
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="text-3xl font-extrabold text-slate-900">{card.value}</p>
              </div>
            </div>
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="text-sm text-slate-500">{card.helper}</p>
              {card.progress !== null && card.progress !== undefined && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                      style={{ width: `${Math.min(card.progress, 100)}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Main Grid: Classes + Results */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* My Classes */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <div>
              <h2 className="text-xl font-heading font-extrabold text-slate-900">
                My Classes
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Classes assigned to you this term
              </p>
            </div>
            <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
              {myClassesCount} classes
            </div>
          </div>

          {myClasses.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {myClasses.map((cls) => (
                <div
                  key={cls.classId}
                  className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4">
                    <div className={`rounded-xl px-3 py-2 text-xs font-bold ${LEVEL_COLORS[cls.level] || 'bg-slate-100 text-slate-600'}`}>
                      {(cls.level || '').replace(/_/g, ' ')}
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-900">{cls.name}</p>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {cls.studentCount} student{cls.studentCount !== 1 ? 's' : ''} enrolled
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard/attendance')}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    View <ChevronRight size={16} />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6">
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <Users className="mx-auto text-slate-400" size={28} />
                <p className="mt-3 text-lg font-bold text-slate-900">No classes assigned yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Ask your administrator to assign you to classes.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Pending Results */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <h2 className="text-xl font-heading font-extrabold text-slate-900">Results Queue</h2>
            <div className="rounded-full bg-amber-50 px-4 py-2 text-sm font-bold text-amber-700">
              {pendingResultsCount} pending
            </div>
          </div>
          <div className="space-y-5 p-6">
            {pendingResults.length > 0 ? (
              pendingResults.map((pr) => (
                <div key={pr.classId} className="flex items-start gap-4">
                  <div className="rounded-full bg-amber-100 p-2.5 text-amber-600">
                    <FileCheck2 size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm font-bold text-slate-900">{pr.className}</p>
                      <Badge variant="warning">{pr.total} pending</Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      Last updated {formatDate(pr.latestUpdate)}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <CheckCircle2 className="mx-auto text-emerald-500" size={28} />
                <p className="mt-3 text-lg font-bold text-slate-900">All clear!</p>
                <p className="mt-1 text-sm text-slate-500">No pending results to review.</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Announcements + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Announcements */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-heading font-extrabold text-slate-900">Announcements</h2>
            <button
              type="button"
              onClick={() => navigate('/dashboard/announcements')}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              View all
            </button>
          </div>
          {announcements.length > 0 ? (
            <div className="space-y-4">
              {announcements.map((a) => {
                const priority = normalizePriority(a.priority);
                const meta = PRIORITY_MAP[priority] || PRIORITY_MAP.GENERAL;
                const Icon = meta.icon;
                return (
                  <div key={a.id} className="flex items-start gap-4 pb-4 border-b border-slate-100 last:border-0 last:pb-0">
                    <div className={`rounded-xl p-2.5 ${meta.bg} shrink-0`}>
                      <Icon size={16} className={meta.color} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className={`text-[10px] font-bold uppercase tracking-wider ${meta.color}`}>
                          {priority}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatDate(a.publishedAt)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-800">{a.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{a.message}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No announcements yet.</p>
          )}
        </section>

        {/* Quick Actions */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Quick Actions</h2>
              <p className="text-sm text-slate-500">Common teacher tasks</p>
            </div>
          </div>
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard/attendance')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Take Attendance
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/results-review')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Enter/Review Results
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/announcements')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Announcements
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </section>
      </div>

      {/* My Subjects */}
      {mySubjects.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-heading font-extrabold text-slate-900 mb-4">My Subjects</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {mySubjects.map((subj) => (
              <div
                key={subj.subjectId}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="rounded-lg bg-emerald-100 p-2 text-emerald-600">
                  <BookOpen size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{subj.name}</p>
                  {subj.code && <p className="text-xs text-slate-500">{subj.code}</p>}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 pt-4 border-t border-slate-100">
        <p>&copy; {new Date().getFullYear()} School OS Platform</p>
        <div className="flex gap-4 mt-2 sm:mt-0">
          <a href="#" className="hover:text-slate-600">Privacy Policy</a>
          <a href="#" className="hover:text-slate-600">Terms of Service</a>
          <a href="#" className="hover:text-slate-600">Help Center</a>
        </div>
      </footer>
    </div>
  );
}
