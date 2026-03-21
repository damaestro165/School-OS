import { useEffect, useMemo, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet, Wallet } from 'lucide-react';
import { Select } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { feeService, resultService, settingsService, studentService } from '../../services';

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function downloadCsv(filename, rows) {
  const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  link.click();
  window.URL.revokeObjectURL(url);
}

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [settingsData, setSettingsData] = useState({ school: null, sessions: [], classes: [] });
  const [students, setStudents] = useState([]);
  const [payments, setPayments] = useState([]);
  const [outstanding, setOutstanding] = useState([]);
  const [classResults, setClassResults] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('First Term');

  const loadPage = async (sessionId, termValue, classId) => {
    const [settingsRes, studentsRes, paymentsRes, outstandingRes] = await Promise.all([
      settingsService.getSettings(),
      studentService.getAll({ limit: 500 }),
      feeService.getPayments({ session: sessionId || undefined, term: termValue || undefined, limit: 200 }),
      feeService.getOutstanding({ session: sessionId || undefined, term: termValue || undefined }),
    ]);

    const payload = settingsRes.data || { school: null, sessions: [], classes: [] };
    setSettingsData(payload);
    setStudents(studentsRes.data || []);
    setPayments(paymentsRes.data || []);
    setOutstanding(outstandingRes.data || []);

    if (classId) {
      const resultsRes = await resultService.getClassResults(classId, {
        session: sessionId || undefined,
        term: termValue || undefined,
      });
      setClassResults(resultsRes.data || []);
    } else {
      setClassResults([]);
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const settingsRes = await settingsService.getSettings();
        const payload = settingsRes.data || { school: null, sessions: [], classes: [] };
        const defaultSession = payload.school?.currentSession?._id || payload.school?.currentSession || payload.sessions?.[0]?._id || '';
        const defaultTerm = payload.school?.currentTerm || 'First Term';
        const defaultClass = payload.classes?.[0]?._id || '';
        setSelectedSession(defaultSession);
        setSelectedTerm(defaultTerm);
        setSelectedClass(defaultClass);
        await loadPage(defaultSession, defaultTerm, defaultClass);
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load reports',
          description: err.response?.data?.error || 'Report data could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  const totalCollected = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const totalOutstanding = outstanding.reduce((sum, row) => sum + Number(row.outstanding || 0), 0);
  const classDistribution = useMemo(() => {
    const map = new Map();
    students.forEach((student) => {
      const label = student.class?.name || 'Unassigned';
      map.set(label, (map.get(label) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [students]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading reports...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Reports <BarChart3 className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 text-sm text-slate-500">Export school operations data and review class, finance, and performance summaries.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            icon={Download}
            onClick={() =>
              downloadCsv('students-report.csv', [
                ['Student ID', 'First Name', 'Last Name', 'Class', 'Status'],
                ...students.map((student) => [student.studentId, student.firstName, student.lastName, student.class?.name || '', student.status]),
              ])
            }
          >
            Export Students
          </Button>
          <Button
            variant="outline"
            icon={FileSpreadsheet}
            onClick={() =>
              downloadCsv('payments-report.csv', [
                ['Receipt', 'Student', 'Session', 'Term', 'Method', 'Amount'],
                ...payments.map((payment) => [
                  payment.receiptNumber,
                  `${payment.student?.firstName || ''} ${payment.student?.lastName || ''}`.trim(),
                  payment.session?.name || '',
                  payment.term,
                  payment.paymentMethod,
                  payment.amount,
                ]),
              ])
            }
          >
            Export Payments
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="stat-card"><div className="rounded-xl bg-blue-100 p-3 text-blue-600"><BarChart3 size={20} /></div><div><p className="text-xs text-slate-500">Student Records</p><p className="text-2xl font-bold text-slate-900">{students.length}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-600"><Wallet size={20} /></div><div><p className="text-xs text-slate-500">Collected Revenue</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalCollected)}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-amber-100 p-3 text-amber-600"><Wallet size={20} /></div><div><p className="text-xs text-slate-500">Outstanding Revenue</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalOutstanding)}</p></div></div>
      </div>

      <section className="card p-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select label="Session" value={selectedSession} onChange={(event) => setSelectedSession(event.target.value)}>
            {settingsData.sessions.map((session) => (
              <option key={session._id} value={session._id}>{session.name}</option>
            ))}
          </Select>
          <Select label="Term" value={selectedTerm} onChange={(event) => setSelectedTerm(event.target.value)}>
            <option value="First Term">First Term</option>
            <option value="Second Term">Second Term</option>
            <option value="Third Term">Third Term</option>
          </Select>
          <Select label="Class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>
            {settingsData.classes.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </Select>
        </div>
        <div className="mt-2 flex justify-end">
          <Button onClick={() => loadPage(selectedSession, selectedTerm, selectedClass)}>Refresh Report</Button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Class Distribution</h2>
          </div>
          <div className="space-y-4 p-5">
            {classDistribution.length > 0 ? classDistribution.map(([className, count]) => (
              <div key={className}>
                <div className="flex items-center justify-between text-sm">
                  <p className="font-medium text-slate-700">{className}</p>
                  <span className="text-slate-500">{count} students</span>
                </div>
                <div className="mt-2 h-2 rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(8, (count / Math.max(students.length, 1)) * 100)}%` }} />
                </div>
              </div>
            )) : (
              <p className="text-sm text-slate-500">No class distribution data yet.</p>
            )}
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Outstanding Accounts</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstanding.length > 0 ? outstanding.slice(0, 10).map((row, index) => (
                  <tr key={`${row.student?._id || index}-${row.class}`}>
                    <td className="px-6 py-4">{row.student?.firstName} {row.student?.lastName}</td>
                    <td className="px-6 py-4">{row.class}</td>
                    <td className="px-6 py-4 font-semibold text-amber-700">{formatCurrency(row.outstanding)}</td>
                  </tr>
                )) : (
                  <tr><td colSpan="3" className="px-6 py-10 text-center text-slate-500">No outstanding accounts found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="border-b border-slate-100 p-5">
          <h2 className="text-lg font-heading font-extrabold text-slate-900">Class Ranking Snapshot</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-6 py-4">Position</th>
                <th className="px-6 py-4">Student</th>
                <th className="px-6 py-4">Subjects</th>
                <th className="px-6 py-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classResults.length > 0 ? classResults.slice(0, 10).map((result) => (
                <tr key={result._id}>
                  <td className="px-6 py-4 font-semibold text-slate-900">#{result.position || '-'}</td>
                  <td className="px-6 py-4">{result.student?.firstName} {result.student?.lastName}</td>
                  <td className="px-6 py-4">{result.scores?.length || 0}</td>
                  <td className="px-6 py-4"><Badge variant={result.isApproved ? 'success' : 'warning'}>{result.isApproved ? 'approved' : 'pending'}</Badge></td>
                </tr>
              )) : (
                <tr><td colSpan="4" className="px-6 py-10 text-center text-slate-500">No ranked result records found for the selected class and term.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
