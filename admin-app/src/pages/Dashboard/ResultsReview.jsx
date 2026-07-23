import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Eye, FileCheck2, Filter, RefreshCw, Save } from 'lucide-react';
import Button from '../../components/common/Button';
import { Select } from '../../components/common/Input';
import { toast } from '../../hooks/use-toast';
import { resultService, settingsService } from '../../services';
import { studentService } from '../../services';
import useAuthStore from '../../store/authStore';

function formatDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function calculateAverage(scores = [], fallback = 0) {
  if (typeof fallback === 'number' && fallback > 0) return fallback;
  if (!Array.isArray(scores) || scores.length === 0) return 0;

  const total = scores.reduce((sum, score) => sum + Number(score?.total || Number(score?.ca || 0) + Number(score?.exam || 0)), 0);
  return Number((total / scores.length).toFixed(1));
}

function TeacherScoreSheets() {
  const user = useAuthStore((state) => state.user);
  const [settingsData, setSettingsData] = useState({ school: null, sessions: [], classes: [], subjects: [] });
  const [students, setStudents] = useState([]);
  const [existingResults, setExistingResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [bulkSaving, setBulkSaving] = useState(false);
  const [filters, setFilters] = useState({ classId: '', session: '', term: 'First Term', subjectId: '' });
  const [scores, setScores] = useState({});

  const teacherClasses = useMemo(() => {
    const classes = settingsData.classes || [];
    if (user?.role === 'admin') return classes;
    const filtered = classes.filter((cls) =>
      cls.classTeacher?._id === user?._id ||
      cls.classTeacher === user?._id ||
      (user?.assignedClasses || []).some((item) => (item._id || item) === cls._id)
    );
    return filtered.length ? filtered : classes;
  }, [settingsData.classes, user]);

  const teacherSubjects = useMemo(() => user?.subjects?.length ? user.subjects : settingsData.subjects || [], [user, settingsData.subjects]);
  const activeSessionOptions = useMemo(() => {
    const currentId = settingsData.school?.currentSession?._id || settingsData.school?.currentSession;
    const currentSession = (settingsData.sessions || []).find((session) => session._id === currentId) || (settingsData.sessions || [])[0];
    return currentSession ? [currentSession] : [];
  }, [settingsData]);
  const activeTermOptions = useMemo(() => [settingsData.school?.currentTerm || 'First Term'], [settingsData.school?.currentTerm]);

  const classStudents = useMemo(
    () => students.filter((student) => {
      const studentClassId = student.class?._id || student.class?.id || (typeof student.class === 'string' ? student.class : '');
      return studentClassId === filters.classId && student.status === 'active';
    }),
    [students, filters.classId]
  );

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      try {
        const [settingsRes, studentsRes] = await Promise.all([
          settingsService.getSettings(),
          studentService.getAll({ limit: 500 }),
        ]);
        if (!mounted) return;
        const data = settingsRes.data || { school: null, sessions: [], classes: [], subjects: [] };
        const availableClasses = user?.role === 'admin'
          ? (data.classes || [])
          : ((data.classes || []).filter((cls) => cls.classTeacher?._id === user?._id || cls.classTeacher === user?._id || (user?.assignedClasses || []).some((item) => (item._id || item) === cls._id)));
        const defaultClass = (availableClasses.length ? availableClasses : data.classes || [])[0]?._id || '';
        const defaultSubject = (user?.subjects || [])[0]?._id || (data.subjects || [])[0]?._id || '';
        const nextFilters = {
          classId: defaultClass,
          session: data.school?.currentSession?._id || data.school?.currentSession || data.sessions?.[0]?._id || '',
          term: data.school?.currentTerm || 'First Term',
          subjectId: defaultSubject,
        };
        setSettingsData(data);
        setStudents(studentsRes.data || []);
        setFilters(nextFilters);
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load score sheets',
          description: err.response?.data?.error || 'Score sheet data could not be loaded.',
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    bootstrap();
    return () => { mounted = false; };
  }, [user]);

  useEffect(() => {
    if (!filters.classId || !filters.session || !filters.term) return;
    resultService.getClassResults(filters.classId, { session: filters.session, term: filters.term })
      .then((res) => setExistingResults(res.data || []))
      .catch(() => setExistingResults([]));
  }, [filters.classId, filters.session, filters.term]);

  useEffect(() => {
    const nextScores = {};
    classStudents.forEach((student) => {
      const result = existingResults.find((item) => item.student?._id === student._id);
      const subjectScore = result?.scores?.find((score) => score.subject?._id === filters.subjectId);
      nextScores[student._id] = {
        ca: subjectScore?.ca ?? '',
        exam: subjectScore?.exam ?? '',
        comment: result?.comment || '',
      };
    });
    setScores(nextScores);
  }, [classStudents, existingResults, filters.subjectId]);

  const updateScore = (studentId, key, value) => {
    setScores((current) => ({ ...current, [studentId]: { ...(current[studentId] || {}), [key]: value } }));
  };

  const getStudentResult = (studentId) => existingResults.find((item) => item.student?._id === studentId);

  const saveStudentScore = async (student) => {
    const score = scores[student._id] || {};
    try {
      setSavingId(student._id);
      await resultService.saveResult({
        student: student._id,
        session: filters.session,
        term: filters.term,
        classId: filters.classId,
        comment: score.comment || '',
        scores: [
          {
            subject: filters.subjectId,
            ca: Number(score.ca || 0),
            exam: Number(score.exam || 0),
          },
        ],
      });
      toast({ variant: 'success', title: 'Score saved', description: `${student.firstName} ${student.lastName}'s score was submitted for review.` });
      const res = await resultService.getClassResults(filters.classId, { session: filters.session, term: filters.term });
      setExistingResults(res.data || []);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Score save failed',
        description: err.response?.data?.error || 'The score could not be submitted.',
      });
    } finally {
      setSavingId('');
    }
  };

  const saveAllScores = async () => {
    try {
      setBulkSaving(true);
      const rowsToSave = classStudents.filter((student) => {
        const score = scores[student._id] || {};
        return score.ca !== '' || score.exam !== '';
      });
      await Promise.all(rowsToSave.map((student) => {
        const score = scores[student._id] || {};
        return resultService.saveResult({
          student: student._id,
          session: filters.session,
          term: filters.term,
          classId: filters.classId,
          comment: score.comment || '',
          scores: [{ subject: filters.subjectId, ca: Number(score.ca || 0), exam: Number(score.exam || 0) }],
        });
      }));
      toast({ variant: 'success', title: 'Scores saved', description: `${rowsToSave.length} score row(s) were submitted for review.` });
      const res = await resultService.getClassResults(filters.classId, { session: filters.session, term: filters.term });
      setExistingResults(res.data || []);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Bulk save failed', description: err.response?.data?.error || 'Some scores could not be submitted.' });
    } finally {
      setBulkSaving(false);
    }
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading score sheets...</div>;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-slate-900">Score Sheets</h1>
          <p className="mt-1 text-base text-slate-500">Enter scores for your assigned subject and class.</p>
        </div>
        <Button icon={Save} loading={bulkSaving} onClick={saveAllScores}>Save All Scores</Button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Select label="Class" value={filters.classId} onChange={(e) => setFilters((current) => ({ ...current, classId: e.target.value }))}>
            {teacherClasses.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </Select>
          <Select label="Subject" value={filters.subjectId} onChange={(e) => setFilters((current) => ({ ...current, subjectId: e.target.value }))}>
            {teacherSubjects.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </Select>
          <Select label="Session" value={filters.session} onChange={(e) => setFilters((current) => ({ ...current, session: e.target.value }))}>
            {activeSessionOptions.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </Select>
          <Select label="Term" value={filters.term} onChange={(e) => setFilters((current) => ({ ...current, term: e.target.value }))}>
            {activeTermOptions.map((term) => <option key={term} value={term}>{term}</option>)}
          </Select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <h2 className="text-xl font-heading font-extrabold text-slate-900">Class Score Sheet</h2>
          <p className="mt-1 text-sm text-slate-500">{classStudents.length} active student(s)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">CA / 40</th>
                <th className="px-4 py-3">Exam / 60</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Comment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {classStudents.length > 0 ? classStudents.map((student) => {
                const score = scores[student._id] || {};
                const result = getStudentResult(student._id);
                const total = Number(score.ca || 0) + Number(score.exam || 0);
                return (
                  <tr key={student._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                      <p className="text-xs text-slate-500">{student.studentId || 'No student ID'}</p>
                    </td>
                    <td className="px-4 py-3"><input type="number" min="0" max="40" value={score.ca} onChange={(e) => updateScore(student._id, 'ca', e.target.value)} className="w-24 rounded-lg border border-slate-200 px-3 py-2" /></td>
                    <td className="px-4 py-3"><input type="number" min="0" max="60" value={score.exam} onChange={(e) => updateScore(student._id, 'exam', e.target.value)} className="w-24 rounded-lg border border-slate-200 px-3 py-2" /></td>
                    <td className="px-4 py-3 font-bold text-slate-900">{total}</td>
                    <td className="px-4 py-3"><input value={score.comment} onChange={(e) => updateScore(student._id, 'comment', e.target.value)} className="w-56 rounded-lg border border-slate-200 px-3 py-2" placeholder="Optional" /></td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${result?.reviewStatus === 'approved' ? 'bg-emerald-100 text-emerald-700' : result?.reviewStatus === 'revision_requested' ? 'bg-amber-100 text-amber-700' : result ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                        {(result?.reviewStatus || 'not submitted').replace('_', ' ')}
                      </span>
                      {result?.reviewNote ? <p className="mt-2 max-w-xs text-xs text-amber-700">{result.reviewNote}</p> : null}
                    </td>
                    <td className="px-4 py-3"><Button icon={Save} loading={savingId === student._id} onClick={() => saveStudentScore(student)}>Save</Button></td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="7" className="px-4 py-10 text-center text-slate-500">No active students found for this class.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AdminResultsReview() {
  const [settingsData, setSettingsData] = useState({ school: null, sessions: [], classes: [] });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState('');
  const [bulkApproving, setBulkApproving] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [detailResult, setDetailResult] = useState(null);
  const [revisionRequest, setRevisionRequest] = useState({ open: false, resultId: '', note: '' });
  const [filters, setFilters] = useState({
    session: '',
    term: '',
    classId: '',
  });

  const loadSettings = async () => {
    const res = await settingsService.getSettings();
    const data = res.data || { school: null, sessions: [], classes: [] };
    setSettingsData(data);

    setFilters((current) => ({
      session: current.session || data.school?.currentSession?._id || data.school?.currentSession || '',
      term: current.term || data.school?.currentTerm || '',
      classId: current.classId || '',
    }));
  };

  const loadPendingResults = async (activeFilters) => {
    const params = {};
    if (activeFilters.session) params.session = activeFilters.session;
    if (activeFilters.term) params.term = activeFilters.term;
    if (activeFilters.classId) params.classId = activeFilters.classId;

    const res = await resultService.getPendingResults(params);
    setResults(Array.isArray(res.data) ? res.data : []);
  };

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        setLoading(true);
        const settingsRes = await settingsService.getSettings();
        if (!mounted) return;

        const data = settingsRes.data || { school: null, sessions: [], classes: [] };
        setSettingsData(data);

        const initialFilters = {
          session: data.school?.currentSession?._id || data.school?.currentSession || '',
          term: data.school?.currentTerm || '',
          classId: '',
        };

        setFilters(initialFilters);
        const pendingRes = await resultService.getPendingResults(initialFilters);
        if (!mounted) return;
        setResults(Array.isArray(pendingRes.data) ? pendingRes.data : []);
      } catch (err) {
        console.error('Failed to load results review data', err);
        toast({
          variant: 'destructive',
          title: 'Unable to load review queue',
          description: err.response?.data?.error || 'Pending results could not be loaded.',
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    bootstrap();
    return () => {
      mounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    try {
      setRefreshing(true);
      await loadSettings();
      await loadPendingResults(filters);
    } catch (err) {
      console.error('Failed to refresh pending results', err);
      toast({
        variant: 'destructive',
        title: 'Refresh failed',
        description: err.response?.data?.error || 'Pending results could not be refreshed.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleFilterChange = (key, value) => {
    const nextFilters = { ...filters, [key]: value };
    setFilters(nextFilters);
    loadPendingResults(nextFilters).catch(() => {});
  };

  const applyFilters = async () => {
    try {
      setRefreshing(true);
      await loadPendingResults(filters);
    } catch (err) {
      console.error('Failed to apply results filters', err);
      toast({
        variant: 'destructive',
        title: 'Could not apply filters',
        description: err.response?.data?.error || 'Try adjusting the selected session, term, or class.',
      });
    } finally {
      setRefreshing(false);
    }
  };

  const handleApprove = async (resultId) => {
    try {
      setApprovingId(resultId);
      await resultService.approve(resultId);
      await loadPendingResults(filters);
      toast({
        variant: 'success',
        title: 'Result approved',
        description: 'The selected student result is now part of the official record.',
      });
    } catch (err) {
      console.error('Failed to approve result', err);
      toast({
        variant: 'destructive',
        title: 'Approval failed',
        description: err.response?.data?.error || 'The result could not be approved right now.',
      });
    } finally {
      setApprovingId('');
    }
  };

  const handleBulkApprove = async () => {
    if (!selectedIds.length) return;
    try {
      setBulkApproving(true);
      await resultService.bulkApprove(selectedIds);
      setSelectedIds([]);
      await loadPendingResults(filters);
      toast({
        variant: 'success',
        title: 'Results approved',
        description: `${selectedIds.length} result record(s) were approved successfully.`,
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Bulk approval failed',
        description: err.response?.data?.error || 'Selected results could not be approved.',
      });
    } finally {
      setBulkApproving(false);
    }
  };

  const toggleResultSelection = (resultId) => {
    setSelectedIds((current) => current.includes(resultId) ? current.filter((id) => id !== resultId) : [...current, resultId]);
  };

  const toggleAll = () => {
    setSelectedIds((current) => current.length === results.length ? [] : results.map((item) => item._id));
  };

  const handleRequestRevision = async () => {
    try {
      await resultService.requestRevision(revisionRequest.resultId, revisionRequest.note);
      setRevisionRequest({ open: false, resultId: '', note: '' });
      await loadPendingResults(filters);
      toast({
        variant: 'success',
        title: 'Revision requested',
        description: 'The teacher will need to review and resubmit this result.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Revision request failed',
        description: err.response?.data?.error || 'The revision request could not be saved.',
      });
    }
  };

  const handleDownloadResult = async (result) => {
    try {
      const blob = await resultService.downloadReportCard(result._id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const studentId = result.student?.studentId || result._id;
      link.href = url;
      link.download = `report-card-${studentId}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Download failed',
        description: err.response?.data?.error || 'The result could not be downloaded.',
      });
    }
  };

  const sessions = useMemo(() => {
    const currentId = settingsData.school?.currentSession?._id || settingsData.school?.currentSession;
    const currentSession = (settingsData.sessions || []).find((session) => session._id === currentId) || (settingsData.sessions || [])[0];
    return currentSession ? [currentSession] : [];
  }, [settingsData]);
  const terms = useMemo(() => [settingsData.school?.currentTerm || 'First Term'], [settingsData.school?.currentTerm]);
  const classes = settingsData.classes || [];
  const totalPending = results.length;
  const affectedClasses = useMemo(() => new Set(results.map((item) => item.class?._id || item.class?.name)).size, [results]);
  const averageSubjects = useMemo(() => {
    if (!results.length) return 0;
    return Math.round(results.reduce((sum, item) => sum + (item.scores?.length || 0), 0) / results.length);
  }, [results]);

  if (loading) {
    return <div className="p-10 text-center text-slate-500">Loading pending results...</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-slate-900">Results Review</h1>
          <p className="mt-1 text-base text-slate-500">
            Approve submitted class results before they become part of official records.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            icon={RefreshCw}
            className="bg-white font-semibold"
            loading={refreshing}
            onClick={handleRefresh}
          >
            Refresh
          </Button>
          <Button variant="primary" icon={Filter} className="font-semibold" onClick={applyFilters}>
            Apply Filters
          </Button>
          <Button variant="outline" loading={bulkApproving} disabled={!selectedIds.length} onClick={handleBulkApprove}>
            Approve Selected
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Pending Results</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{totalPending}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Affected Classes</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{affectedClasses}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Average Subjects / Result</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{averageSubjects}</p>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={18} className="text-slate-500" />
          <h2 className="text-lg font-heading font-extrabold text-slate-900">Filter Queue</h2>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Select label="Session" value={filters.session} onChange={(e) => handleFilterChange('session', e.target.value)}>
            {sessions.map((session) => (
              <option key={session._id} value={session._id}>
                {session.name}
              </option>
            ))}
          </Select>

          <Select label="Term" value={filters.term} onChange={(e) => handleFilterChange('term', e.target.value)}>
            {terms.map((term) => <option key={term} value={term}>{term}</option>)}
          </Select>

          <Select label="Class" value={filters.classId} onChange={(e) => handleFilterChange('classId', e.target.value)}>
            <option value="">All Classes</option>
            {classes.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-6">
          <div>
            <h2 className="text-xl font-heading font-extrabold text-slate-900">Pending Submission Queue</h2>
            <p className="mt-1 text-sm text-slate-500">
              Each row is a student result awaiting admin approval.
            </p>
          </div>
          <div className="rounded-full bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700">
            {totalPending} waiting
          </div>
        </div>

        {results.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left">
              <thead className="bg-slate-50/80 text-sm uppercase tracking-[0.12em] text-slate-500">
                <tr>
                  <th className="px-6 py-4">
                    <input type="checkbox" checked={results.length > 0 && selectedIds.length === results.length} onChange={toggleAll} />
                  </th>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Session / Term</th>
                  <th className="px-6 py-4">Subjects</th>
                  <th className="px-6 py-4">Average</th>
                  <th className="px-6 py-4">Last Updated</th>
                  <th className="px-6 py-4">Action</th>
                </tr>
              </thead>
              <tbody>
                {results.map((result) => {
                  const average = calculateAverage(result.scores, result.averageScore);

                  return (
                    <tr key={result._id} className="border-t border-slate-100 align-top">
                      <td className="px-6 py-5">
                        <input type="checkbox" checked={selectedIds.includes(result._id)} onChange={() => toggleResultSelection(result._id)} />
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-bold text-slate-900">
                          {result.student?.firstName} {result.student?.lastName}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {result.student?.studentId || 'No student ID'}
                        </p>
                        {result.comment ? (
                          <p className="mt-2 max-w-xs text-sm text-slate-500">{result.comment}</p>
                        ) : null}
                      </td>
                      <td className="px-6 py-5 text-sm text-slate-700">
                        {result.class?.name || 'Unassigned class'}
                      </td>
                      <td className="px-6 py-5 text-sm text-slate-700">
                        <p>{result.session?.name || 'Session not set'}</p>
                        <p className="mt-1 text-slate-500">{result.term || 'Term not set'}</p>
                      </td>
                      <td className="px-6 py-5">
                        <p className="font-semibold text-slate-900">{result.scores?.length || 0} subjects</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {(result.scores || []).slice(0, 3).map((score) => (
                            <span
                              key={score._id || score.subject?._id || score.subject?.name}
                              className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"
                            >
                              {score.subject?.name || 'Subject'} {Number(score.total || Number(score.ca || 0) + Number(score.exam || 0))}
                            </span>
                          ))}
                          {(result.scores?.length || 0) > 3 ? (
                            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                              +{result.scores.length - 3} more
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-700">
                          {average}%
                        </span>
                      </td>
                      <td className="px-6 py-5 text-sm text-slate-500">{formatDate(result.updatedAt)}</td>
                      <td className="px-6 py-5">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            icon={Eye}
                            className="font-semibold"
                            onClick={() => setDetailResult(result)}
                          >
                            View
                          </Button>
                          <Button
                            variant="outline"
                            icon={Download}
                            className="font-semibold"
                            onClick={() => handleDownloadResult(result)}
                          >
                            Download
                          </Button>
                          <Button
                            variant="primary"
                            icon={CheckCircle2}
                            className="font-semibold"
                            loading={approvingId === result._id}
                            onClick={() => handleApprove(result._id)}
                          >
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            className="font-semibold"
                            onClick={() => setRevisionRequest({ open: true, resultId: result._id, note: result.reviewNote || '' })}
                          >
                            Request Revision
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-10 text-center">
            <FileCheck2 size={28} className="mx-auto text-emerald-500" />
            <p className="mt-3 text-lg font-bold text-slate-900">No pending results found</p>
            <p className="mt-1 text-sm text-slate-500">
              There are no unapproved result submissions for the selected filters.
            </p>
          </div>
        )}
      </section>

      {detailResult ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Result Details</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {detailResult.student?.firstName} {detailResult.student?.lastName} - {detailResult.class?.name || 'Class not set'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" icon={Download} onClick={() => handleDownloadResult(detailResult)}>Download</Button>
                <button onClick={() => setDetailResult(null)} className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100">Close</button>
              </div>
            </div>
            <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase tracking-wide text-slate-400">Session</p><p className="mt-1 font-semibold text-slate-900">{detailResult.session?.name || 'Not set'}</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase tracking-wide text-slate-400">Term</p><p className="mt-1 font-semibold text-slate-900">{detailResult.term || 'Not set'}</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase tracking-wide text-slate-400">Average</p><p className="mt-1 font-semibold text-slate-900">{calculateAverage(detailResult.scores, detailResult.averageScore)}%</p></div>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Subject</th>
                    <th className="px-4 py-3">CA</th>
                    <th className="px-4 py-3">Exam</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Grade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(detailResult.scores || []).map((score) => (
                    <tr key={score._id || score.subject?._id || score.subject?.name}>
                      <td className="px-4 py-3 font-medium text-slate-900">{score.subject?.name || 'Subject'}</td>
                      <td className="px-4 py-3">{score.ca}</td>
                      <td className="px-4 py-3">{score.exam}</td>
                      <td className="px-4 py-3">{score.total || Number(score.ca || 0) + Number(score.exam || 0)}</td>
                      <td className="px-4 py-3">{score.grade || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {detailResult.comment ? <p className="mt-4 text-sm text-slate-600"><span className="font-semibold text-slate-900">Teacher comment:</span> {detailResult.comment}</p> : null}
          </div>
        </div>
      ) : null}

      {revisionRequest.open ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-900">Request Revision</h2>
            <p className="mt-1 text-sm text-slate-500">Add a short note for the teacher before sending this result back.</p>
            <textarea
              value={revisionRequest.note}
              onChange={(event) => setRevisionRequest((current) => ({ ...current, note: event.target.value }))}
              className="mt-4 min-h-[120px] w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
              placeholder="Explain what should be corrected..."
            />
            <div className="mt-4 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setRevisionRequest({ open: false, resultId: '', note: '' })}>Cancel</Button>
              <Button onClick={handleRequestRevision}>Send Back</Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function ResultsReview() {
  const role = useAuthStore((state) => state.user?.role);
  return role === 'teacher' ? <TeacherScoreSheets /> : <AdminResultsReview />;
}
