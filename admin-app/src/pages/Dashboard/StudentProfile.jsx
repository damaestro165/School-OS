import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, CreditCard, Download, Edit2, GraduationCap, Home, IdCard, Mail, Phone, RefreshCcw, Trash2, UploadCloud, User2, Users, Wallet, X } from 'lucide-react';
import { Badge } from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Input, { Select } from '../../components/common/Input';
import { toast } from '../../hooks/use-toast';
import { attendanceService, feeService, resultService, settingsService, studentService } from '../../services';
import useAuthStore from '../../store/authStore';
import { isValidEmail, isValidPhone } from '../../utils/validation';

function formatDate(value) {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatCurrency(value) {
  return `$${Number(value || 0).toLocaleString()}`;
}

function formatStatusLabel(value) {
  if (!value) return 'Unknown';
  return String(value).replace('_', ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.user?.role);
  const isAdmin = role === 'admin';
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);
  const [payments, setPayments] = useState([]);
  const [results, setResults] = useState([]);
  const [attendance, setAttendance] = useState(null);
  const [ledger, setLedger] = useState(null);
  const [deletingStudent, setDeletingStudent] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [classOptions, setClassOptions] = useState([]);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [resettingPortal, setResettingPortal] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    gender: 'Male',
    dateOfBirth: '',
    class: '',
    status: 'active',
    parentName: '',
    parentPhone: '',
    parentEmail: '',
    parentAddress: '',
  });

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const [studentRes, paymentsRes, resultsRes, attendanceRes, settingsRes, ledgerRes] = await Promise.all([
          studentService.getOne(id),
          feeService.getStudentPayments(id),
          resultService.getStudentResults(id),
          attendanceService.getStudent(id),
          isAdmin ? settingsService.getSettings() : Promise.resolve(null),
          feeService.getStudentLedger(id).catch(() => ({ data: null })),
        ]);

        setStudent(studentRes.data || null);
        setPayments(paymentsRes.data || []);
        setResults(resultsRes.data || []);
        setAttendance(attendanceRes.data || null);
        setClassOptions(settingsRes?.data?.classes || []);
        setLedger(ledgerRes?.data || null);
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load student profile',
          description: err.response?.data?.error || 'This student record could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [id, isAdmin]);

  const handleDeleteStudent = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this student record? This action cannot be undone.")) {
      return;
    }
    try {
      setDeletingStudent(true);
      await studentService.delete(id);
      toast({
        variant: 'success',
        title: 'Student deleted',
        description: 'The student record has been permanently deleted.',
      });
      navigate('/dashboard/students');
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Delete failed',
        description: err.response?.data?.error || 'The student record could not be deleted.',
      });
    } finally {
      setDeletingStudent(false);
    }
  };

  const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
  const approvedResults = useMemo(() => results.filter((result) => result.isApproved), [results]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading student profile...</div>;
  }

  if (!student) {
    return <div className="p-8 text-center text-slate-500">Student record not found.</div>;
  }

  const handleChange = (key, value) => {
    setFormData((current) => ({ ...current, [key]: value }));
    setFormErrors((current) => ({ ...current, [key]: null, submit: null }));
  };

  const openEditModal = () => {
    setFormErrors({});
    setFormData({
      firstName: student.firstName || '',
      lastName: student.lastName || '',
      middleName: student.middleName || '',
      gender: student.gender || 'Male',
      dateOfBirth: student.dateOfBirth ? String(student.dateOfBirth).slice(0, 10) : '',
      class: student.class?._id || '',
      status: student.status || 'active',
      parentName: student.parentName || '',
      parentPhone: student.parentPhone || '',
      parentEmail: student.parentEmail || '',
      parentAddress: student.parentAddress || '',
    });
    setIsEditOpen(true);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!formData.firstName.trim()) nextErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) nextErrors.lastName = 'Last name is required';
    if (!formData.class) nextErrors.class = 'Please select a class';
    if (!formData.gender) nextErrors.gender = 'Please select gender';
    if (formData.parentPhone && !isValidPhone(formData.parentPhone)) nextErrors.parentPhone = 'Enter a valid phone number';
    if (formData.parentEmail && !isValidEmail(formData.parentEmail)) nextErrors.parentEmail = 'Enter a valid email address';

    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    try {
      setSavingProfile(true);
      const payload = {
        ...formData,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        middleName: formData.middleName.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        parentEmail: formData.parentEmail.trim(),
        parentAddress: formData.parentAddress.trim(),
      };

      const res = await studentService.update(id, payload);
      setStudent(res.data || null);
      setIsEditOpen(false);
      toast({
        variant: 'success',
        title: 'Student updated',
        description: 'The student profile was updated successfully.',
      });
    } catch (err) {
      const message = err.response?.data?.error || 'The student profile could not be updated.';
      setFormErrors({ submit: message });
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: message,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        variant: 'destructive',
        title: 'Invalid file type',
        description: 'Please choose an image file for the student photo.',
      });
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: 'File too large',
        description: 'Student photos must be 5MB or smaller.',
      });
      event.target.value = '';
      return;
    }

    try {
      setUploadingPhoto(true);
      const formData = new FormData();
      formData.append('photo', file);
      const res = await studentService.uploadPhoto(id, formData);
      setStudent(res.data || null);
      toast({
        variant: 'success',
        title: 'Photo updated',
        description: 'The student profile photo was uploaded successfully.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Photo upload failed',
        description: err.response?.data?.error || 'The profile photo could not be uploaded.',
      });
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleResetPortalAccess = async () => {
    try {
      setResettingPortal(true);
      const res = await studentService.resetPortalAccess(id);
      setStudent(res.data || null);
      toast({
        variant: 'success',
        title: 'Portal access ready',
        description: `Login: ${res.data?.portalAccess?.loginIdentifier} | Temporary password: ${res.data?.portalAccess?.temporaryPassword}`,
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Portal reset failed',
        description: err.response?.data?.error || 'Student portal access could not be reset.',
      });
    } finally {
      setResettingPortal(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <p className="mb-1 text-sm text-slate-500">
          {isAdmin ? (
            <>
              <Link to="/dashboard/students" className="text-blue-600 hover:text-blue-700">Students</Link> / {student.firstName} {student.lastName}
            </>
          ) : (
            <>My Record / {student.firstName} {student.lastName}</>
          )}
        </p>
        <h1 className="text-3xl font-heading font-extrabold text-slate-900">{isAdmin ? 'Student Profile' : 'My Student Record'}</h1>
      </div>

      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="h-28 bg-gradient-to-r from-blue-500 to-indigo-600" />
        <div className="flex flex-col gap-4 px-6 pb-6 pt-0 md:flex-row md:items-end md:justify-between">
          <div className="-mt-12 flex items-end gap-4">
            <div className="relative">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 text-2xl font-bold text-slate-700 shadow-sm">
                {student.photo ? (
                  <img src={student.photo} alt={`${student.firstName} ${student.lastName}`} className="h-full w-full object-cover" />
                ) : (
                  <span>{student.firstName?.[0]}{student.lastName?.[0]}</span>
                )}
              </div>
              {isAdmin ? (
                <label className="absolute -bottom-2 right-0 flex cursor-pointer items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-slate-800">
                  <UploadCloud size={12} />
                  {uploadingPhoto ? 'Uploading...' : 'Upload'}
                  <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={uploadingPhoto} />
                </label>
              ) : null}
            </div>
            <div className="pb-2">
              <h2 className="text-3xl font-bold text-slate-900">{student.firstName} {student.lastName}</h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                <span>{student.studentId || 'Pending student ID'}</span>
                <span>|</span>
                <span>{student.class?.name || 'Unassigned class'}</span>
                <Badge variant={student.status === 'active' ? 'success' : student.status === 'graduated' ? 'secondary' : 'danger'}>
                  {student.status}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {isAdmin ? (
              <>
                <Button variant="outline" onClick={openEditModal}>
                  <Edit2 size={16} className="mr-2" />
                  Edit Profile
                </Button>
                <Button
                  className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 hover:text-red-700"
                  onClick={handleDeleteStudent}
                  loading={deletingStudent}
                >
                  <Trash2 size={16} className="mr-2" />
                  Delete Student
                </Button>
              </>
            ) : null}
            <Button variant="outline" onClick={() => window.history.back()}>Back</Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="stat-card"><div className="rounded-xl bg-blue-100 p-3 text-blue-600"><CalendarDays size={20} /></div><div><p className="text-xs font-medium text-slate-500">Attendance Rate</p><p className="text-2xl font-bold text-slate-900">{attendance?.attendanceRate || 0}%</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-emerald-100 p-3 text-emerald-600"><CreditCard size={20} /></div><div><p className="text-xs font-medium text-slate-500">Payments Recorded</p><p className="text-2xl font-bold text-slate-900">{formatCurrency(totalPaid)}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-violet-100 p-3 text-violet-600"><GraduationCap size={20} /></div><div><p className="text-xs font-medium text-slate-500">Approved Results</p><p className="text-2xl font-bold text-slate-900">{approvedResults.length}</p></div></div>
        <div className="stat-card"><div className="rounded-xl bg-amber-100 p-3 text-amber-600"><Wallet size={20} /></div><div><p className="text-xs font-medium text-slate-500">Absent Days</p><p className="text-2xl font-bold text-slate-900">{attendance?.absentDays || 0}</p></div></div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h2 className="mb-4 text-xl font-heading font-extrabold text-slate-900">Personal Info</h2>
            <div className="space-y-4 text-sm text-slate-600">
              <div className="flex items-start gap-3"><IdCard size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Student ID</p><p className="font-medium text-slate-900">{student.studentId || 'Pending student ID'}</p></div></div>
              <div className="flex items-start gap-3"><User2 size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Gender</p><p className="font-medium text-slate-900">{student.gender}</p></div></div>
              <div className="flex items-start gap-3"><CalendarDays size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Date of Birth</p><p className="font-medium text-slate-900">{formatDate(student.dateOfBirth)}</p></div></div>
              <div className="flex items-start gap-3"><GraduationCap size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Current Class</p><p className="font-medium text-slate-900">{student.class?.name || 'Unassigned class'}</p></div></div>
              <div className="flex items-start gap-3"><Users size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Class Teacher</p><p className="font-medium text-slate-900">{student.class?.classTeacher ? `${student.class.classTeacher.firstName || ''} ${student.class.classTeacher.lastName || ''}`.trim() : 'Not assigned'}</p></div></div>
              <div className="flex items-start gap-3"><CalendarDays size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Admission Date</p><p className="font-medium text-slate-900">{formatDate(student.admissionDate)}</p></div></div>
              <div className="flex items-start gap-3"><Wallet size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Status</p><p className="font-medium text-slate-900">{formatStatusLabel(student.status)}</p></div></div>
              <div className="flex items-start gap-3"><Phone size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Guardian Phone</p><p className="font-medium text-slate-900">{student.parentPhone || 'Not recorded'}</p></div></div>
              <div className="flex items-start gap-3"><Mail size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Guardian Email</p><p className="font-medium text-slate-900">{student.parentEmail || 'Not recorded'}</p></div></div>
            </div>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 text-xl font-heading font-extrabold text-slate-900">Guardian</h2>
            <p className="text-base font-semibold text-slate-900">{student.parentName || 'Not recorded'}</p>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div className="flex items-start gap-3"><Phone size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Phone Number</p><p className="font-medium text-slate-900">{student.parentPhone || 'Not recorded'}</p></div></div>
              <div className="flex items-start gap-3"><Mail size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Email Address</p><p className="font-medium text-slate-900">{student.parentEmail || 'Not recorded'}</p></div></div>
              <div className="flex items-start gap-3"><Home size={16} className="mt-0.5 text-slate-400" /><div><p className="text-xs uppercase tracking-wide text-slate-400">Home Address</p><p className="font-medium text-slate-900">{student.parentAddress || 'No guardian address recorded.'}</p></div></div>
            </div>
          </section>

          <section className="card p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-heading font-extrabold text-slate-900">Portal Access</h2>
                <p className="mt-1 text-sm text-slate-500">Student and parent currently share this login.</p>
              </div>
              {isAdmin ? (
                <Button variant="outline" onClick={handleResetPortalAccess} loading={resettingPortal}>
                  <RefreshCcw size={16} className="mr-2" />
                  {student?.portalAccess?.hasAccount ? 'Reset Access' : 'Create Access'}
                </Button>
              ) : null}
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-600">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Login Identifier</p>
                <p className="font-medium text-slate-900">{student?.portalAccess?.loginIdentifier || student.studentId || 'Not available'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Status</p>
                <p className="font-medium text-slate-900">{student?.portalAccess?.hasAccount ? 'Portal account active' : 'No portal account yet'}</p>
              </div>
              {student?.portalAccess?.temporaryPassword ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-xs uppercase tracking-wide text-amber-700">Temporary Password</p>
                  <p className="mt-1 font-semibold text-amber-900">{student.portalAccess.temporaryPassword}</p>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-xl font-heading font-extrabold text-slate-900">Academic Results</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Session / Term</th>
                    <th className="px-6 py-4">Class</th>
                    <th className="px-6 py-4">Subjects</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.length > 0 ? results.map((result) => (
                    <tr key={result._id}>
                      <td className="px-6 py-4">{result.session?.name || 'Session'} / {result.term}</td>
                      <td className="px-6 py-4">{result.class?.name || 'Class'}</td>
                      <td className="px-6 py-4">{result.scores?.length || 0}</td>
                      <td className="px-6 py-4"><Badge variant={result.isApproved ? 'success' : 'warning'}>{result.isApproved ? 'approved' : 'pending'}</Badge></td>
                      <td className="px-6 py-4">
                        <button
                          onClick={async () => {
                            try {
                              const blob = await resultService.downloadReportCard(result._id);
                              const url = window.URL.createObjectURL(blob);
                              const link = document.createElement('a');
                              link.href = url;
                              link.download = `report-card-${student.studentId || result._id}.pdf`;
                              link.click();
                              window.URL.revokeObjectURL(url);
                            } catch (err) {
                              toast({
                                variant: 'destructive',
                                title: 'Download failed',
                                description: err.response?.data?.error || 'The report card could not be downloaded.',
                              });
                            }
                          }}
                          className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700"
                        >
                          <Download size={15} /> Report Card
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="5" className="px-6 py-10 text-center text-slate-500">No result records yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 p-5">
              <h2 className="text-xl font-heading font-extrabold text-slate-900">Payments</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Session / Term</th>
                    <th className="px-6 py-4">Method</th>
                    <th className="px-6 py-4">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length > 0 ? payments.map((payment) => (
                    <tr key={payment._id}>
                      <td className="px-6 py-4">{formatDate(payment.paymentDate)}</td>
                      <td className="px-6 py-4">{payment.session?.name || 'Session'} / {payment.term}</td>
                      <td className="px-6 py-4">{payment.paymentMethod}</td>
                      <td className="px-6 py-4 font-semibold text-slate-900">{formatCurrency(payment.amount)}</td>
                    </tr>
                  )) : (
                    <tr><td colSpan="4" className="px-6 py-10 text-center text-slate-500">No payments recorded yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-slate-100 p-5 flex items-center justify-between">
              <h2 className="text-xl font-heading font-extrabold text-slate-900">Student Ledger / Statement</h2>
              <span className="text-sm font-semibold text-slate-600">
                Balance: <span className={(ledger?.summary?.currentBalance || 0) > 0 ? 'text-amber-700 font-bold' : 'text-emerald-700 font-bold'}>
                  {formatCurrency(ledger?.summary?.currentBalance)}
                </span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Description</th>
                    <th className="px-6 py-4 text-right">Debit (+)</th>
                    <th className="px-6 py-4 text-right">Credit (-)</th>
                    <th className="px-6 py-4 text-right">Running Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledger?.ledger && ledger.ledger.length > 0 ? ledger.ledger.map((row, index) => (
                    <tr key={index} className="hover:bg-slate-50/60">
                      <td className="px-6 py-4 text-xs text-slate-500">{formatDate(row.date)}</td>
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {row.description}
                        {row.status === 'reversed' && (
                          <Badge variant="danger" className="ml-2 text-[10px] py-0.5 px-1.5">REVERSED</Badge>
                        )}
                        {row.status === 'reversal' && (
                          <Badge variant="danger" className="ml-2 text-[10px] py-0.5 px-1.5">REVERSAL CHARGE</Badge>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right text-red-600">
                        {row.type === 'debit' ? formatCurrency(row.amount) : '-'}
                      </td>
                      <td className="px-6 py-4 text-right text-emerald-600">
                        {row.type === 'credit' && row.status !== 'reversed' ? formatCurrency(row.amount) : '-'}
                      </td>
                      <td className="px-6 py-4 text-right font-semibold text-slate-900">
                        {formatCurrency(row.runningBalance)}
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan="5" className="px-6 py-10 text-center text-slate-500">No ledger transactions found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>

      {isAdmin && isEditOpen ? (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-heading font-extrabold text-slate-900">Edit Student Profile</h2>
                <p className="mt-1 text-sm text-slate-500">Update the student record, academic placement, and guardian details.</p>
              </div>
              <button type="button" onClick={() => setIsEditOpen(false)} className="rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
              {formErrors.submit ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
                  {formErrors.submit}
                </div>
              ) : null}

              <section className="card p-6">
                <h3 className="mb-4 text-base font-heading font-bold text-slate-800">Student Information</h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
                  <Input label="First Name" required error={formErrors.firstName} value={formData.firstName} onChange={(event) => handleChange('firstName', event.target.value)} />
                  <Input label="Last Name" required error={formErrors.lastName} value={formData.lastName} onChange={(event) => handleChange('lastName', event.target.value)} />
                  <Input label="Middle Name" value={formData.middleName} onChange={(event) => handleChange('middleName', event.target.value)} />
                  <Select label="Gender" required error={formErrors.gender} value={formData.gender} onChange={(event) => handleChange('gender', event.target.value)}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </Select>
                  <Input label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={(event) => handleChange('dateOfBirth', event.target.value)} />
                  <Input label="Student ID" value={student.studentId || ''} disabled helpText="Student ID is generated automatically and cannot be changed here." />
                  <Select label="Status" value={formData.status} onChange={(event) => handleChange('status', event.target.value)}>
                    <option value="active">Active</option>
                    <option value="graduated">Graduated</option>
                    <option value="withdrawn">Withdrawn</option>
                  </Select>
                </div>
              </section>

              <section className="card p-6">
                <h3 className="mb-4 text-base font-heading font-bold text-slate-800">Academic Placement</h3>
                <Select label="Class" required error={formErrors.class} value={formData.class} onChange={(event) => handleChange('class', event.target.value)}>
                  <option value="">Select Class</option>
                  {classOptions.map((item) => (
                    <option key={item._id} value={item._id}>{item.name}</option>
                  ))}
                </Select>
              </section>

              <section className="card p-6">
                <h3 className="mb-4 text-base font-heading font-bold text-slate-800">Parent / Guardian</h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
                  <Input label="Guardian Name" value={formData.parentName} onChange={(event) => handleChange('parentName', event.target.value)} />
                  <Input label="Phone Number" error={formErrors.parentPhone} value={formData.parentPhone} onChange={(event) => handleChange('parentPhone', event.target.value)} />
                  <Input label="Email Address" type="email" error={formErrors.parentEmail} value={formData.parentEmail} onChange={(event) => handleChange('parentEmail', event.target.value)} />
                  <Input label="Home Address" value={formData.parentAddress} onChange={(event) => handleChange('parentAddress', event.target.value)} />
                </div>
              </section>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-white px-6 py-4">
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button variant="primary" type="submit" loading={savingProfile}>Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
