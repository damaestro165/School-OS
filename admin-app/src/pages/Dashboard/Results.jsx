import { useEffect, useMemo, useState } from 'react';
import { BarChart2, Download, Filter, Share2 } from 'lucide-react';
import Button from '../../components/common/Button';
import { Select } from '../../components/common/Input';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { toast } from '../../hooks/use-toast';
import { resultService, settingsService } from '../../services';
import useAuthStore from '../../store/authStore';

function averageFor(result) {
  if (Number(result?.averageScore || 0) > 0) return Number(result.averageScore);
  const scores = result?.scores || [];
  if (!scores.length) return 0;
  return Math.round(scores.reduce((sum, score) => sum + Number(score.total || Number(score.ca || 0) + Number(score.exam || 0)), 0) / scores.length);
}

export default function Results() {
  const user = useAuthStore((state) => state.user);
  const isTeacher = user?.role === 'teacher';
  const [loading, setLoading] = useState(true);
  const [settingsData, setSettingsData] = useState({ school: null, sessions: [], classes: [], subjects: [] });
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({ classId: '', session: '', term: '', ranking: 'top10' });

  const availableClasses = useMemo(() => {
    const classes = settingsData.classes || [];
    if (!isTeacher) return classes;
    const filtered = classes.filter((cls) =>
      cls.classTeacher?._id === user?._id ||
      cls.classTeacher === user?._id ||
      (user?.assignedClasses || []).some((item) => (item._id || item) === cls._id)
    );
    return filtered.length ? filtered : classes;
  }, [isTeacher, settingsData.classes, user]);

  const loadResults = async (activeFilters) => {
    if (!activeFilters.classId) {
      setResults([]);
      return;
    }
    const res = await resultService.getClassResults(activeFilters.classId, {
      session: activeFilters.session || undefined,
      term: activeFilters.term || undefined,
    });
    setResults(res.data || []);
  };

  const handleFilterChange = (key, value) => {
    const nextFilters = { ...filters, [key]: value };
    setFilters(nextFilters);
    loadResults(nextFilters).catch(() => {});
  };

  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      try {
        const settingsRes = await settingsService.getSettings();
        if (!mounted) return;
        const data = settingsRes.data || { school: null, sessions: [], classes: [], subjects: [] };
        const rawClasses = data.classes || [];
        const teacherFiltered = isTeacher
          ? rawClasses.filter((cls) => cls.classTeacher?._id === user?._id || cls.classTeacher === user?._id || (user?.assignedClasses || []).some((item) => (item._id || item) === cls._id))
          : rawClasses;
        const classes = teacherFiltered.length ? teacherFiltered : rawClasses;
        const nextFilters = {
          classId: classes[0]?._id || '',
          session: data.school?.currentSession?._id || data.school?.currentSession || data.sessions?.[0]?._id || '',
          term: data.school?.currentTerm || 'First Term',
          ranking: 'top10',
        };
        setSettingsData(data);
        setFilters(nextFilters);
        await loadResults(nextFilters);
      } catch (err) {
        toast({ variant: 'destructive', title: 'Unable to load results', description: err.response?.data?.error || 'Results could not be loaded.' });
      } finally {
        if (mounted) setLoading(false);
      }
    };
    bootstrap();
    return () => { mounted = false; };
  }, [isTeacher, user]);

  const analyticsRows = useMemo(() => {
    const rows = results.map((result) => ({
      id: result._id,
      student: `${result.student?.firstName || ''} ${result.student?.lastName || ''}`.trim() || 'Student',
      className: result.class?.name || '',
      average: averageFor(result),
      result,
    })).sort((a, b) => b.average - a.average);
    if (filters.ranking === 'best') return rows.slice(0, 1);
    if (filters.ranking === 'least') return rows.slice().reverse().slice(0, 1);
    if (filters.ranking === 'least10') return rows.slice().reverse().slice(0, 10);
    return rows.slice(0, 10);
  }, [filters.ranking, results]);

  const downloadResult = async (result) => {
    try {
      const blob = await resultService.downloadReportCard(result._id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `report-card-${result.student?.studentId || result._id}.pdf`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Download failed', description: err.response?.data?.error || 'The result could not be downloaded.' });
    }
  };

  const applyFilters = async () => {
    try {
      await loadResults(filters);
    } catch (err) {
      toast({ variant: 'destructive', title: 'Filter failed', description: err.response?.data?.error || 'Results could not be refreshed.' });
    }
  };

  if (loading) return <PageLoader label="Loading results..." />;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-heading font-extrabold text-slate-900">Results</h1>
          <p className="mt-1 text-base text-slate-500">View score-sheet outputs and student performance analytics.</p>
        </div>
        <Button icon={Filter} onClick={applyFilters}>Apply Filters</Button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Select label="Class" value={filters.classId} onChange={(event) => handleFilterChange('classId', event.target.value)}>
            {availableClasses.map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </Select>
          <Select label="Session" value={filters.session} onChange={(event) => handleFilterChange('session', event.target.value)}>
            {(settingsData.sessions || []).map((item) => <option key={item._id} value={item._id}>{item.name}</option>)}
          </Select>
          <Select label="Term" value={filters.term} onChange={(event) => handleFilterChange('term', event.target.value)}>
            <option value="First Term">First Term</option>
            <option value="Second Term">Second Term</option>
            <option value="Third Term">Third Term</option>
          </Select>
          <Select label="Results Analytics" value={filters.ranking} onChange={(event) => setFilters((current) => ({ ...current, ranking: event.target.value }))}>
            <option value="top10">Top 10 Students</option>
            <option value="best">Best Performing Student</option>
            <option value="least">Least Performing Student</option>
            <option value="least10">Least 10 Students</option>
          </Select>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-heading font-extrabold text-slate-900">
          Results Analytics <BarChart2 size={18} className="text-blue-500" />
        </h2>
        <div className="space-y-3">
          {analyticsRows.length > 0 ? analyticsRows.map((row, index) => (
            <div key={row.id} className="grid grid-cols-[32px_1fr_80px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sm font-bold text-slate-500">{index + 1}</span>
              <div>
                <p className="font-semibold text-slate-900">{row.student}</p>
                <p className="text-xs text-slate-500">{row.className}</p>
              </div>
              <span className="text-right font-extrabold text-blue-600">{row.average}%</span>
            </div>
          )) : <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">No results available for this class.</p>}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-6">
          <h2 className="text-xl font-heading font-extrabold text-slate-900">Student Results</h2>
          <p className="mt-1 text-sm text-slate-500">{results.length} result record(s)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Subjects</th>
                <th className="px-4 py-3">Average</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {results.map((result) => (
                <tr key={result._id}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{result.student?.firstName} {result.student?.lastName}</td>
                  <td className="px-4 py-3 text-slate-600">{result.scores?.length || 0}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{averageFor(result)}%</td>
                  <td className="px-4 py-3"><Badge variant={result.isApproved ? 'success' : 'warning'}>{result.reviewStatus || (result.isApproved ? 'approved' : 'pending')}</Badge></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button variant="outline" icon={Download} onClick={() => downloadResult(result)}>Download</Button>
                      <Button variant="outline" icon={Share2} onClick={() => navigator.clipboard?.writeText(`${window.location.origin}/dashboard/results`)}>Share</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {results.length === 0 ? <tr><td colSpan="5" className="px-4 py-10 text-center text-slate-500">No results found.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
