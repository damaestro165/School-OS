import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  FileCheck2,
  FileText,
  Globe,
  Megaphone,
  Users,
  Wallet,
} from 'lucide-react';
import Button from '../../components/common/Button';
import PageLoader from '../../components/common/PageLoader';
import { settingsService } from '../../services';
import useAuthStore from '../../store/authStore';

const statCards = [
  {
    key: 'totalEnrollment',
    label: 'Total Enrollment',
    icon: Users,
    accent: 'bg-blue-100 text-blue-600',
    format: (value) => Number(value || 0).toLocaleString(),
    helper: 'Active students in the school',
  },
  {
    key: 'outstandingFees',
    label: 'Outstanding Fees',
    icon: Wallet,
    accent: 'bg-amber-100 text-amber-600',
    format: (value) => `$${Number(value || 0).toLocaleString()}`,
    helper: 'Unpaid balances awaiting collection',
  },
  {
    key: 'averageAttendance',
    label: 'Average Attendance',
    icon: CheckCircle2,
    accent: 'bg-emerald-100 text-emerald-600',
    format: (value) => `${Number(value || 0)}%`,
    helper: 'Attendance across recorded classes',
  },
  {
    key: 'activeStaff',
    label: 'Active Staff',
    icon: Briefcase,
    accent: 'bg-violet-100 text-violet-600',
    format: (value) => Number(value || 0).toLocaleString(),
    helper: 'Teachers and staff currently active',
  },
];

const formatDate = (value, options = {}) => {
  if (!value) return 'Not available';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
};

const getActivityIcon = (text = '') => {
  const normalized = text.toLowerCase();

  if (normalized.includes('payment') || normalized.includes('fee')) {
    return { icon: Wallet, accent: 'bg-emerald-100 text-emerald-600' };
  }

  if (normalized.includes('enrollment') || normalized.includes('student')) {
    return { icon: Users, accent: 'bg-blue-100 text-blue-600' };
  }

  if (normalized.includes('result') || normalized.includes('grade')) {
    return { icon: FileCheck2, accent: 'bg-violet-100 text-violet-600' };
  }

  return { icon: Megaphone, accent: 'bg-slate-100 text-slate-600' };
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const school = useAuthStore((state) => state.school);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    settingsService
      .getDashboardStats()
      .then((res) => {
        if (!ignore) {
          setDashboardData(res.data || {});
          setError('');
        }
      })
      .catch((err) => {
        console.error('Error fetching dashboard data:', err);
        if (!ignore) {
          setError(err.response?.data?.error || 'Unable to load dashboard data right now.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  const currentStats = useMemo(
    () =>
      statCards.map((card) => ({
        ...card,
        value: card.format(dashboardData?.[card.key]),
        progress:
          card.key === 'averageAttendance'
            ? Math.min(Math.max(Number(dashboardData?.averageAttendance || 0), 0), 100)
            : null,
      })),
    [dashboardData]
  );

  const pendingResults = dashboardData?.pendingResults || { count: 0, classes: [] };
  const currentTerm = dashboardData?.term || 'No active term';
  const operationalAlerts = Array.isArray(dashboardData?.operationalAlerts) ? dashboardData.operationalAlerts : [];
  const recentActivities = Array.isArray(dashboardData?.recentActivities)
    ? dashboardData.recentActivities
    : [];

  if (loading) {
    return <PageLoader label="Loading admin dashboard..." />;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-red-900">
        <h1 className="text-lg font-heading font-extrabold">Admin dashboard unavailable</h1>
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

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-900">
            Admin Overview <BarChart2 className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}{' '}
            | {currentTerm}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            icon={FileText}
            className="bg-white font-semibold"
            onClick={() => navigate('/dashboard/finances')}
          >
            Review Finances
          </Button>
          <Button
            variant="primary"
            icon={CalendarCheck}
            className="font-semibold"
            onClick={() => navigate('/dashboard/academics')}
          >
            Manage Sessions
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {currentStats.map((card) => (
          <div
            key={card.key}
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
              {card.progress !== null && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${card.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <div>
              <h2 className="text-xl font-heading font-extrabold text-slate-900">
                Results Approval Queue
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Review teacher submissions that still need admin approval.
              </p>
            </div>
            <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
              {pendingResults.count} pending
            </div>
          </div>

          {pendingResults.count > 0 ? (
            <div className="divide-y divide-slate-100">
              {pendingResults.classes.map((row) => (
                <div
                  key={row.classId || row.className}
                  className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-lg font-bold text-slate-900">{row.className}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {row.submissions} submission{row.submissions === 1 ? '' : 's'} waiting
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm text-slate-500">
                      Last updated {formatDate(row.latestSubmittedAt)}
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/dashboard/results-review')}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Review <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6">
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <FileCheck2 className="mx-auto text-emerald-500" size={28} />
                <p className="mt-3 text-lg font-bold text-slate-900">No pending result approvals</p>
                <p className="mt-1 text-sm text-slate-500">
                  New result submissions will appear here when teachers send them in.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <h2 className="text-xl font-heading font-extrabold text-slate-900">Recent Activity</h2>
            <button
              type="button"
              onClick={() => navigate('/dashboard/students')}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              Open records
            </button>
          </div>
          <div className="space-y-5 p-6">
            {recentActivities.length > 0 ? (
              recentActivities.map((activity) => {
                const meta = getActivityIcon(activity.action);
                const ActivityIcon = meta.icon;

                return (
                  <div key={activity.id} className="flex items-start gap-4">
                    <div className={`rounded-full p-2.5 ${meta.accent}`}>
                      <ActivityIcon size={16} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-sm font-bold text-slate-900">{activity.action}</p>
                        <span className="whitespace-nowrap text-xs font-medium text-slate-400">
                          {activity.time}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-500">{activity.author}</p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-slate-500">No recent activity has been recorded yet.</p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Operational Alerts</h2>
            <p className="mt-1 text-sm text-slate-500">A quick check of configuration gaps that still need admin attention.</p>
          </div>
          <button type="button" onClick={() => navigate('/dashboard/settings')} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
            Review setup
          </button>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {operationalAlerts.length > 0 ? (
            operationalAlerts.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">{item.label}</p>
                <p className={`mt-2 text-2xl font-extrabold ${item.severity === 'warning' ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {item.count}
                </p>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 md:col-span-2 xl:col-span-4">
              <p className="text-sm font-semibold text-slate-700">No operational alerts to show.</p>
              <p className="mt-1 text-sm text-slate-500">Configuration checks will appear here when data is available.</p>
            </div>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <ClipboardList size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Quick Actions</h2>
              <p className="text-sm text-slate-500">Jump into common admin workflows.</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard/students')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Student records
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/results-review')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Results review
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/staff')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Staff management
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/finances')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Fee collection
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/academics')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Academic sessions
              <ChevronRight size={16} className="text-slate-400" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/dashboard/attendance')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Attendance management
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
            <button
              type="button"
              onClick={() => navigate('/dashboard/reports')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Reports
              <ChevronRight size={16} className="text-slate-400" />
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-heading font-extrabold text-slate-900">Admin Snapshot</h2>
          <p className="mt-1 text-sm text-slate-500">A quick read on current school operations.</p>
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Pending result approvals</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{pendingResults.count}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Attendance health</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                {Number(dashboardData?.averageAttendance || 0)}%
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Outstanding balances</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">
                ${Number(dashboardData?.outstandingFees || 0).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/dashboard/attendance')}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
            >
              Open attendance register
              <Clock3 size={16} className="text-slate-400" />
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
              <Globe size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Domain & Access</h2>
              <p className="text-sm text-slate-500">Manage your school entry points.</p>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Platform subdomain</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {school?.subdomain ? `${school.subdomain}.schoolos.app` : 'Not configured'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Custom domain</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {school?.customDomain || 'Not configured'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Verification status</p>
              <p className="mt-1 text-base font-bold capitalize text-slate-900">
                {(school?.domainStatus || 'subdomain_only').replaceAll('_', ' ')}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            className="mt-5 w-full bg-white font-semibold"
            onClick={() => navigate('/dashboard/settings')}
          >
            Open School Settings
          </Button>
        </section>
      </div>
    </div>
  );
}
