import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  Check,
  Download,
  Edit2,
  FileText,
  GraduationCap,
  Mail,
  MessageSquare,
  MoreHorizontal,
  Phone,
  RefreshCw,
  TrendingUp,
  UploadCloud,
  User,
  Users,
} from 'lucide-react';
import TeacherFormModal from '../../components/teachers/TeacherFormModal';
import { settingsService, teacherService } from '../../services';
import { extractApiErrorMessage, isValidEmail, isValidPhone, mapApiValidationErrors } from '../../utils/validation';

const STAFF_DEPARTMENTS = ['Teaching', 'Administration', 'Bursary', 'Transport', 'Health', 'Security', 'Operations'];
const STAFF_CATEGORIES = ['teacher', 'administrator', 'accountant', 'support'];
const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const CATEGORY_PERMISSIONS = {
  teacher: ['attendance.mark', 'results.enter', 'announcements.read'],
  administrator: ['staff.manage', 'academics.manage', 'announcements.manage', 'reports.view'],
  accountant: ['fees.manage', 'payments.record', 'reports.finance'],
  support: ['announcements.read'],
};

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function getStatusPill(status) {
  if (status === 'active') return 'bg-emerald-100 text-emerald-700';
  if (status === 'on_leave') return 'bg-amber-100 text-amber-700';
  return 'bg-red-100 text-red-700';
}

function getSubjectAccent(index) {
  const accents = [
    { iconBg: 'bg-blue-50 text-blue-600', classBg: 'bg-blue-100 text-blue-700', scheduleBorder: 'border-blue-500', scheduleBg: 'bg-blue-50' },
    { iconBg: 'bg-fuchsia-50 text-fuchsia-600', classBg: 'bg-fuchsia-100 text-fuchsia-700', scheduleBorder: 'border-fuchsia-500', scheduleBg: 'bg-fuchsia-50' },
    { iconBg: 'bg-orange-50 text-orange-600', classBg: 'bg-orange-100 text-orange-700', scheduleBorder: 'border-orange-500', scheduleBg: 'bg-orange-50' },
    { iconBg: 'bg-emerald-50 text-emerald-600', classBg: 'bg-emerald-100 text-emerald-700', scheduleBorder: 'border-emerald-500', scheduleBg: 'bg-emerald-50' },
  ];
  return accents[index % accents.length];
}

function getSubjectGlyph(index) {
  const glyphs = ['Sc', 'Ch', 'Ma', 'Ph', 'Bi'];
  return glyphs[index % glyphs.length];
}

function buildAssignments(staff) {
  const subjects = Array.isArray(staff?.subjects) ? staff.subjects : [];
  const assignedClasses = Array.isArray(staff?.assignedClasses) ? staff.assignedClasses : [];
  const rowCount = Math.max(subjects.length, assignedClasses.length);

  return Array.from({ length: rowCount }, (_, index) => {
    const subject = subjects[index] || null;
    const assignedClass = assignedClasses[index] || null;
    return {
      id: `${subject?._id || subject?.name || 'subject'}-${assignedClass?._id || assignedClass?.name || 'class'}-${index}`,
      subjectName: subject?.name || '',
      className: assignedClass?.name || assignedClass?.level || '',
      accent: getSubjectAccent(index),
      glyph: getSubjectGlyph(index),
    };
  }).filter((item) => item.subjectName || item.className);
}

function buildQualifications(staff) {
  const history = Array.isArray(staff?.employmentHistory) ? staff.employmentHistory : [];
  return history
    .filter((item) => item?.jobRole || item?.employer)
    .map((item, index) => ({
      id: `${item?.employer || 'employer'}-${index}`,
      title: item.jobRole || 'Role',
      subtitle: item.employer || '',
    }));
}

function buildDocuments(staff) {
  const documents = Array.isArray(staff?.documents) ? staff.documents : [];
  return documents
    .filter((doc) => doc?.title || doc?.fileUrl)
    .map((doc, index) => ({
      id: `${doc?.fileUrl || doc?.title || 'document'}-${index}`,
      title: doc.title || 'Document',
      fileUrl: doc.fileUrl,
    }));
}

function buildRecentActivity(staff) {
  const documents = Array.isArray(staff?.documents) ? staff.documents : [];
  const employmentHistory = Array.isArray(staff?.employmentHistory) ? staff.employmentHistory : [];
  const activity = [
    ...documents
      .filter((doc) => doc?.title || doc?.uploadedAt)
      .map((doc, index) => ({
        id: `doc-${index}`,
        iconBg: 'bg-blue-100 text-blue-600',
        text: doc.title ? `Uploaded ${doc.title}` : 'Uploaded a document',
        time: formatDate(doc.uploadedAt),
      })),
    ...employmentHistory
      .filter((item) => item?.jobRole || item?.employer)
      .map((item, index) => ({
        id: `employment-${index}`,
        iconBg: 'bg-emerald-100 text-emerald-600',
        text: item.jobRole ? `Added ${item.jobRole}` : 'Updated employment history',
        time: formatDate(item.endDate || item.startDate),
      })),
  ];
  return activity.slice(0, 5);
}

function EmptyCardText({ children }) {
  return <p className="text-sm text-slate-500">{children}</p>;
}

function getSuggestionStatusClass(status) {
  if (status === 'approved') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'rejected') return 'bg-red-50 text-red-700 border-red-200';
  if (status === 'seen') return 'bg-blue-50 text-blue-700 border-blue-200';
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

export default function TeacherProfile() {
  const { id } = useParams();
  const [staff, setStaff] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [academicOptions, setAcademicOptions] = useState({ classes: [], subjects: [], departments: [] });
  const [teachingSchedule, setTeachingSchedule] = useState([]);
  const [timetableSuggestions, setTimetableSuggestions] = useState([]);
  const [scheduleRefreshing, setScheduleRefreshing] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    role: 'teacher',
    staffCategory: 'teacher',
    department: 'Teaching',
    status: 'active',
    subjects: [],
    assignedClasses: [],
    classTeacherClasses: [],
    emergencyContact: { name: '', relationship: '', phone: '' },
    employmentHistory: [],
    documents: [],
    permissions: [],
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');
        const [staffRes, settingsRes, scheduleRes, suggestionsRes] = await Promise.all([
          teacherService.getById(id),
          settingsService.getSettings(),
          settingsService.getTimetable({ teacherId: id, status: 'approved' }).catch(() => ({ data: [] })),
          settingsService.getTimetableSuggestions({ teacherId: id }).catch(() => ({ data: [] })),
        ]);
        setStaff(staffRes?.data || staffRes || null);
        setTeachingSchedule(Array.isArray(scheduleRes.data) ? scheduleRes.data : []);
        setTimetableSuggestions(Array.isArray(suggestionsRes.data) ? suggestionsRes.data : []);
        setAcademicOptions({
          classes: settingsRes.data?.classes || [],
          subjects: settingsRes.data?.subjects || [],
          departments: settingsRes.data?.departments || [],
        });
      } catch (err) {
        console.error(err);
        setError(extractApiErrorMessage(err, 'Staff profile could not be loaded.'));
        setStaff(null);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const assignments = useMemo(() => buildAssignments(staff), [staff]);
  const qualifications = useMemo(() => buildQualifications(staff), [staff]);
  const documents = useMemo(() => buildDocuments(staff), [staff]);
  const recentActivity = useMemo(() => buildRecentActivity(staff), [staff]);
  const departmentOptions = useMemo(() => {
    return Array.from(new Set([
      ...STAFF_DEPARTMENTS,
      ...(academicOptions.departments || []).map((item) => item.name),
      staff?.department,
    ].filter(Boolean))).sort();
  }, [academicOptions.departments, staff?.department]);

  const initials = `${staff?.firstName?.[0] || ''}${staff?.lastName?.[0] || ''}`.trim() || 'T';
  const staffIdString = staff?._id ? `TCH-${staff._id.slice(-4).toUpperCase()}` : '';
  const subjectLine = staff?.department ? `${staff.department} Department` : '';
  const joinedDate = formatDate(staff?.createdAt);
  const classCount = Array.isArray(staff?.assignedClasses) ? staff.assignedClasses.length : 0;
  const subjectCount = Array.isArray(staff?.subjects) ? staff.subjects.length : 0;
  const progressWidth = classCount > 0 ? Math.min(100, classCount * 25) : 0;

  const refreshTeachingSchedule = async () => {
    try {
      setScheduleRefreshing(true);
      const [scheduleRes, suggestionsRes] = await Promise.all([
        settingsService.getTimetable({ teacherId: id, status: 'approved' }),
        settingsService.getTimetableSuggestions({ teacherId: id }),
      ]);
      setTeachingSchedule(Array.isArray(scheduleRes.data) ? scheduleRes.data : []);
      setTimetableSuggestions(Array.isArray(suggestionsRes.data) ? suggestionsRes.data : []);
      toast({ variant: 'success', title: 'Schedule refreshed', description: 'The current timetable and suggestion log are up to date.' });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Refresh failed', description: err.response?.data?.error || 'Could not refresh timetable details.' });
    } finally {
      setScheduleRefreshing(false);
    }
  };

  const openEditModal = () => {
    if (!staff) return;
    setFormErrors({});
    setFormData({
      firstName: staff.firstName || '',
      lastName: staff.lastName || '',
      email: staff.email || '',
      phone: staff.phone || '',
      role: staff.role || 'teacher',
      staffCategory: staff.staffCategory || staff.role || 'teacher',
      department: staff.department || 'Teaching',
      status: staff.status || 'active',
      subjects: (staff.subjects || []).map((item) => item._id),
      assignedClasses: (staff.assignedClasses || []).map((item) => item._id),
      classTeacherClasses: (staff.classTeacherClasses || []).map((item) => item._id),
      emergencyContact: staff.emergencyContact || { name: '', relationship: '', phone: '' },
      employmentHistory: Array.isArray(staff.employmentHistory)
        ? staff.employmentHistory.map((item) => ({
            employer: item.employer || '',
            jobRole: item.jobRole || '',
            startDate: item.startDate ? String(item.startDate).slice(0, 10) : '',
            endDate: item.endDate ? String(item.endDate).slice(0, 10) : '',
          }))
        : [],
      documents: staff.documents || [],
      permissions: staff.permissions || [],
    });
    setIsEditModalOpen(true);
  };

  const closeEditModal = () => {
    setIsEditModalOpen(false);
    setFormErrors({});
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!formData.firstName.trim()) nextErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) nextErrors.lastName = 'Last name is required';
    if (!formData.email.trim() || !isValidEmail(formData.email)) nextErrors.email = 'Enter a valid email address';
    if (formData.phone && !isValidPhone(formData.phone)) nextErrors.phone = 'Enter a valid phone number';
    if (formData.emergencyContact?.phone && !isValidPhone(formData.emergencyContact.phone)) nextErrors.emergencyPhone = 'Enter a valid emergency contact phone number';
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    setFormErrors({});
    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
        phone: formData.phone?.trim() || '',
        role: formData.role,
        staffCategory: formData.staffCategory,
        department: formData.department,
        status: formData.status,
        subjects: formData.subjects || [],
        assignedClasses: formData.assignedClasses || [],
        classTeacherClasses: formData.classTeacherClasses || [],
        permissions: formData.permissions || [],
        emergencyContact: {
          name: formData.emergencyContact?.name?.trim() || '',
          relationship: formData.emergencyContact?.relationship?.trim() || '',
          phone: formData.emergencyContact?.phone?.trim() || '',
        },
        employmentHistory: formData.employmentHistory
          .filter((item) => item.employer || item.jobRole || item.startDate || item.endDate)
          .map((item) => ({
            employer: item.employer.trim(),
            jobRole: item.jobRole.trim(),
            startDate: item.startDate || undefined,
            endDate: item.endDate || undefined,
          })),
      };

      const res = await teacherService.update(id, payload);
      let updatedStaff = res?.data || res || staff;
      if (formData.photoFile) {
        try {
          const form = new FormData();
          form.append('photo', formData.photoFile);
          const photoRes = await teacherService.uploadPhoto(id, form);
          updatedStaff = photoRes?.data || photoRes || updatedStaff;
        } catch (photoErr) {
          console.error('Failed to upload profile photo', photoErr);
        }
      }
      setStaff(updatedStaff);
      setIsEditModalOpen(false);
    } catch (err) {
      console.error(err);
      const apiErrors = mapApiValidationErrors(err.response?.data);
      setFormErrors({ submit: extractApiErrorMessage(err, 'Unable to update this profile right now.'), ...apiErrors });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFormErrors({ submit: 'Documents must be a PDF, JPG, PNG, or WEBP file.' });
      event.target.value = null;
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setFormErrors({ submit: 'Documents must be 10MB or smaller.' });
      event.target.value = null;
      return;
    }

    const form = new FormData();
    form.append('document', file);
    form.append('title', file.name);
    form.append('docType', 'certificate');

    try {
      const res = await teacherService.uploadDocument(id, form);
      setStaff(res?.data || res || staff);
      setFormData((prev) => ({ ...prev, documents: res?.data?.documents || [] }));
    } catch (err) {
      console.error(err);
      setFormErrors({ submit: err.response?.data?.error || 'Unable to upload this document right now.' });
    } finally {
      event.target.value = null;
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setFormErrors({ submit: 'Only image files can be used as profile photos.' });
      event.target.value = null;
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setFormErrors({ submit: 'Profile photos must be 5MB or smaller.' });
      event.target.value = null;
      return;
    }

    try {
      setPhotoUploading(true);
      const form = new FormData();
      form.append('photo', file);
      const res = await teacherService.uploadPhoto(id, form);
      setStaff(res?.data || res || staff);
    } catch (err) {
      console.error(err);
      setFormErrors({ submit: err.response?.data?.error || 'Unable to upload this profile photo right now.' });
    } finally {
      setPhotoUploading(false);
      event.target.value = null;
    }
  };

  if (loading) return <div className="p-12 text-center text-slate-500 font-medium">Loading profile data...</div>;
  if (!staff) return <div className="p-12 text-center text-red-500 font-bold">Error: {error || 'Staff profile could not be located.'}</div>;

  return (
    <>
      <div className="mx-auto max-w-7xl space-y-8 pb-12">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Link to="/dashboard/staff" className="hover:text-blue-600 transition-colors">
              Teachers
            </Link>
            <span>/</span>
            <span className="font-medium text-blue-600">
              {staff.firstName} {staff.lastName}
            </span>
          </div>
          <h1 className="text-[2.2rem] font-bold tracking-tight text-slate-900">Teacher Profile</h1>
        </div>

        <section className="overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.08)]">
          <div className="relative h-[126px] bg-gradient-to-r from-[#3b82f6] to-[#4f46e5]">
            <button
              type="button"
              className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-white transition-colors hover:bg-white/25"
            >
              <MoreHorizontal size={22} />
            </button>
          </div>

          <div className="relative flex flex-col gap-5 px-6 pb-7 pt-0 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-col gap-4 md:flex-row md:items-end">
              <div className="relative -mt-11">
                <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-[16px] border-4 border-white bg-slate-100 text-3xl font-bold text-slate-600 shadow-lg">
                  {staff.avatar ? (
                    <img src={staff.avatar} alt={`${staff.firstName} ${staff.lastName}`} className="h-full w-full object-cover" />
                  ) : (
                    initials
                  )}
                </div>
                <label className="absolute -bottom-2 right-0 flex cursor-pointer items-center gap-1 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white shadow-sm hover:bg-slate-800">
                  <UploadCloud size={12} />
                  {photoUploading ? 'Uploading...' : 'Photo'}
                  <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} disabled={photoUploading} />
                </label>
              </div>

              <div className="pb-1">
                <h2 className="text-[20px] font-bold text-slate-900 md:text-[22px]">
                  {staff.firstName} {staff.lastName}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                  {staffIdString ? (
                    <span className="flex items-center gap-1.5">
                      <Briefcase size={14} className="text-slate-400" />
                      ID: {staffIdString}
                    </span>
                  ) : null}
                  {staffIdString && subjectLine ? <span className="hidden h-1 w-1 rounded-full bg-slate-300 md:inline-block" /> : null}
                  {subjectLine ? <span>{subjectLine}</span> : null}
                  {(staffIdString || subjectLine) ? <span className="hidden h-1 w-1 rounded-full bg-slate-300 md:inline-block" /> : null}
                  <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusPill(staff.status)}`}>
                    {(staff.status || 'active').replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={openEditModal}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 md:self-auto"
            >
              <Edit2 size={16} />
              Edit Profile
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[384px_minmax(0,1fr)]">
          <div className="space-y-6">
            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <User size={18} />
                </div>
                <h3 className="text-[18px] font-bold text-slate-900">Personal Info</h3>
              </div>

              <div className="space-y-6">
                {staff.email ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Email Address</p>
                    <div className="flex items-center gap-3 text-[15px] text-slate-800">
                      <Mail size={16} className="text-slate-400" />
                      <span>{staff.email}</span>
                    </div>
                  </div>
                ) : null}

                {staff.phone ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Phone Number</p>
                    <div className="flex items-center gap-3 text-[15px] text-slate-800">
                      <Phone size={16} className="text-slate-400" />
                      <span>{staff.phone}</span>
                    </div>
                  </div>
                ) : null}

                {staff.emergencyContact?.name || staff.emergencyContact?.relationship || staff.emergencyContact?.phone ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Emergency Contact</p>
                    <div className="space-y-1 text-[15px] text-slate-800">
                      {staff.emergencyContact?.name ? <div>{staff.emergencyContact.name}</div> : null}
                      {staff.emergencyContact?.relationship ? <div className="text-slate-500">{staff.emergencyContact.relationship}</div> : null}
                      {staff.emergencyContact?.phone ? <div>{staff.emergencyContact.phone}</div> : null}
                    </div>
                  </div>
                ) : null}

                {joinedDate ? (
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Joined Date</p>
                    <div className="flex items-center gap-3 text-[15px] text-slate-800">
                      <Calendar size={16} className="text-slate-400" />
                      <span>{joinedDate}</span>
                    </div>
                  </div>
                ) : null}

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Department</p>
                  <div className="text-[15px] text-slate-800">{staff.department || 'Unassigned'}</div>
                  <div className="mt-1 text-sm capitalize text-slate-500">{staff.staffCategory || staff.role || 'staff'}</div>
                </div>

                {!staff.email && !staff.phone && !staff.emergencyContact?.name && !joinedDate ? (
                  <EmptyCardText>No personal details have been added yet.</EmptyCardText>
                ) : null}
              </div>
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <GraduationCap size={18} />
                </div>
                <h3 className="text-[18px] font-bold text-slate-900">Qualifications</h3>
              </div>

              {qualifications.length > 0 ? (
                <div className="space-y-5">
                  {qualifications.map((item) => (
                    <div key={item.id} className="flex gap-3">
                      <div className="mt-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                        <Check size={14} />
                      </div>
                      <div>
                        <p className="text-[15px] font-semibold text-slate-900">{item.title}</p>
                        {item.subtitle ? <p className="text-sm text-slate-500">{item.subtitle}</p> : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyCardText>No qualifications have been added yet.</EmptyCardText>
              )}

              <div className="my-6 h-px bg-slate-200" />

              <div>
                <p className="mb-4 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">Documents</p>
                {documents.length > 0 ? (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-slate-800 transition-colors hover:border-slate-300"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-red-50 text-red-500">
                            <FileText size={16} />
                          </div>
                          <span className="text-[15px] font-medium">{doc.title}</span>
                        </div>
                        <Download size={14} className="text-slate-400" />
                      </a>
                    ))}
                  </div>
                ) : (
                  <EmptyCardText>No documents have been uploaded yet.</EmptyCardText>
                )}
              </div>
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
                  <Briefcase size={18} />
                </div>
                <h3 className="text-[18px] font-bold text-slate-900">Workload</h3>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-[15px] text-slate-700">
                  <span>Assigned Classes</span>
                  <span className="font-semibold text-slate-900">{classCount}</span>
                </div>

                <div className="h-2 rounded-full bg-slate-200">
                  <div className="h-2 rounded-full bg-blue-500" style={{ width: `${progressWidth}%` }} />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3">
                  <div className="rounded-2xl bg-blue-50 px-5 py-4 text-center">
                    <div className="text-[2rem] font-bold text-blue-600">{classCount}</div>
                    <div className="text-sm text-slate-500">Classes</div>
                  </div>
                  <div className="rounded-2xl bg-fuchsia-50 px-5 py-4 text-center">
                    <div className="text-[2rem] font-bold text-fuchsia-600">{subjectCount}</div>
                    <div className="text-sm text-slate-500">Subjects</div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <section className="rounded-[18px] border border-slate-200 bg-white px-5 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Users size={22} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Assigned Subjects</p>
                    <span className="text-[2rem] font-bold leading-none text-slate-900">{subjectCount}</span>
                  </div>
                </div>
              </section>

              <section className="rounded-[18px] border border-slate-200 bg-white px-5 py-5 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
                <div className="flex items-center gap-4">
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
                    <TrendingUp size={22} />
                  </div>
                  <div>
                    <p className="text-sm text-slate-500">Employment Records</p>
                    <span className="text-[2rem] font-bold leading-none text-slate-900">{qualifications.length}</span>
                  </div>
                </div>
              </section>
            </div>

            <section className="overflow-hidden rounded-[18px] border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
                <h3 className="text-[18px] font-bold text-slate-900">Assigned Classes & Subjects</h3>
              </div>

              {assignments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left">
                    <thead className="bg-slate-50/80">
                      <tr className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
                        <th className="px-6 py-4">Subject</th>
                        <th className="px-6 py-4">Class</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((row) => (
                        <tr key={row.id} className="border-t border-slate-200">
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold ${row.accent.iconBg}`}>
                                {row.glyph}
                              </div>
                              <span className="text-[15px] font-semibold text-slate-900">{row.subjectName || row.className}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5">
                            {row.className ? (
                              <span className={`rounded-full px-3 py-1 text-xs font-medium ${row.accent.classBg}`}>
                                {row.className}
                              </span>
                            ) : (
                              <span className="text-sm text-slate-500">Subject only</span>
                            )}
                          </td>
                          <td className="px-6 py-5 text-[15px] text-slate-500">Assigned</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-8">
                  <EmptyCardText>No classes or subjects have been assigned yet.</EmptyCardText>
                </div>
              )}
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="text-[18px] font-bold text-slate-900">Teaching Schedule</h3>
                <button
                  type="button"
                  onClick={refreshTeachingSchedule}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <RefreshCw size={14} className={scheduleRefreshing ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              {teachingSchedule.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
                  {weekDays.map((day) => {
                    const dayBlocks = teachingSchedule.filter((entry) => entry.day === day);
                    return (
                      <div key={day} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                        <div className="mb-3 border-b border-slate-200 pb-2 text-center text-sm font-bold text-slate-700">{day}</div>
                        <div className="space-y-3">
                          {dayBlocks.length ? dayBlocks.map((entry) => (
                            <div key={entry.id} className="rounded-xl border border-slate-200 border-l-4 border-l-blue-500 bg-white p-3">
                              <p className="text-[11px] font-extrabold text-slate-400">{entry.time || 'Time not set'}</p>
                              <p className="mt-1 text-sm font-bold text-slate-900">{entry.subject?.name || 'Subject not set'}</p>
                              <p className="mt-1 text-xs font-medium text-slate-500">{entry.class?.name || 'Class not set'}{entry.room ? ` - ${entry.room}` : ''}</p>
                            </div>
                          )) : <p className="py-4 text-center text-[11px] text-slate-400">No published lessons</p>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyCardText>No approved timetable entries have been published for this staff member yet.</EmptyCardText>
              )}
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <div className="mb-5 flex items-center gap-2">
                <MessageSquare size={18} className="text-blue-500" />
                <h3 className="text-[18px] font-bold text-slate-900">Timetable Edit Suggestions</h3>
              </div>

              {timetableSuggestions.length > 0 ? (
                <div className="space-y-3">
                  {timetableSuggestions.map((item) => (
                    <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <p className="text-sm font-medium text-slate-700">{item.suggestion}</p>
                        <span className={`inline-flex shrink-0 rounded-full border px-2.5 py-1 text-xs font-bold capitalize ${getSuggestionStatusClass(item.status)}`}>
                          {item.status || 'pending'}
                        </span>
                      </div>
                      <p className="mt-2 text-xs font-medium text-slate-400">{formatDate(item.createdAt)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyCardText>No timetable edit suggestions have been submitted by this staff member.</EmptyCardText>
              )}
            </section>

            <section className="rounded-[18px] border border-slate-200 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.06)]">
              <h3 className="mb-6 text-[18px] font-bold text-slate-900">Recent Activity</h3>

              {recentActivity.length > 0 ? (
                <div className="space-y-6">
                  {recentActivity.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-4">
                      <div className="flex min-w-0 items-start gap-4">
                        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}>
                          <Check size={14} />
                        </div>
                        <p className="text-[15px] text-slate-700">{item.text}</p>
                      </div>
                      {item.time ? <span className="shrink-0 text-[15px] text-slate-500">{item.time}</span> : null}
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyCardText>No profile activity has been recorded yet.</EmptyCardText>
              )}
            </section>
          </div>
        </div>
      </div>

      <TeacherFormModal
        isOpen={isEditModalOpen}
        onClose={closeEditModal}
        selectedStaff={staff}
        formData={formData}
        setFormData={setFormData}
        errors={formErrors}
        setErrors={setFormErrors}
        submitting={submitting}
        docUploading={false}
        onSubmit={handleSaveProfile}
        onUploadDocument={handleFileUpload}
        subjectOptions={academicOptions.subjects}
        classOptions={academicOptions.classes}
        departmentOptions={departmentOptions}
        categoryOptions={STAFF_CATEGORIES}
        permissionPresets={CATEGORY_PERMISSIONS}
      />
    </>
  );
}
