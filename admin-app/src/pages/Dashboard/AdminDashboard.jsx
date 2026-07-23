import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart2,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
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

function FinancialBarChart({ data }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);
  const hasData = Array.isArray(data) && data.some((item) => Number(item.collected || 0) > 0);

  if (!hasData) {
    return (
      <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm font-medium text-slate-500">
        No payment collections recorded yet.
      </div>
    );
  }
  
  const maxVal = Math.max(...data.map(d => d.collected), 1000);
  const chartHeight = 160;
  const chartWidth = 500;
  const padding = { top: 20, right: 20, bottom: 30, left: 50 };
  
  const graphHeight = chartHeight - padding.top - padding.bottom;
  const graphWidth = chartWidth - padding.left - padding.right;
  
  const barWidth = 35;
  const barSpacing = data.length > 1 ? (graphWidth - (barWidth * data.length)) / (data.length - 1) : 0;
  const singleBarOffset = data.length === 1 ? (graphWidth - barWidth) / 2 : 0;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
        <defs>
          <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="barHoverGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#2563eb" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
          const y = padding.top + graphHeight * (1 - ratio);
          return (
            <g key={i}>
              <line 
                x1={padding.left} 
                y1={y} 
                x2={chartWidth - padding.right} 
                y2={y} 
                stroke="#e2e8f0" 
                strokeDasharray="4 4" 
              />
              <text 
                x={padding.left - 10} 
                y={y + 4} 
                textAnchor="end" 
                className="text-[10px] fill-slate-400 font-medium"
              >
                ${Math.round((maxVal * ratio) / 1000)}k
              </text>
            </g>
          );
        })}
        
        {/* Bars */}
        {data.map((item, index) => {
          const barHeight = (item.collected / maxVal) * graphHeight;
          const x = padding.left + singleBarOffset + index * (barWidth + barSpacing);
          const y = padding.top + graphHeight - barHeight;
          const isHovered = hoveredIndex === index;
          
          return (
            <g 
              key={index}
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                rx="6"
                fill={isHovered ? "url(#barHoverGrad)" : "url(#barGrad)"}
                className="transition-all duration-300"
              />
              <text
                x={x + barWidth / 2}
                y={chartHeight - 8}
                textAnchor="middle"
                className="text-[11px] fill-slate-500 font-semibold"
              >
                {item.month}
              </text>
            </g>
          );
        })}
        
        {/* Baseline */}
        <line 
          x1={padding.left} 
          y1={padding.top + graphHeight} 
          x2={chartWidth - padding.right} 
          y2={padding.top + graphHeight} 
          stroke="#cbd5e1" 
          strokeWidth="1"
        />
      </svg>
      
      {/* Tooltip */}
      {hoveredIndex !== null && (
        <div 
          className="absolute bg-slate-950 text-white text-xs rounded-lg px-2.5 py-1.5 shadow-md font-semibold z-10 -translate-x-1/2 -translate-y-full transition-all duration-150 pointer-events-none"
          style={{
            left: `${((padding.left + singleBarOffset + hoveredIndex * (barWidth + barSpacing) + barWidth / 2) / chartWidth) * 100}%`,
            top: `${((padding.top + graphHeight - (data[hoveredIndex].collected / maxVal) * graphHeight - 10) / chartHeight) * 100}%`
          }}
        >
          {data[hoveredIndex].month}: ${Math.round(data[hoveredIndex].collected).toLocaleString()}
        </div>
      )}
    </div>
  );
}

function GenderDonutChart({ enrollment, maleCount: propMaleCount, femaleCount: propFemaleCount }) {
  const femaleCount = typeof propFemaleCount === 'number' ? propFemaleCount : 0;
  const maleCount = typeof propMaleCount === 'number' ? propMaleCount : 0;
  const chartTotal = Math.max(maleCount + femaleCount, Number(enrollment || 0));
  
  const femalePercentage = chartTotal > 0 ? Math.round((femaleCount / chartTotal) * 100) : 0;
  const malePercentage = chartTotal > 0 ? Math.round((maleCount / chartTotal) * 100) : 0;
  
  const radius = 35;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  
  const femaleOffset = circumference * (1 - femalePercentage / 100);
  const maleOffset = circumference * (1 - malePercentage / 100);
  
  return (
    <div className="flex items-center justify-around gap-4 p-2">
      <div className="relative w-24 h-24">
        <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="transparent"
            stroke="#e2e8f0"
            strokeWidth={strokeWidth}
          />
          {chartTotal > 0 && (
            <>
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#ec4899"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={femaleOffset}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                fill="transparent"
                stroke="#3b82f6"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference}
                strokeDashoffset={maleOffset}
                strokeLinecap="round"
                transform={`rotate(${(femalePercentage / 100) * 360} 50 50)`}
                className="transition-all duration-500 ease-out"
              />
            </>
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-slate-800">{chartTotal}</span>
          <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider">Total</span>
        </div>
      </div>
      
      <div className="space-y-1 text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-pink-500" />
          <div>
            <p className="font-semibold text-slate-700">Female: {femalePercentage}%</p>
            <p className="text-[10px] text-slate-400 font-medium">{femaleCount} students</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-500" />
          <div>
            <p className="font-semibold text-slate-700">Male: {malePercentage}%</p>
            <p className="text-[10px] text-slate-400 font-medium">{maleCount} students</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function EnrollmentLineChart({ data }) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const chartData = useMemo(
    () => (Array.isArray(data) ? data.map((item) => ({
      term: item.month || item.label || '',
      count: Number(item.count || 0),
    })) : []),
    [data]
  );

  const hasData = chartData.some((item) => item.count > 0);

  if (!hasData) {
    return (
      <div className="flex h-28 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-sm font-medium text-slate-500">
        No enrollment history yet.
      </div>
    );
  }

  const maxVal = Math.max(...chartData.map(d => d.count), 20);
  const chartHeight = 120;
  const chartWidth = 320;
  const padding = { top: 15, right: 15, bottom: 20, left: 35 };
  
  const graphHeight = chartHeight - padding.top - padding.bottom;
  const graphWidth = chartWidth - padding.left - padding.right;
  
  const points = chartData.map((d, i) => {
    const x = chartData.length > 1 ? padding.left + (i / (chartData.length - 1)) * graphWidth : padding.left + graphWidth / 2;
    const y = padding.top + graphHeight - (d.count / maxVal) * graphHeight;
    return { x, y, term: d.term, count: d.count };
  });
  
  const pathD = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x} ${p.y}`;
    const prev = points[i - 1];
    const cpX1 = prev.x + (p.x - prev.x) / 3;
    const cpY1 = prev.y;
    const cpX2 = prev.x + (2 * (p.x - prev.x)) / 3;
    const cpY2 = p.y;
    return `${acc} C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p.x} ${p.y}`;
  }, '');

  const areaD = points.length > 0 
    ? `${pathD} L ${points[points.length - 1].x} ${padding.top + graphHeight} L ${points[0].x} ${padding.top + graphHeight} Z`
    : '';

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-auto">
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
          </linearGradient>
        </defs>
        
        {areaD && <path d={areaD} fill="url(#areaGrad)" />}
        
        {pathD && (
          <path 
            d={pathD} 
            fill="none" 
            stroke="#3b82f6" 
            strokeWidth="2.5" 
            strokeLinecap="round" 
          />
        )}
        
        {[0, 0.5, 1].map((ratio, i) => {
          const y = padding.top + graphHeight * (1 - ratio);
          return (
            <line 
              key={i}
              x1={padding.left} 
              y1={y} 
              x2={chartWidth - padding.right} 
              y2={y} 
              stroke="#f1f5f9" 
              strokeWidth="1"
            />
          );
        })}

        {points.map((p, i) => (
          <g 
            key={i}
            onMouseEnter={() => setHoveredPoint(i)}
            onMouseLeave={() => setHoveredPoint(null)}
            className="cursor-pointer"
          >
            <circle
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill="#ffffff"
              stroke="#3b82f6"
              strokeWidth="2"
            />
            {hoveredPoint === i && (
              <circle
                cx={p.x}
                cy={p.y}
                r="6.5"
                fill="#3b82f6"
                fillOpacity="0.15"
              />
            )}
            <text
              x={p.x}
              y={chartHeight - 4}
              textAnchor="middle"
              className="text-[9px] fill-slate-400 font-semibold"
            >
              {p.term}
            </text>
          </g>
        ))}
      </svg>
      
      {hoveredPoint !== null && (
        <div 
          className="absolute bg-slate-950 text-white text-[9px] rounded px-1.5 py-0.5 shadow font-semibold z-10 -translate-x-1/2 -translate-y-full transition-all duration-150 pointer-events-none"
          style={{
            left: `${(points[hoveredPoint].x / chartWidth) * 100}%`,
            top: `${((points[hoveredPoint].y - 8) / chartHeight) * 100}%`
          }}
        >
          {points[hoveredPoint].count}
        </div>
      )}
    </div>
  );
}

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
  {
    key: 'subjectsConfigured',
    label: 'Subjects Configured',
    icon: ClipboardList,
    accent: 'bg-sky-100 text-sky-600',
    format: (value) => Number(value || 0).toLocaleString(),
    helper: 'Subjects available for class setup',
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
  const [activeTab, setActiveTab] = useState('overview');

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

  const financialData = Array.isArray(dashboardData?.collectionTrend) ? dashboardData.collectionTrend : [];
  const enrollmentTrend = Array.isArray(dashboardData?.enrollmentTrend) ? dashboardData.enrollmentTrend : [];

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

      <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm overflow-x-auto">
        {[
          { id: 'overview', label: 'Overview', icon: BarChart2 },
          { id: 'financial', label: 'Financial Analytics', icon: Wallet },
          { id: 'academic', label: 'Academic Analytics', icon: Users },
          { id: 'system', label: 'System & Access', icon: Globe },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition whitespace-nowrap ${
                isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}>
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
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

          <div className="grid grid-cols-1 lg:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm col-span-1">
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
          </div>
        </div>
      )}

      {activeTab === 'financial' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-heading font-extrabold text-slate-900">
                    Financial Revenue Collections Trend
                  </h2>
                  <p className="text-sm text-slate-500">6-Month collections overview.</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Outstanding Balance</span>
                  <p className="text-lg font-bold text-amber-600">
                    ${Number(dashboardData?.outstandingFees || 0).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <FinancialBarChart data={financialData} />
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
              <h2 className="text-xl font-heading font-extrabold text-slate-900 mb-4">Collection Breakdown</h2>
              <div className="space-y-4 flex-1">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Total Collected</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    ${Number(financialData.reduce((sum, item) => sum + (item.collected || 0), 0)).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Outstanding Balance</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    ${Number(dashboardData?.outstandingFees || 0).toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Collection Rate</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {(() => {
                      const collected = financialData.reduce((sum, item) => sum + (item.collected || 0), 0);
                      const outstanding = Number(dashboardData?.outstandingFees || 0);
                      const total = collected + outstanding;
                      return total > 0 ? Math.round((collected / total) * 100) : 0;
                    })()}%
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Monthly Average</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    ${financialData.length > 0 ? Number(financialData.reduce((sum, item) => sum + (item.collected || 0), 0) / financialData.length).toLocaleString() : 0}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'academic' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div className="mb-4">
                <h2 className="text-xl font-heading font-extrabold text-slate-900">
                  Student Population Dynamics
                </h2>
                <p className="text-sm text-slate-500">Enrollment growth and gender balance.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
                <div className="sm:border-r sm:border-slate-100 pr-2 flex justify-center">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider text-center">Gender Demographics</p>
                    <GenderDonutChart
                      enrollment={Number(dashboardData?.totalEnrollment || 0)}
                      maleCount={Number(dashboardData?.maleStudents || 0)}
                      femaleCount={Number(dashboardData?.femaleStudents || 0)}
                    />
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-2 tracking-wider text-center sm:text-left">Enrollment Growth</p>
                  <EnrollmentLineChart data={enrollmentTrend} />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col">
              <h2 className="text-xl font-heading font-extrabold text-slate-900 mb-4">Academic Summary</h2>
              <div className="space-y-4 flex-1">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Total Enrollment</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {Number(dashboardData?.totalEnrollment || 0).toLocaleString()}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-500">Male Students</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {Number(dashboardData?.maleStudents || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-500">Female Students</p>
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {Number(dashboardData?.femaleStudents || 0).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-500">Classes</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {Number(dashboardData?.classes || dashboardData?.totalClasses || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-500">Subjects</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {Number(dashboardData?.subjectsConfigured || 0).toLocaleString()}
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-medium text-slate-500">Attendance</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {Number(dashboardData?.averageAttendance || 0)}%
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === 'system' && (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-heading font-extrabold text-slate-900 mb-4">Platform Information</h2>
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Current Term</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {currentTerm}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">School Name</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {school?.name || 'Not available'}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-500">Active Staff</p>
                  <p className="mt-1 text-xl font-bold text-slate-900">
                    {Number(dashboardData?.activeStaff || 0).toLocaleString()}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
