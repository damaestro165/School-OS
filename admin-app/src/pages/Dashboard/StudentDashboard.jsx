import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  GraduationCap,
  Mail,
  Phone,
  School,
  UserSquare2,
  Wallet,
} from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { portalService, resultService } from '../../services';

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

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function getPriorityVariant(priority) {
  if (priority === 'urgent') return 'danger';
  if (priority === 'important') return 'warning';
  return 'primary';
}

export default function StudentDashboard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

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

  const statCards = useMemo(() => {
    const attendanceRate = dashboardData?.attendance?.attendanceRate || 0;
    const averageScore = dashboardData?.performance?.averageScore || 0;
    const outstanding = dashboardData?.fees?.outstandingAmount || 0;
    const approvedResults = dashboardData?.performance?.approvedCount || 0;

    return [
      {
        label: 'Attendance',
        value: `${attendanceRate}%`,
        helper: dashboardData?.attendance?.trendLabel || 'No attendance yet',
        icon: CheckCircle2,
        accent: 'bg-emerald-100 text-emerald-600',
      },
      {
        label: 'Current Average',
        value: `${averageScore}%`,
        helper: dashboardData?.performance?.sessionName || dashboardData?.currentTerm || 'No approved result yet',
        icon: GraduationCap,
        accent: 'bg-blue-100 text-blue-600',
      },
      {
        label: 'Outstanding Fees',
        value: formatCurrency(outstanding),
        helper: outstanding > 0 ? 'Payment still due' : 'All cleared for this term',
        icon: Wallet,
        accent: 'bg-amber-100 text-amber-600',
      },
      {
        label: 'Approved Results',
        value: approvedResults,
        helper: `${dashboardData?.performance?.pendingCount || 0} pending review`,
        icon: BookOpen,
        accent: 'bg-violet-100 text-violet-600',
      },
    ];
  }, [dashboardData]);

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

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
        Student information is not available yet for this account.
      </div>
    );
  }

  const { student, guardian, schoolContact, attendance, fees, performance, announcements, currentTerm } = dashboardData;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-heading font-extrabold text-slate-900">
            Student / Parent Hub
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {student?.fullName} | {student?.className} | {currentTerm}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gray">{student?.studentId || 'Student ID pending'}</Badge>
          <Button
            variant="outline"
            icon={Download}
            className="bg-white font-semibold"
            onClick={handleDownloadReport}
            disabled={!performance?.latestResultId}
            loading={downloading}
          >
            Latest Report Card
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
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
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.55fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-6">
            <div>
              <h2 className="text-xl font-heading font-extrabold text-slate-900">
                Current Academic Snapshot
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Approved scores for the active term, visible to both student and parent.
              </p>
            </div>
            {performance?.position ? (
              <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
                Position {performance.position}
              </div>
            ) : null}
          </div>

          {performance?.subjectBreakdown?.length ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Subject</th>
                    <th className="px-6 py-4">CA</th>
                    <th className="px-6 py-4">Exam</th>
                    <th className="px-6 py-4">Total</th>
                    <th className="px-6 py-4">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {performance.subjectBreakdown.map((row) => (
                    <tr key={row.subject}>
                      <td className="px-6 py-4 font-semibold text-slate-900">{row.subject}</td>
                      <td className="px-6 py-4 text-slate-600">{row.ca}</td>
                      <td className="px-6 py-4 text-slate-600">{row.exam}</td>
                      <td className="px-6 py-4 text-slate-900">{row.total}</td>
                      <td className="px-6 py-4">
                        <Badge variant={row.grade === 'A' ? 'success' : row.grade === 'B' ? 'primary' : row.grade === 'C' ? 'warning' : 'danger'}>
                          {row.grade}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6">
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <GraduationCap className="mx-auto text-slate-400" size={28} />
                <p className="mt-3 text-lg font-bold text-slate-900">No approved results yet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Once scores are approved by the school, they will appear here for student and parent review.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 border-t border-slate-100 p-6 md:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Average Score</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{performance?.averageScore || 0}%</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Total Score</p>
              <p className="mt-1 text-2xl font-extrabold text-slate-900">{performance?.totalScore || 0}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm font-medium text-slate-500">Review Status</p>
              <p className="mt-1 text-2xl font-extrabold capitalize text-slate-900">
                {performance?.reviewStatus ? String(performance.reviewStatus).replace(/_/g, ' ').toLowerCase() : 'Not available'}
              </p>
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                <UserSquare2 size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Student Details</h2>
                <p className="text-sm text-slate-500">Shared record view for student and parent.</p>
              </div>
            </div>
            <div className="mt-5 space-y-4 text-sm text-slate-600">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Class Teacher</p>
                <p className="mt-1 font-semibold text-slate-900">{student?.classTeacher || 'Not assigned'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Admission Date</p>
                <p className="mt-1 font-semibold text-slate-900">{formatDate(student?.admissionDate)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Attendance Record</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {attendance?.presentDays || 0} present / {attendance?.absentDays || 0} absent
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Last Attendance Entry</p>
                <p className="mt-1 font-semibold text-slate-900">{formatDate(attendance?.lastMarkedAt)}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
                <CreditCard size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Fees & Payments</h2>
                <p className="text-sm text-slate-500">Track what is expected, paid, and still pending.</p>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-3">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">Expected</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatCurrency(fees?.expectedAmount)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">Paid</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatCurrency(fees?.paidAmount)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">Outstanding</p>
                <p className={`mt-1 text-2xl font-extrabold ${fees?.outstandingAmount > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                  {formatCurrency(fees?.outstandingAmount)}
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-100 p-3 text-violet-600">
              <Bell size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Announcements</h2>
              <p className="text-sm text-slate-500">Important updates visible in the student section.</p>
            </div>
          </div>
          <div className="mt-5 space-y-4">
            {announcements?.length ? announcements.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-slate-900">{item.title}</p>
                  <Badge variant={getPriorityVariant(item.priority)}>{item.priority}</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-600">{item.message}</p>
                <p className="mt-3 text-xs text-slate-400">{formatDate(item.publishedAt)}</p>
              </div>
            )) : (
              <p className="text-sm text-slate-500">No student announcements yet.</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-600">
              <School size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">School Contact</h2>
              <p className="text-sm text-slate-500">Useful for parent follow-up.</p>
            </div>
          </div>
          <div className="mt-5 space-y-4 text-sm text-slate-600">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">School</p>
              <p className="mt-1 font-semibold text-slate-900">{schoolContact?.name}</p>
            </div>
            <div className="flex items-start gap-3">
              <Phone size={16} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Phone</p>
                <p className="font-semibold text-slate-900">{schoolContact?.phone || 'Not available'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail size={16} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                <p className="font-semibold text-slate-900">{schoolContact?.email || 'Not available'}</p>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Address</p>
              <p className="mt-1 font-semibold text-slate-900">{schoolContact?.address || 'Not available'}</p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-rose-100 p-3 text-rose-600">
              <Phone size={20} />
            </div>
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Parent / Guardian</h2>
              <p className="text-sm text-slate-500">Primary contact saved on the student record.</p>
            </div>
          </div>
          <div className="mt-5 space-y-4 text-sm text-slate-600">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Name</p>
              <p className="mt-1 font-semibold text-slate-900">{guardian?.name || 'Not recorded'}</p>
            </div>
            <div className="flex items-start gap-3">
              <Phone size={16} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Phone</p>
                <p className="font-semibold text-slate-900">{guardian?.phone || 'Not recorded'}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail size={16} className="mt-0.5 text-slate-400" />
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Email</p>
                <p className="font-semibold text-slate-900">{guardian?.email || 'Not recorded'}</p>
              </div>
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Address</p>
              <p className="mt-1 font-semibold text-slate-900">{guardian?.address || 'Not recorded'}</p>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Recent Payments</h2>
            <p className="mt-1 text-sm text-slate-500">A quick ledger view for parents and students.</p>
          </div>
          <Badge variant={fees?.outstandingAmount > 0 ? 'warning' : 'success'}>
            {fees?.outstandingAmount > 0 ? 'Payment due' : 'Settled'}
          </Badge>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Session / Term</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {fees?.recentPayments?.length ? fees.recentPayments.map((payment) => (
                <tr key={payment.id}>
                  <td className="px-4 py-3 text-slate-600">{formatDate(payment.paymentDate)}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {payment.sessionName || 'Session'} / {payment.term}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{payment.paymentMethod}</td>
                  <td className="px-4 py-3 text-slate-600">{payment.receiptNumber || 'Pending'}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">{formatCurrency(payment.amount)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="5" className="px-4 py-10 text-center text-slate-500">
                    No payments have been recorded yet for this student.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
