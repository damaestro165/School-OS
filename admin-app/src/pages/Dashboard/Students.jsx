import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, CalendarCheck2, Download, GraduationCap, Plus, Search, Upload, Users, Wallet } from 'lucide-react';
import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import PageLoader from '../../components/common/PageLoader';
import { Select } from '../../components/common/Input';
import { toast } from '../../hooks/use-toast';
import { feeService, settingsService, studentService } from '../../services';

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

export default function Students() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [studentsData, setStudentsData] = useState([]);
  const [classes, setClasses] = useState([]);
  const [outstandingRows, setOutstandingRows] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [importing, setImporting] = useState(false);
  const [bulkImportClass, setBulkImportClass] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loadPage = async () => {
      try {
        setLoading(true);
        const [studentsRes, settingsRes, outstandingRes] = await Promise.all([
          studentService.getAll({ limit: 200 }),
          settingsService.getSettings(),
          feeService.getOutstanding(),
        ]);

        setStudentsData(studentsRes.data || []);
        setClasses(settingsRes.data?.classes || []);
        setOutstandingRows(outstandingRes.data || []);
        setBulkImportClass(settingsRes.data?.classes?.[0]?._id || '');
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load students',
          description: err.response?.data?.error || 'Student records could not be loaded right now.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadPage();
  }, []);

  const filteredStudents = useMemo(() => {
    return studentsData.filter((student) => {
      const haystack = `${student.firstName} ${student.lastName} ${student.studentId || ''}`.toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesClass = classFilter === 'all' || student.class?._id === classFilter;
      const matchesStatus = statusFilter === 'all' || student.status === statusFilter;
      return matchesSearch && matchesClass && matchesStatus;
    });
  }, [studentsData, search, classFilter, statusFilter]);

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { numeric: true })),
    [classes]
  );

  const activeCount = studentsData.filter((student) => student.status === 'active').length;
  const graduatingCount = studentsData.filter((student) => student.status === 'graduated').length;
  const outstandingCount = outstandingRows.length;
  const outstandingValue = outstandingRows.reduce((sum, row) => sum + Number(row.outstanding || 0), 0);

  const reloadStudents = async () => {
    const [studentsRes, outstandingRes] = await Promise.all([
      studentService.getAll({ limit: 200 }),
      feeService.getOutstanding(),
    ]);
    setStudentsData(studentsRes.data || []);
    setOutstandingRows(outstandingRes.data || []);
  };

  const handleBulkImport = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!bulkImportClass) {
      toast({
        variant: 'destructive',
        title: 'Select a class first',
        description: 'Choose the class that should receive the imported students.',
      });
      event.target.value = '';
      return;
    }

    try {
      setImporting(true);
      const form = new FormData();
      form.append('file', file);
      form.append('classId', bulkImportClass);
      const res = await studentService.bulkImport(form);
      await reloadStudents();
      toast({
        variant: 'success',
        title: 'Bulk import complete',
        description: res.message || 'Student records were imported successfully.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Bulk import failed',
        description: err.response?.data?.error || 'The student file could not be imported.',
      });
    } finally {
      setImporting(false);
      event.target.value = '';
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const blob = await studentService.downloadBulkImportTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'student-bulk-import-template.xlsx';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Template download failed',
        description: err.response?.data?.error || 'The import template could not be downloaded.',
      });
    }
  };

  if (loading) {
    return <PageLoader label="Loading students..." />;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="page-title">Student Management</h1>
          <p className="page-subtitle">Manage enrollment, records, attendance follow-up, and student finance status.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileInputRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleBulkImport} disabled={importing} />
          <Button variant="outline" icon={Download} type="button" onClick={handleDownloadTemplate}>
            Download Excel Template
          </Button>
          <Button variant="outline" icon={CalendarCheck2} onClick={() => navigate('/dashboard/attendance')}>
            Attendance
          </Button>
          <Button variant="primary" icon={Plus} onClick={() => navigate('/dashboard/students/enroll')}>
            Enroll New Student
          </Button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 lg:grid-cols-[minmax(220px,280px)_1fr_auto] lg:items-end">
          <Select label="Import Destination" value={bulkImportClass} onChange={(event) => setBulkImportClass(event.target.value)} className="mb-0">
            <option value="">Select class</option>
            {sortedClasses.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </Select>
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
            Choose the class first, then import the spreadsheet. New setup now creates separate classes like JSS 1, JSS 2, JSS 3 and SS 1, SS 2, SS 3.
          </div>
          <Button
            variant="outline"
            icon={Upload}
            loading={importing}
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10"
          >
            Bulk Import Excel
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="stat-card">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-600"><Users size={20} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500">Total Students</p>
            <p className="text-2xl font-bold text-slate-900">{studentsData.length}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="rounded-xl bg-emerald-100 p-3 text-emerald-600"><BarChart3 size={20} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500">Active Students</p>
            <p className="text-2xl font-bold text-slate-900">{activeCount}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="rounded-xl bg-violet-100 p-3 text-violet-600"><GraduationCap size={20} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500">Graduated</p>
            <p className="text-2xl font-bold text-slate-900">{graduatingCount}</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="rounded-xl bg-amber-100 p-3 text-amber-600"><Wallet size={20} /></div>
          <div>
            <p className="text-xs font-medium text-slate-500">Outstanding Fees</p>
            <p className="text-2xl font-bold text-slate-900">{formatCurrency(outstandingValue)}</p>
            <p className="text-xs text-slate-400">{outstandingCount} student account(s)</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        <div className="space-y-6">
          <div className="card p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Quick Actions</h3>
            <div className="space-y-1">
              <button onClick={() => navigate('/dashboard/students')} className="flex w-full items-center gap-2.5 rounded-xl bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                <Users size={16} />
                All Students
              </button>
              <button onClick={() => navigate('/dashboard/students/enroll')} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50">
                <Plus size={16} />
                Enroll Student
              </button>
              <button onClick={() => navigate('/dashboard/attendance')} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50">
                <CalendarCheck2 size={16} />
                Attendance
              </button>
              <button onClick={() => navigate('/dashboard/reports')} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50">
                <BarChart3 size={16} />
                Reports
              </button>
            </div>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">Filters</h3>
            <Select label="Class" value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
              <option value="all">All Classes</option>
              {sortedClasses.map((item) => (
                <option key={item._id} value={item._id}>{item.name}</option>
              ))}
            </Select>
            <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="graduated">Graduated</option>
              <option value="withdrawn">Withdrawn</option>
            </Select>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-80">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name or student ID..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="input pl-10"
              />
            </div>
            <p className="text-sm text-slate-500">{filteredStudents.length} record(s)</p>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Student</th>
                  <th className="px-6 py-4">Student ID</th>
                  <th className="px-6 py-4">Class</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Guardian</th>
                  <th className="px-6 py-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length > 0 ? filteredStudents.map((student) => (
                  <tr key={student._id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{student.firstName} {student.lastName}</p>
                      <p className="text-xs text-slate-500">{student.gender || 'Not set'}</p>
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-700">{student.studentId || 'Pending'}</td>
                    <td className="px-6 py-4">
                      <Badge variant="primary">{student.class?.name || 'Unassigned'}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={
                          student.status === 'active'
                            ? 'success'
                            : student.status === 'graduated'
                              ? 'secondary'
                              : 'danger'
                        }
                      >
                        {student.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{student.parentName || 'Not recorded'}</td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => navigate(`/dashboard/students/${student._id}`)}
                        className="text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
                      >
                        View Profile
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center text-slate-500">
                      No students matched the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
