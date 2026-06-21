import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CreditCard,
  Download,
  GraduationCap,
  Mail,
  Phone,
  School,
  UserSquare2,
  Wallet,
  Printer,
  Calendar,
  Clock,
  TrendingUp,
  MapPin,
  ShieldAlert,
  ArrowRight,
  Info,
  LayoutDashboard,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { toast } from '../../hooks/use-toast';
import { portalService, resultService } from '../../services';
import useAuthStore from '../../store/authStore';

// Helper for formatting date
function formatDate(value, options = {}) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

// Helper for currency
function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

// Helper for priorities
function getPriorityVariant(priority) {
  if (priority === 'urgent') return 'danger';
  if (priority === 'important') return 'warning';
  return 'primary';
}

// Circular Progress Ring Component for Dashboard Stats
function CircularProgressRing({ value, max = 100, size = 72, strokeWidth = 6, colorClass = "text-blue-600", bgClass = "text-slate-100" }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const percentage = Math.min(Math.max(0, value), max);
  const strokeDashoffset = circumference - (percentage / max) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg className="w-full h-full transform -rotate-90">
        <circle
          className={bgClass}
          strokeWidth={strokeWidth}
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
        <circle
          className={`transition-all duration-1000 ease-out ${colorClass}`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="transparent"
          r={radius}
          cx={size / 2}
          cy={size / 2}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[14px] font-extrabold text-slate-800">{value}%</span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const { school } = useAuthStore();

  useEffect(() => {
    portalService
      .getStudentDashboard()
      .then((res) => setDashboardData(res.data))
      .catch((err) => {
        toast({
          variant: 'destructive',
          title: 'Unable to load student section',
          description: err.response?.data?.error || 'Student and parent data could not be loaded.',
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadReport = async () => {
    if (!dashboardData?.performance?.latestResultId) return;

    try {
      setDownloading(true);
      const blob = await resultService.downloadReportCard(dashboardData.performance.latestResultId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `report-card-${dashboardData?.student?.studentId || dashboardData.performance.latestResultId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
      toast({
        variant: 'success',
        title: 'Download Successful',
        description: 'Your report card has been successfully downloaded.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Download failed',
        description: err.response?.data?.error || 'The latest report card could not be downloaded.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintReceipt = (payment) => {
    const receiptWindow = window.open('', '_blank', 'width=760,height=800');
    if (!receiptWindow) return;

    const studentName = dashboardData?.student?.fullName || 'Student';
    const studentIdStr = dashboardData?.student?.studentId || 'Not available';
    const classNameStr = dashboardData?.student?.className || 'Not available';
    
    receiptWindow.document.write(`
      <html>
        <head>
          <title>Receipt ${payment.receiptNumber || 'Pending'}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #0f172a; padding: 40px; margin: 0; background-color: #f8fafc; }
            .receipt-card { max-width: 680px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 24px; padding: 40px; background: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.05), 0 2px 4px -2px rgb(0 0 0 / 0.05); }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #f1f5f9; padding-bottom: 24px; }
            h1 { margin: 0; font-size: 26px; color: ${school?.primaryColor || '#2563eb'}; font-weight: 800; }
            .muted { color: #64748b; font-size: 13px; margin: 4px 0; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 28px; }
            .box { background: #f8fafc; border-radius: 16px; padding: 16px; border: 1px solid #f1f5f9; }
            .label { color: #64748b; font-size: 11px; text-transform: uppercase; font-weight: 700; letter-spacing: .08em; }
            .value { margin-top: 6px; font-weight: 700; font-size: 15px; color: #1e293b; }
            .amount-box { margin-top: 32px; border-radius: 18px; background: #eff6ff; color: #1d4ed8; padding: 24px; font-size: 32px; font-weight: 900; text-align: right; border: 1px dashed #bfdbfe; }
            .amount-label { font-size: 12px; color: #1e40af; text-transform: uppercase; font-weight: 700; letter-spacing: 0.05em; margin-bottom: 4px; }
            .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #94a3b8; border-t: 1px solid #f1f5f9; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="receipt-card">
            <div class="header">
              <div>
                <h1>${school?.name || 'School OS'}</h1>
                <p class="muted">${dashboardData?.schoolContact?.address || ''}</p>
                <p class="muted">${dashboardData?.schoolContact?.email || ''} ${dashboardData?.schoolContact?.phone ? `• ${dashboardData?.schoolContact?.phone}` : ''}</p>
              </div>
              <div style="text-align:right">
                <span style="background: #f0fdf4; color: #16a34a; font-size: 11px; font-weight: 800; padding: 6px 12px; border-radius: 9999px; text-transform: uppercase; border: 1px solid #bbf7d0;">PAID</span>
                <p class="label" style="margin-top:16px;">Receipt Number</p>
                <p class="value" style="margin-top:2px;">${payment.receiptNumber || 'Pending'}</p>
                <p class="muted">${payment.paymentDate ? new Date(payment.paymentDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : new Date().toLocaleDateString()}</p>
              </div>
            </div>
            <div class="grid">
              <div class="box"><div class="label">Student Name</div><div class="value">${studentName}</div></div>
              <div class="box"><div class="label">Student ID</div><div class="value">${studentIdStr}</div></div>
              <div class="box"><div class="label">Class Room</div><div class="value">${classNameStr}</div></div>
              <div class="box"><div class="label">Academic Term</div><div class="value">${payment.sessionName || 'Session'} • ${payment.term || 'Term'}</div></div>
              <div class="box"><div class="label">Payment Channel</div><div class="value">${payment.paymentMethod || 'Bank Transfer'}</div></div>
              <div class="box"><div class="label">Issued By</div><div class="value">School Registrar</div></div>
            </div>
            <div class="amount-box">
              <div class="amount-label">Total Amount Paid</div>
              $${Number(payment.amount || 0).toLocaleString()}
            </div>
            <div class="footer">
              Thank you for your payment. ${school?.name || 'School OS'} Platform.
            </div>
          </div>
        </body>
      </html>
    `);
    receiptWindow.document.close();
    receiptWindow.focus();
    receiptWindow.print();
  };

  const statCards = useMemo(() => {
    const attendanceRate = dashboardData?.attendance?.attendanceRate || 0;
    const averageScore = dashboardData?.performance?.averageScore || 0;
    const outstanding = dashboardData?.fees?.outstandingAmount || 0;
    const approvedResults = dashboardData?.performance?.approvedCount || 0;

    return [
      {
        label: 'Attendance Rate',
        value: `${attendanceRate}%`,
        ring: (
          <CircularProgressRing
            value={attendanceRate}
            colorClass={attendanceRate >= 75 ? 'text-emerald-500' : 'text-amber-500'}
          />
        ),
        helper: dashboardData?.attendance?.trendLabel || 'On track',
        accent: 'bg-emerald-50/70 border-emerald-100',
      },
      {
        label: 'Academic Average',
        value: `${averageScore}%`,
        ring: (
          <CircularProgressRing
            value={Math.round(averageScore)}
            colorClass={averageScore >= 70 ? 'text-blue-500' : 'text-warning-500'}
          />
        ),
        helper: dashboardData?.performance?.sessionName || dashboardData?.currentTerm || 'Active Session',
        accent: 'bg-blue-50/70 border-blue-100',
      },
      {
        label: 'Outstanding Fees',
        value: formatCurrency(outstanding),
        ring: (
          <div className="w-[72px] h-[72px] rounded-full bg-amber-50 flex items-center justify-center border border-amber-200">
            <Wallet size={28} className="text-amber-500" />
          </div>
        ),
        helper: outstanding > 0 ? 'Payment outstanding' : 'All fees cleared',
        accent: 'bg-amber-50/70 border-amber-100',
      },
      {
        label: 'Approved Results',
        value: approvedResults,
        ring: (
          <div className="w-[72px] h-[72px] rounded-full bg-violet-50 flex items-center justify-center border border-violet-200">
            <BookOpen size={28} className="text-violet-500" />
          </div>
        ),
        helper: `${dashboardData?.performance?.pendingCount || 0} pending review`,
        accent: 'bg-violet-50/70 border-violet-100',
      },
    ];
  }, [dashboardData]);

  if (loading) {
    return <PageLoader label="Retrieving student records..." />;
  }

  if (!dashboardData) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center text-slate-500 shadow-sm max-w-2xl mx-auto mt-8">
        <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <ShieldAlert className="text-slate-400" size={32} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 mb-1">Student context missing</h3>
        <p className="text-sm text-slate-500">
          This account is not linked to an active student profile yet. Please contact the school administrator.
        </p>
      </div>
    );
  }

  const { student, guardian, schoolContact, attendance, fees, performance, announcements, currentTerm } = dashboardData;
  const schedule = Array.isArray(dashboardData?.schedule) ? dashboardData.schedule : [];

  const tabs = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'academics', label: 'Academics', icon: GraduationCap },
    { id: 'finances', label: 'Finances', icon: CreditCard },
    { id: 'schedule', label: 'Schedule', icon: Calendar },
    { id: 'profile', label: 'Directory', icon: UserSquare2 },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-12">
      {/* Brand Hero Banner */}
      <div
        className="rounded-3xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${school?.primaryColor || '#2563EB'} 0%, ${school?.secondaryColor || '#1D4ED8'} 100%)`
        }}
      >
        <div className="absolute inset-0 bg-white/5 backdrop-blur-[2px] pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md border border-white/20 flex shrink-0 items-center justify-center text-3xl font-black text-white">
              {student?.firstName?.[0] || 'S'}{student?.lastName?.[0] || 'P'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full border border-white/10 backdrop-blur-sm">
                  {student?.studentId || 'ID Pending'}
                </span>
                <span className="text-xs font-bold uppercase tracking-wider bg-emerald-500/20 px-2.5 py-1 rounded-full border border-emerald-500/30">
                  {student?.status || 'Active'}
                </span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight mt-1 text-white font-heading">
                {student?.fullName}
              </h1>
              <p className="mt-1 text-sm font-semibold text-blue-100 flex items-center gap-1.5">
                <span>{student?.className}</span>
                <span>•</span>
                <span>{currentTerm}</span>
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              icon={Download}
              className="bg-white/10 border-white/20 text-white hover:bg-white/20 hover:text-white font-semibold backdrop-blur-sm h-11"
              onClick={handleDownloadReport}
              disabled={!performance?.latestResultId}
              loading={downloading}
            >
              Download Report Card
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="border-b border-slate-200">
        <div className="flex overflow-x-auto space-x-8 -mb-px">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 py-4 px-1 border-b-2 font-bold text-sm transition-all duration-200 whitespace-nowrap ${
                  isActive
                    ? 'border-blue-600 text-blue-600 font-extrabold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-blue-600' : 'text-slate-400'} />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Progress Circular Cards Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => (
              <div key={card.label} className={`rounded-2xl border p-5 bg-white shadow-sm flex items-center justify-between gap-4 transition-all duration-200 hover:shadow-md ${card.accent}`}>
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{card.label}</p>
                  <p className="text-2xl font-black text-slate-800">{card.value}</p>
                  <p className="text-xs font-medium text-slate-500 pt-1">{card.helper}</p>
                </div>
                {card.ring}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Announcements Panel */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                    <Bell size={18} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Latest Bulletins</h2>
                    <p className="text-xs text-slate-500">Official updates from {school?.name || 'the school'}.</p>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {announcements?.length ? (
                  announcements.map((item) => (
                    <div key={item.id} className="py-4 first:pt-0 last:pb-0 space-y-2 group">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-extrabold text-slate-800 text-sm group-hover:text-blue-600 transition-colors">{item.title}</h3>
                        <Badge variant={getPriorityVariant(item.priority)}>{item.priority}</Badge>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.message}</p>
                      <p className="text-[10px] text-slate-400 font-bold">{formatDate(item.publishedAt)}</p>
                    </div>
                  ))
                ) : (
                  <div className="py-8 text-center text-slate-400 space-y-2">
                    <Info className="mx-auto text-slate-300" size={32} />
                    <p className="text-sm font-semibold">No active announcements</p>
                    <p className="text-xs text-slate-400">Bulletins from teachers and admins appear here.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Overview Sidebar Info */}
            <div className="space-y-6">
              {/* Profile Card Summary */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">Student Ledger Summary</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-500">Outstanding Balance:</span>
                    <span className={`font-extrabold ${fees?.outstandingAmount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {formatCurrency(fees?.outstandingAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-500">Present Days:</span>
                    <span className="font-extrabold text-slate-800">{attendance?.presentDays || 0} days</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="font-medium text-slate-500">Class Teacher:</span>
                    <span className="font-extrabold text-slate-800 truncate max-w-[150px]">{student?.classTeacher || 'Not assigned'}</span>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 flex items-center gap-2">
                  <Clock size={16} className="text-slate-400" />
                  <p className="text-[11px] font-bold text-slate-500">
                    Last attendance entry: {formatDate(attendance?.lastMarkedAt)}
                  </p>
                </div>
              </div>

              {/* Quick Action Box */}
              <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-md space-y-3 relative overflow-hidden">
                <div className="absolute right-0 bottom-0 opacity-10 translate-x-3 translate-y-3">
                  <Calendar size={120} />
                </div>
                <h3 className="text-base font-black font-heading">Timetable & Classes</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Review published timetable entries for your assigned class.
                </p>
                <button
                  onClick={() => setActiveTab('schedule')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold bg-white text-slate-900 hover:bg-slate-100 rounded-xl px-4 py-2.5 transition-colors shadow-sm"
                >
                  View Timetable <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Academics Tab */}
      {activeTab === 'academics' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Subject Breakdown Table */}
            <div className="xl:col-span-2 rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Academic Snapshot</h2>
                  <p className="text-xs text-slate-500">Officially approved grades for active session term.</p>
                </div>
                {performance?.position && (
                  <Badge variant="primary" className="text-xs font-extrabold py-1 px-3">
                    Class Rank: #{performance.position}
                  </Badge>
                )}
              </div>

              {performance?.subjectBreakdown?.length ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-4">Subject</th>
                        <th className="px-6 py-4">Continuous Assessment (CA)</th>
                        <th className="px-6 py-4">Exam Score</th>
                        <th className="px-6 py-4">Total Score</th>
                        <th className="px-6 py-4">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {performance.subjectBreakdown.map((row) => (
                        <tr key={row.subject} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-slate-800">{row.subject}</td>
                          <td className="px-6 py-4 font-medium text-slate-600">{row.ca}</td>
                          <td className="px-6 py-4 font-medium text-slate-600">{row.exam}</td>
                          <td className="px-6 py-4 font-extrabold text-slate-900">{row.total}</td>
                          <td className="px-6 py-4">
                            <Badge variant={row.grade === 'A' ? 'success' : row.grade === 'B' ? 'secondary' : row.grade === 'C' ? 'warning' : 'danger'}>
                              {row.grade}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-12 text-center text-slate-400 space-y-3">
                  <GraduationCap className="mx-auto text-slate-300" size={48} />
                  <p className="text-base font-bold text-slate-800">No results published yet</p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Approved terms grades will appear here once finalized by the school admins.
                  </p>
                </div>
              )}
            </div>

            {/* GPA & Performance Insights */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">Academic Overview</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <p className="text-xs font-bold text-slate-400 uppercase">Average Grade</p>
                    <p className="text-3xl font-black text-slate-800 mt-1">{performance?.averageScore || 0}%</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <p className="text-xs font-bold text-slate-400 uppercase">Total Score</p>
                    <p className="text-3xl font-black text-slate-800 mt-1">{performance?.totalScore || 0}</p>
                  </div>
                </div>
                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-blue-700 font-extrabold text-sm">
                    <TrendingUp size={16} /> Teacher Comments & Feedback
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {performance?.comment || "No term reviews recorded for this result context."}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Finances Tab */}
      {activeTab === 'finances' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Financial Overview Cards */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Fees Expected</p>
                <p className="text-3xl font-black text-slate-800 mt-1">{formatCurrency(fees?.expectedAmount)}</p>
              </div>
              <p className="text-xs text-slate-500">School fees assessment for current session level.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Amount Paid</p>
                <p className="text-3xl font-black text-emerald-600 mt-1">{formatCurrency(fees?.paidAmount)}</p>
              </div>
              <p className="text-xs text-slate-500">All registered payments verified by bursary.</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Outstanding Balance</p>
                <p className={`text-3xl font-black mt-1 ${fees?.outstandingAmount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                  {formatCurrency(fees?.outstandingAmount)}
                </p>
              </div>
              <p className="text-xs text-slate-500">Remaining payment balance due for current period.</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 p-6">
              <h2 className="text-lg font-bold text-slate-900">Fee Assessment</h2>
              <p className="text-xs text-slate-500">Breakdown of charges for the current session and term.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Item</th>
                    <th className="px-6 py-4">Session / Term</th>
                    <th className="px-6 py-4">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fees?.items?.length ? (
                    fees.items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800">{item.description}</td>
                        <td className="px-6 py-4 text-slate-600">{item.sessionName || 'Session'} - {item.term}</td>
                        <td className="px-6 py-4 font-extrabold text-slate-900">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="px-6 py-12 text-center text-slate-400">
                        <p className="text-sm font-semibold">No fee assessment found</p>
                        <p className="text-xs text-slate-400">Fee items appear here after the school configures them.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payments Ledger */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Payments Ledger</h2>
                <p className="text-xs text-slate-500">Track and review invoice payments and download official receipts.</p>
              </div>
              <Badge variant={fees?.outstandingAmount > 0 ? 'warning' : 'success'} className="px-3 py-1 font-bold">
                {fees?.outstandingAmount > 0 ? 'Invoice Balance Outstanding' : 'Account Cleared'}
              </Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-4">Receipt Number</th>
                    <th className="px-6 py-4">Payment Date</th>
                    <th className="px-6 py-4">Session / Term</th>
                    <th className="px-6 py-4">Payment Method</th>
                    <th className="px-6 py-4">Amount Paid</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {fees?.recentPayments?.length ? (
                    fees.recentPayments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-800">{payment.receiptNumber || 'Pending'}</td>
                        <td className="px-6 py-4 text-slate-600">{formatDate(payment.paymentDate)}</td>
                        <td className="px-6 py-4 text-slate-600">
                          {payment.sessionName || 'Session'} • {payment.term}
                        </td>
                        <td className="px-6 py-4 text-slate-600 uppercase text-xs font-bold">{payment.paymentMethod}</td>
                        <td className="px-6 py-4 font-extrabold text-slate-900">{formatCurrency(payment.amount)}</td>
                        <td className="px-6 py-4 text-right">
                          <button
                            onClick={() => handlePrintReceipt(payment)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-600 rounded-xl px-3 py-2 border border-slate-200 hover:border-blue-200 transition-all shadow-sm"
                            title="Print invoice receipt"
                          >
                            <Printer size={13} />
                            Print Receipt
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="px-6 py-12 text-center text-slate-400">
                        <CreditCard className="mx-auto text-slate-300 mb-2" size={40} />
                        <p className="text-sm font-semibold">No payments recorded</p>
                        <p className="text-xs text-slate-400">Invoice logs and records appear here after processing.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Schedule Tab */}
      {activeTab === 'schedule' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Weekly Class Timetable</h2>
              <p className="text-xs text-slate-500">Assigned curriculum calendar for {student?.className || 'active class'}.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((dayName) => {
                const dayBlocks = schedule.filter((block) => block.day === dayName || block.dayName === dayName);
                return (
                  <div key={dayName} className="rounded-xl border border-slate-100 bg-slate-50 p-4 space-y-3">
                    <h3 className="text-sm font-black text-slate-800 border-b border-slate-200 pb-1.5 text-center">
                      {dayName}
                    </h3>
                    <div className="space-y-3">
                      {dayBlocks.length > 0 ? (
                        dayBlocks.map((b, bIdx) => (
                          <div
                            key={b.id || `${dayName}-${bIdx}`}
                            className="p-3 rounded-xl border border-slate-200/80 bg-white shadow-sm space-y-1 hover:shadow-md transition-all duration-200 border-l-4 border-l-blue-500"
                          >
                            <p className="text-[11px] font-extrabold text-slate-400 flex items-center gap-1">
                              <Clock size={11} /> {b.time || 'Time not set'}
                            </p>
                            <h4 className="text-xs font-extrabold text-slate-800">{b.subject || b.title || 'Lesson name not set'}</h4>
                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 pt-1">
                              <span>{b.room || 'Room not set'}</span>
                              <span className="truncate max-w-[80px]">{b.teacher || 'Teacher not set'}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-[11px] text-slate-400 text-center py-4">No published lessons</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Directory Tab */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300">
          {/* Student Profile Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                <UserSquare2 size={18} />
              </div>
              <h2 className="text-base font-bold text-slate-900">Student Details</h2>
            </div>
            <div className="space-y-4 text-xs text-slate-600">
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider">Class Teacher</p>
                <p className="mt-1 font-bold text-slate-800 text-sm">{student?.classTeacher || 'Not assigned'}</p>
              </div>
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider">Admission Date</p>
                <p className="mt-1 font-bold text-slate-800 text-sm">{formatDate(student?.admissionDate)}</p>
              </div>
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider">Attendance Rate</p>
                <p className="mt-1 font-bold text-slate-800 text-sm">
                  {attendance?.presentDays || 0} present / {attendance?.absentDays || 0} absent
                </p>
              </div>
            </div>
          </div>

          {/* School Contact Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                <School size={18} />
              </div>
              <h2 className="text-base font-bold text-slate-900">School Directory</h2>
            </div>
            <div className="space-y-4 text-xs text-slate-600">
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider">Academy</p>
                <p className="mt-1 font-bold text-slate-800 text-sm">{schoolContact?.name}</p>
              </div>
              <div className="flex gap-2">
                <Phone size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Registrar Phone</p>
                  <p className="font-bold text-slate-800">{schoolContact?.phone || 'Not available'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Mail size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Registrar Email</p>
                  <p className="font-bold text-slate-800">{schoolContact?.email || 'Not available'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Academy Address</p>
                  <p className="font-bold text-slate-800 leading-normal">{schoolContact?.address || 'Not available'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Guardian Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="p-2.5 bg-purple-50 text-purple-600 rounded-xl">
                <UserSquare2 size={18} />
              </div>
              <h2 className="text-base font-bold text-slate-900">Guardian Profile</h2>
            </div>
            <div className="space-y-4 text-xs text-slate-600">
              <div>
                <p className="text-slate-400 font-bold uppercase tracking-wider">Name</p>
                <p className="mt-1 font-bold text-slate-800 text-sm">{guardian?.name || 'Not recorded'}</p>
              </div>
              <div className="flex gap-2">
                <Phone size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Phone Number</p>
                  <p className="font-bold text-slate-800">{guardian?.phone || 'Not recorded'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Mail size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Email Address</p>
                  <p className="font-bold text-slate-800">{guardian?.email || 'Not recorded'}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <MapPin size={14} className="text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400 font-bold uppercase tracking-wider">Address</p>
                  <p className="font-bold text-slate-800 leading-normal">{guardian?.address || 'Not recorded'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
