import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CheckCircle2, XCircle } from 'lucide-react';
import { Select } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { toast } from '../../hooks/use-toast';
import { attendanceService, settingsService, studentService } from '../../services';
import useAuthStore from '../../store/authStore';

function formatDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AttendanceManagement() {
  const user = useAuthStore((s) => s.user);
  const isTeacher = user?.role === 'teacher';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settingsData, setSettingsData] = useState({ school: null, classes: [], sessions: [] });
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('First Term');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState([]);
  const [summary, setSummary] = useState({ present: 0, absent: 0, total: 0, averageAttendance: 0, classes: [] });

  // For teachers, only show classes they are class teacher of
  const availableClasses = useMemo(() => {
    if (!isTeacher) return settingsData.classes;
    return settingsData.classes.filter(
      (cls) => cls.classTeacher?._id === user?._id
    );
  }, [settingsData.classes, isTeacher, user]);

  const activeStudents = useMemo(
    () => students.filter((student) => student.class?._id === selectedClass && student.status === 'active'),
    [students, selectedClass]
  );

  const loadAttendanceHistory = async (classId, sessionId, termValue, dateValue, classStudents) => {
    if (!classId) return;
    const res = await attendanceService.getClass(classId, {
      session: sessionId || undefined,
      term: termValue || undefined,
      startDate: dateValue,
      endDate: dateValue,
    });
    const classHistory = res.data || [];
    setHistory(classHistory);
    const existing = classHistory[0];

    if (existing?.records?.length) {
      const recordMap = new Map(existing.records.map((item) => [item.student?._id || item.student, item.status]));
      setRecords(
        classStudents.map((student) => ({
          student: student._id,
          status: recordMap.get(student._id) || 'present',
        }))
      );
    } else {
      setRecords(
        classStudents.map((student) => ({
          student: student._id,
          status: 'present',
        }))
      );
    }
  };

  const loadSummary = async (sessionId, termValue, classId) => {
    const res = await attendanceService.getSummary({
      session: sessionId || undefined,
      term: termValue || undefined,
      classId: classId || undefined,
    });
    setSummary(res.data || { present: 0, absent: 0, total: 0, averageAttendance: 0, classes: [] });
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const [settingsRes, studentsRes] = await Promise.all([
          settingsService.getSettings(),
          studentService.getAll({ limit: 400 }),
        ]);

        const settingsPayload = settingsRes.data || { school: null, classes: [], sessions: [] };
        const studentsPayload = studentsRes.data || [];
        setSettingsData(settingsPayload);
        setStudents(studentsPayload);

        // For teachers, filter to classes they're class teacher of and auto-select
        const teacherClasses = isTeacher
          ? (settingsPayload.classes || []).filter((cls) => cls.classTeacher?._id === user?._id)
          : settingsPayload.classes || [];

        const defaultClass = teacherClasses[0]?._id || '';
        const defaultSession = settingsPayload.school?.currentSession?._id || settingsPayload.school?.currentSession || settingsPayload.sessions?.[0]?._id || '';
        const defaultTerm = settingsPayload.school?.currentTerm || 'First Term';
        setSelectedClass(defaultClass);
        setSelectedSession(defaultSession);
        setSelectedTerm(defaultTerm);
        await loadSummary(defaultSession, defaultTerm, defaultClass);
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load attendance',
          description: err.response?.data?.error || 'Attendance tools could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    bootstrap();
  }, []);

  useEffect(() => {
    if (!selectedClass) {
      setRecords([]);
      return;
    }

    const classStudents = students.filter((student) => student.class?._id === selectedClass && student.status === 'active');
    loadAttendanceHistory(selectedClass, selectedSession, selectedTerm, selectedDate, classStudents).catch((err) => {
      toast({
        variant: 'destructive',
        title: 'Unable to load class attendance',
        description: err.response?.data?.error || 'Attendance history could not be loaded for the selected class.',
      });
    });
    loadSummary(selectedSession, selectedTerm, selectedClass).catch(() => {});
  }, [selectedClass, selectedSession, selectedTerm, selectedDate, students]);

  const updateStatus = (studentId, status) => {
    setRecords((current) => current.map((record) => (record.student === studentId ? { ...record, status } : record)));
  };

  const presentCount = records.filter((record) => record.status === 'present').length;
  const absentCount = records.filter((record) => record.status === 'absent').length;
  const attendanceRate = records.length ? Math.round((presentCount / records.length) * 100) : 0;

  const handleSubmit = async () => {
    try {
      setSaving(true);
      await attendanceService.mark({
        classId: selectedClass,
        session: selectedSession,
        term: selectedTerm,
        date: selectedDate,
        records,
      });
      toast({
        variant: 'success',
        title: 'Attendance saved',
        description: 'The attendance register has been updated successfully.',
      });
      await loadAttendanceHistory(selectedClass, selectedSession, selectedTerm, selectedDate, activeStudents);
      await loadSummary(selectedSession, selectedTerm, selectedClass);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Attendance save failed',
        description: err.response?.data?.error || 'Attendance could not be recorded.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading attendance tools...</div>;
  }

  if (isTeacher && availableClasses.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Attendance Management <CalendarCheck2 className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 text-sm text-slate-500">Record daily class attendance and review recent class registers.</p>
        </div>
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center">
          <CalendarCheck2 className="mx-auto text-slate-400" size={32} />
          <p className="mt-3 text-lg font-bold text-slate-800">No class assigned to you</p>
          <p className="mt-1 text-sm text-slate-500">You are not assigned as class teacher for any class yet. Contact your administrator to be assigned as a class teacher.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-heading font-extrabold text-slate-800">
            Attendance Management <CalendarCheck2 className="text-blue-500" size={24} />
          </h1>
          <p className="mt-1 text-sm text-slate-500">{isTeacher ? 'Mark attendance for your class.' : 'Record daily class attendance and review recent class registers.'}</p>
        </div>
        <Button onClick={handleSubmit} loading={saving}>Save Attendance</Button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="stat-card"><div className="rounded-xl bg-blue-100 p-3 text-blue-600"><CalendarCheck2 size={20} /></div><div><p className="text-xs text-slate-500">Class Size</p><p className="text-2xl font-bold text-slate-900">{records.length}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-600"><CheckCircle2 size={20} /></div><div><p className="text-xs text-slate-500">Present</p><p className="text-2xl font-bold text-slate-900">{presentCount}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-red-100 p-3 text-red-600"><XCircle size={20} /></div><div><p className="text-xs text-slate-500">Absent</p><p className="text-2xl font-bold text-slate-900">{absentCount}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-violet-100 p-3 text-violet-600"><CalendarCheck2 size={20} /></div><div><p className="text-xs text-slate-500">Attendance Rate</p><p className="text-2xl font-bold text-slate-900">{attendanceRate}%</p></div></div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Attendance Summary</h2>
            <p className="mt-1 text-sm text-slate-500">Term-level summary for the selected class and filters.</p>
          </div>
          <Badge variant="primary">{summary.averageAttendance || 0}% average</Badge>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-700">Present Marks</p><p className="text-2xl font-bold text-emerald-900">{summary.present || 0}</p></div>
          <div className="rounded-xl bg-red-50 p-4"><p className="text-xs text-red-700">Absent Marks</p><p className="text-2xl font-bold text-red-900">{summary.absent || 0}</p></div>
          <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">Total Marks</p><p className="text-2xl font-bold text-slate-900">{summary.total || 0}</p></div>
        </div>
        {summary.classes?.length > 0 ? (
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {summary.classes.map((item) => (
              <div key={item.classId} className="rounded-xl border border-slate-200 px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{item.className}</p>
                  <span className="font-bold text-blue-600">{item.attendanceRate}%</span>
                </div>
                <p className="mt-1 text-slate-500">{item.daysMarked} day(s) marked - {item.present} present / {item.absent} absent</p>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <Select label="Class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>
              {availableClasses.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Session" value={selectedSession} onChange={(event) => setSelectedSession(event.target.value)}>
              {settingsData.sessions.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Term" value={selectedTerm} onChange={(event) => setSelectedTerm(event.target.value)}>
              <option value="First Term">First Term</option>
              <option value="Second Term">Second Term</option>
              <option value="Third Term">Third Term</option>
            </Select>
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Date</label>
              <input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} className="flex h-10 w-full rounded-md border border-input bg-slate-50 px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activeStudents.length > 0 ? activeStudents.map((student) => {
                  const record = records.find((item) => item.student === student._id);
                  return (
                    <tr key={student._id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{student.firstName} {student.lastName}</td>
                      <td className="px-4 py-3 text-slate-500">{student.studentId}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button type="button" onClick={() => updateStatus(student._id, 'present')} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${record?.status === 'present' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>Present</button>
                          <button type="button" onClick={() => updateStatus(student._id, 'absent')} className={`rounded-lg px-3 py-1.5 text-sm font-medium ${record?.status === 'absent' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'}`}>Absent</button>
                        </div>
                      </td>
                    </tr>
                  );
                }) : (
                  <tr><td colSpan="3" className="px-4 py-10 text-center text-slate-500">No active students found in the selected class.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-slate-100 p-5">
            <h2 className="text-lg font-heading font-extrabold text-slate-900">Recent Register</h2>
          </div>
          <div className="p-5">
            {history.length > 0 ? history.map((entry) => (
              <div key={entry._id} className="mb-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 last:mb-0">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">{formatDate(entry.date)}</p>
                  <Badge variant="primary">{entry.records?.length || 0} records</Badge>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  Present: {entry.records?.filter((record) => record.status === 'present').length || 0} / Absent: {entry.records?.filter((record) => record.status === 'absent').length || 0}
                </p>
              </div>
            )) : (
              <p className="text-sm text-slate-500">No attendance record exists yet for the selected day.</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
