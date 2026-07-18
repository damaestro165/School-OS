import { useEffect, useMemo, useState } from 'react';
import { BarChart2, CalendarCheck2, CheckCircle2, Search, XCircle } from 'lucide-react';
import { Select } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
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
  const [approvingId, setApprovingId] = useState('');
  const [settingsData, setSettingsData] = useState({ school: null, classes: [], sessions: [] });
  const [students, setStudents] = useState([]);
  const [pendingAttendance, setPendingAttendance] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedTerm, setSelectedTerm] = useState('First Term');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState([]);
  const [submittedAttendances, setSubmittedAttendances] = useState([]);
  const [attendanceLogFilters, setAttendanceLogFilters] = useState({ search: '', status: '', classId: '' });
  const [attendanceRankFilter, setAttendanceRankFilter] = useState('top10');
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
  const activeSessionOptions = useMemo(() => {
    const currentId = settingsData.school?.currentSession?._id || settingsData.school?.currentSession;
    const currentSession = (settingsData.sessions || []).find((session) => session._id === currentId) || (settingsData.sessions || [])[0];
    return currentSession ? [currentSession] : [];
  }, [settingsData]);
  const activeTermOptions = useMemo(() => [settingsData.school?.currentTerm || 'First Term'], [settingsData.school?.currentTerm]);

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

  const loadSubmittedAttendances = async (sessionId, termValue, classId) => {
    if (!isTeacher) return;
    const classesToLoad = classId ? [classId] : availableClasses.map((item) => item._id);
    const results = await Promise.allSettled(
      classesToLoad.map((id) => attendanceService.getClass(id, {
        session: sessionId || undefined,
        term: termValue || undefined,
      }))
    );
    setSubmittedAttendances(results.flatMap((result) => (
      result.status === 'fulfilled' ? result.value.data || [] : []
    )));
  };

  const loadPendingAttendance = async (sessionId, termValue, classId) => {
    if (isTeacher) return;
    const res = await attendanceService.getPending({
      session: sessionId || undefined,
      term: termValue || undefined,
      classId: classId || undefined,
    });
    setPendingAttendance(res.data || []);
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

        const defaultClass = isTeacher ? teacherClasses[0]?._id || '' : '';
        const defaultSession = settingsPayload.school?.currentSession?._id || settingsPayload.school?.currentSession || settingsPayload.sessions?.[0]?._id || '';
        const defaultTerm = settingsPayload.school?.currentTerm || 'First Term';
        setSelectedClass(defaultClass);
        setSelectedSession(defaultSession);
        setSelectedTerm(defaultTerm);
        await Promise.all([
          loadSummary(defaultSession, defaultTerm, defaultClass),
          loadPendingAttendance(defaultSession, defaultTerm, defaultClass),
        ]);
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
    if (!isTeacher) {
      loadPendingAttendance(selectedSession, selectedTerm, selectedClass).catch(() => {});
      loadSummary(selectedSession, selectedTerm, selectedClass).catch(() => {});
      return;
    }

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
    loadSubmittedAttendances(selectedSession, selectedTerm, selectedClass).catch(() => {});
  }, [selectedClass, selectedSession, selectedTerm, selectedDate, students, isTeacher]);

  const updateStatus = (studentId, status) => {
    setRecords((current) => current.map((record) => (record.student === studentId ? { ...record, status } : record)));
  };

  const presentCount = records.filter((record) => record.status === 'present').length;
  const absentCount = records.filter((record) => record.status === 'absent').length;
  const attendanceRate = records.length ? Math.round((presentCount / records.length) * 100) : 0;
  const filteredSubmittedAttendances = useMemo(() => {
    const query = attendanceLogFilters.search.trim().toLowerCase();
    return submittedAttendances.filter((entry) => {
      const teacherName = `${entry.markedBy?.firstName || ''} ${entry.markedBy?.lastName || ''}`.toLowerCase();
      const className = (entry.class?.name || '').toLowerCase();
      const status = entry.reviewStatus || (entry.isApproved ? 'approved' : 'pending');
      const matchesSearch = !query || className.includes(query) || teacherName.includes(query);
      const matchesStatus = !attendanceLogFilters.status || status === attendanceLogFilters.status;
      const matchesClass = !attendanceLogFilters.classId || entry.class?._id === attendanceLogFilters.classId;
      return matchesSearch && matchesStatus && matchesClass;
    });
  }, [attendanceLogFilters, submittedAttendances]);
  const attendanceRankings = useMemo(() => {
    const byStudent = new Map();
    submittedAttendances.forEach((entry) => {
      (entry.records || []).forEach((record) => {
        const studentId = record.student?._id || record.student;
        if (!studentId) return;
        const current = byStudent.get(studentId) || {
          studentId,
          name: `${record.student?.firstName || ''} ${record.student?.lastName || ''}`.trim() || 'Student',
          className: entry.class?.name || '',
          present: 0,
          total: 0,
        };
        current.total += 1;
        if (record.status === 'present') current.present += 1;
        byStudent.set(studentId, current);
      });
    });
    const rows = Array.from(byStudent.values())
      .map((row) => ({ ...row, rate: row.total ? Math.round((row.present / row.total) * 100) : 0 }))
      .sort((a, b) => b.rate - a.rate || b.present - a.present);
    if (attendanceRankFilter === 'most') return rows.slice(0, 1);
    if (attendanceRankFilter === 'least') return rows.slice().reverse().slice(0, 1);
    if (attendanceRankFilter === 'least10') return rows.slice().reverse().slice(0, 10);
    return rows.slice(0, 10);
  }, [attendanceRankFilter, submittedAttendances]);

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

  const handleApprove = async (attendanceId) => {
    try {
      setApprovingId(attendanceId);
      await attendanceService.approve(attendanceId);
      toast({
        variant: 'success',
        title: 'Attendance approved',
        description: 'The attendance register is now official.',
      });
      await Promise.all([
        loadPendingAttendance(selectedSession, selectedTerm, selectedClass),
        loadSummary(selectedSession, selectedTerm, selectedClass),
      ]);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Approval failed',
        description: err.response?.data?.error || 'Attendance could not be approved.',
      });
    } finally {
      setApprovingId('');
    }
  };

  if (loading) {
    return <PageLoader label="Loading attendance tools..." />;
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
          <p className="mt-1 text-sm text-slate-500">{isTeacher ? 'Submit attendance for admin approval.' : 'Approve submitted attendance registers before they become official.'}</p>
        </div>
        {isTeacher ? <Button onClick={handleSubmit} loading={saving}>Submit Attendance</Button> : null}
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

      {!isTeacher ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Pending Attendance Review</h2>
              <p className="mt-1 text-sm text-slate-500">Approve class attendance submitted by teachers.</p>
            </div>
            <Badge variant="warning">{pendingAttendance.length} pending</Badge>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <Select label="Session" value={selectedSession} onChange={(event) => setSelectedSession(event.target.value)}>
              {activeSessionOptions.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Term" value={selectedTerm} onChange={(event) => setSelectedTerm(event.target.value)}>
              {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
            </Select>
            <Select label="Class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>
              <option value="">All Classes</option>
              {availableClasses.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
          </div>

          {pendingAttendance.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Class</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Submitted By</th>
                    <th className="px-4 py-3">Present</th>
                    <th className="px-4 py-3">Absent</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingAttendance.map((entry) => {
                    const present = entry.records?.filter((record) => record.status === 'present').length || 0;
                    const absent = entry.records?.filter((record) => record.status === 'absent').length || 0;
                    return (
                      <tr key={entry._id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{entry.class?.name || 'Unassigned class'}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(entry.date)}</td>
                        <td className="px-4 py-3 text-slate-600">{entry.markedBy ? `${entry.markedBy.firstName} ${entry.markedBy.lastName}` : 'Teacher'}</td>
                        <td className="px-4 py-3 text-emerald-700">{present}</td>
                        <td className="px-4 py-3 text-red-700">{absent}</td>
                        <td className="px-4 py-3">
                          <Button loading={approvingId === entry._id} onClick={() => handleApprove(entry._id)}>Approve</Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">No attendance submissions are waiting for approval.</p>
          )}
        </section>
      ) : null}

      {isTeacher ? <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <section className="card p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <Select label="Class" value={selectedClass} onChange={(event) => setSelectedClass(event.target.value)}>
              {availableClasses.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Session" value={selectedSession} onChange={(event) => setSelectedSession(event.target.value)}>
              {activeSessionOptions.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Term" value={selectedTerm} onChange={(event) => setSelectedTerm(event.target.value)}>
              {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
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
      </div> : null}

      {isTeacher ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-lg font-heading font-extrabold text-slate-900">Submitted Attendances</h2>
              <p className="mt-1 text-sm text-slate-500">Term log with approval status.</p>
            </div>
            <div className="grid gap-3 border-b border-slate-100 p-5 md:grid-cols-[1fr_150px_180px]">
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={attendanceLogFilters.search}
                  onChange={(event) => setAttendanceLogFilters((current) => ({ ...current, search: event.target.value }))}
                  placeholder="Search class or teacher"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-blue-300 focus:bg-white"
                />
              </div>
              <select value={attendanceLogFilters.status} onChange={(event) => setAttendanceLogFilters((current) => ({ ...current, status: event.target.value }))} className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                <option value="">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
              </select>
              <select value={attendanceLogFilters.classId} onChange={(event) => setAttendanceLogFilters((current) => ({ ...current, classId: event.target.value }))} className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                <option value="">All Classes</option>
                {availableClasses.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
              </select>
            </div>
            <div className="max-h-[380px] overflow-y-auto">
              {filteredSubmittedAttendances.length > 0 ? filteredSubmittedAttendances.map((entry) => {
                const present = entry.records?.filter((record) => record.status === 'present').length || 0;
                const absent = entry.records?.filter((record) => record.status === 'absent').length || 0;
                const status = entry.reviewStatus || (entry.isApproved ? 'approved' : 'pending');
                return (
                  <div key={entry._id} className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4 last:border-0">
                    <div>
                      <p className="font-semibold text-slate-900">{entry.class?.name || 'Class'} - {formatDate(entry.date)}</p>
                      <p className="mt-1 text-sm text-slate-500">{present} present / {absent} absent</p>
                    </div>
                    <Badge variant={status === 'approved' ? 'success' : 'warning'}>{status}</Badge>
                  </div>
                );
              }) : (
                <p className="p-8 text-center text-sm text-slate-500">No submitted attendance records match the filters.</p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-heading font-extrabold text-slate-900">
                  Attendance Analytics <BarChart2 size={18} className="text-blue-500" />
                </h2>
                <p className="mt-1 text-sm text-slate-500">Student attendance ranking for the selected term.</p>
              </div>
              <select value={attendanceRankFilter} onChange={(event) => setAttendanceRankFilter(event.target.value)} className="h-10 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm">
                <option value="top10">Top 10 Students</option>
                <option value="most">Most Regular</option>
                <option value="least">Least Performing</option>
                <option value="least10">Least 10 Students</option>
              </select>
            </div>
            <div className="space-y-3">
              {attendanceRankings.length > 0 ? attendanceRankings.map((row, index) => (
                <div key={row.studentId} className="grid grid-cols-[32px_1fr_72px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white font-bold text-slate-500">{index + 1}</span>
                  <div>
                    <p className="font-semibold text-slate-900">{row.name}</p>
                    <p className="text-xs text-slate-500">{row.className} - {row.present}/{row.total} present</p>
                  </div>
                  <span className="text-right font-extrabold text-blue-600">{row.rate}%</span>
                </div>
              )) : (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">No attendance analytics yet.</p>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
