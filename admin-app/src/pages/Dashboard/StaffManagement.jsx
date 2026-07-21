import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Briefcase, Calendar, Copy, Download, FileText, Plus, Search, UserCheck, Users, X } from 'lucide-react';

import Button from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import TeacherFormModal from '../../components/teachers/TeacherFormModal';
import { toast } from '../../hooks/use-toast';
import { settingsService, teacherService } from '../../services';
import { extractApiErrorMessage, isValidEmail, isValidPhone, mapApiValidationErrors } from '../../utils/validation';

const STAFF_DEPARTMENTS = ['Teaching', 'Administration', 'Bursary', 'Transport', 'Health', 'Security', 'Operations'];
const STAFF_CATEGORIES = ['teacher', 'administrator', 'accountant', 'support'];
const CATEGORY_PERMISSIONS = {
  teacher: ['attendance.mark', 'results.enter', 'announcements.read'],
  administrator: ['staff.manage', 'academics.manage', 'announcements.manage', 'reports.view'],
  accountant: ['fees.manage', 'payments.record', 'reports.finance'],
  support: ['announcements.read'],
};

const STAFF_ID_PREFIX = {
  teacher: 'TCH',
  admin: 'ADM',
  administrator: 'ADM',
  accountant: 'ACC',
  support: 'SUP',
};

function getInitials(staff) {
  return `${staff?.firstName?.[0] || ''}${staff?.lastName?.[0] || ''}`.trim() || 'T';
}

function getDepartmentLabel(staff) {
  return staff.department || 'Unassigned';
}

function getDepartmentClasses(staff) {
  return staff.department
    ? 'bg-blue-100 text-blue-700'
    : 'bg-slate-100 text-slate-600';
}

function getStaffStatus(staff) {
  return staff?.status || 'active';
}

function getStaffId(staff) {
  const category = staff.staffCategory || staff.role || 'support';
  const prefix = STAFF_ID_PREFIX[category] || STAFF_ID_PREFIX[staff.role] || 'STF';
  return `${prefix}-${staff._id?.slice(-6).toUpperCase() || '000000'}`;
}

function getAssignmentSummary(staff) {
  if (staff.role !== 'teacher' && staff.staffCategory !== 'teacher') {
    return { subjects: 'Not available', classes: 'Not available' };
  }

  return {
    subjects: staff.subjects?.length > 0 ? staff.subjects.map((subject) => subject.name).join(', ') : 'No subjects assigned',
    classes: staff.assignedClasses?.length > 0 ? staff.assignedClasses.map((item) => item.name).join(', ') : 'No teaching classes attached',
  };
}

export default function StaffManagement() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [staffData, setStaffData] = useState([]);
  const [academicOptions, setAcademicOptions] = useState({ classes: [], subjects: [], departments: [] });
  const [newDepartment, setNewDepartment] = useState({ name: '', category: 'support', description: '' });
  const [loading, setLoading] = useState(true);
  const [filterDept, setFilterDept] = useState('All Departments');
  const [filterSubject, setFilterSubject] = useState('All Subjects');
  const [filterStatus, setFilterStatus] = useState('All Statuses');
  const [sortBy, setSortBy] = useState('name-asc');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [docUploading, setDocUploading] = useState(false);
  const [errors, setErrors] = useState({});
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [newCredentials, setNewCredentials] = useState(null);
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
    const fetchStaff = async () => {
      try {
        const [staffRes, settingsRes] = await Promise.all([
          teacherService.getAll(),
          settingsService.getSettings(),
        ]);
        setStaffData(staffRes.data || []);
        setAcademicOptions({
          classes: settingsRes.data?.classes || [],
          subjects: settingsRes.data?.subjects || [],
          departments: settingsRes.data?.departments || [],
        });
      } catch (err) {
        console.error('Failed to load staff:', err);
        toast({
          variant: 'destructive',
          title: 'Unable to load teachers',
          description: err.response?.data?.error || 'Teacher records could not be loaded right now.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchStaff();
  }, []);

  const departmentOptions = useMemo(() => {
    return Array.from(new Set([
      ...STAFF_DEPARTMENTS,
      ...(academicOptions.departments || []).map((item) => item.name),
      ...staffData.map((staff) => staff.department).filter(Boolean),
    ])).sort();
  }, [academicOptions.departments, staffData]);

  const subjectOptions = useMemo(() => {
    return Array.from(new Set(staffData.flatMap((staff) => (staff.subjects || []).map((subject) => subject.name)).filter(Boolean))).sort();
  }, [staffData]);

  const filteredStaff = useMemo(() => {
    const filtered = staffData.filter((staff) => {
      const subjectNames = (staff.subjects || []).map((subject) => subject.name);
      const haystack = `${staff.firstName} ${staff.lastName} ${staff.email} ${staff.department || ''} ${staff.staffCategory || ''} ${subjectNames.join(' ')}`.toLowerCase();
      const matchSearch = haystack.includes(search.toLowerCase());
      const normalizedStatus = getStaffStatus(staff).replace('_', ' ').toLowerCase();
      const matchStatus = filterStatus === 'All Statuses' || normalizedStatus === filterStatus.toLowerCase();
      const matchDept = filterDept === 'All Departments' || staff.department === filterDept;
      const matchSubject = filterSubject === 'All Subjects' || subjectNames.includes(filterSubject);
      return matchSearch && matchStatus && matchDept && matchSubject;
    });

    filtered.sort((a, b) => {
      const aName = `${a.lastName} ${a.firstName}`;
      const bName = `${b.lastName} ${b.firstName}`;
      return sortBy === 'name-desc' ? bName.localeCompare(aName) : aName.localeCompare(bName);
    });

    return filtered;
  }, [staffData, search, filterStatus, filterDept, filterSubject, sortBy]);

  const activeStaff = staffData.filter((staff) => getStaffStatus(staff) === 'active').length;
  const onLeave = staffData.filter((staff) => getStaffStatus(staff) === 'on_leave').length;
  const unassigned = staffData.filter((staff) => staff.role === 'teacher' && (!staff.subjects || staff.subjects.length === 0)).length;

  const openAddModal = () => {
    setSelectedStaff(null);
    setErrors({});
    setFormData({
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
      permissions: CATEGORY_PERMISSIONS.teacher,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (staff) => {
    setSelectedStaff(staff);
    setErrors({});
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
      employmentHistory: (staff.employmentHistory || []).map((item) => ({
        employer: item.employer || '',
        jobRole: item.jobRole || '',
        startDate: item.startDate ? String(item.startDate).slice(0, 10) : '',
        endDate: item.endDate ? String(item.endDate).slice(0, 10) : '',
      })),
      documents: staff.documents || [],
      permissions: staff.permissions || [],
    });
    setIsModalOpen(true);
  };

  const handleCreateDepartment = async (event) => {
    event.preventDefault();
    if (!newDepartment.name.trim()) return;
    try {
      const res = await settingsService.createDepartment({
        name: newDepartment.name.trim(),
        category: newDepartment.category,
        description: newDepartment.description.trim(),
      });
      setAcademicOptions((current) => ({ ...current, departments: [...(current.departments || []), res.data] }));
      setNewDepartment({ name: '', category: 'support', description: '' });
      toast({ variant: 'success', title: 'Department created', description: `${res.data.name} is now available for staff assignment.` });
    } catch (err) {
      toast({ variant: 'destructive', title: 'Department failed', description: err.response?.data?.error || 'Department could not be created.' });
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const nextErrors = {};
    if (!formData.firstName?.trim()) nextErrors.firstName = 'First name is required';
    if (!formData.lastName?.trim()) nextErrors.lastName = 'Last name is required';
    if (!formData.email?.trim() || !isValidEmail(formData.email)) nextErrors.email = 'Valid email is required';
    if (formData.phone && !isValidPhone(formData.phone)) nextErrors.phone = 'Invalid phone format (+...)';
    if (formData.emergencyContact?.phone && !isValidPhone(formData.emergencyContact.phone)) nextErrors.emergencyPhone = 'Invalid phone format';
    if ((formData.classTeacherClasses || []).length > 1) {
      nextErrors.classTeacherClasses = 'A staff member can be the class teacher for only one class at a time.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        employmentHistory: formData.employmentHistory
          .filter((item) => item.employer || item.jobRole || item.startDate || item.endDate)
          .map((item) => ({
            employer: item.employer?.trim() || '',
            jobRole: item.jobRole?.trim() || '',
            startDate: item.startDate || undefined,
            endDate: item.endDate || undefined,
          })),
      };

      if (selectedStaff) {
        const res = await teacherService.update(selectedStaff._id, payload);
        let updatedStaff = res.data;
        if (formData.photoFile) {
          try {
            const form = new FormData();
            form.append('photo', formData.photoFile);
            const photoRes = await teacherService.uploadPhoto(selectedStaff._id, form);
            updatedStaff = photoRes.data || photoRes || updatedStaff;
          } catch (photoErr) {
            console.error('Failed to upload profile photo', photoErr);
          }
        }
        setStaffData(staffData.map((staff) => (staff._id === selectedStaff._id ? updatedStaff : staff)));
        toast({
          variant: 'success',
          title: 'Teacher updated',
          description: `${updatedStaff?.firstName || formData.firstName} ${updatedStaff?.lastName || formData.lastName}'s profile was updated.`,
        });
      } else {
        const res = await teacherService.create(payload);
        let createdStaff = res.data;
        if (formData.photoFile && createdStaff?._id) {
          try {
            const form = new FormData();
            form.append('photo', formData.photoFile);
            const photoRes = await teacherService.uploadPhoto(createdStaff._id, form);
            createdStaff = photoRes.data || photoRes || createdStaff;
          } catch (photoErr) {
            console.error('Failed to upload profile photo', photoErr);
          }
        }
        setStaffData([...staffData, createdStaff]);
        if (createdStaff?.portalAccess) {
          setNewCredentials(createdStaff.portalAccess);
        }
        toast({
          variant: 'success',
          title: 'Teacher created',
          description: `${createdStaff?.firstName || formData.firstName} ${createdStaff?.lastName || formData.lastName} was added. Share their login credentials below.`,
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      const apiErrors = mapApiValidationErrors(err.response?.data);
      const message = extractApiErrorMessage(err, 'Failed to save profile.');
      setErrors({ submit: message, ...apiErrors });
      toast({
        variant: 'destructive',
        title: 'Save failed',
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (event) => {
    if (!selectedStaff) return;
    const file = event.target.files[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      const message = 'Documents must be a PDF, JPG, PNG, or WEBP file.';
      setErrors((current) => ({ ...current, submit: message }));
      toast({
        variant: 'destructive',
        title: 'Invalid document type',
        description: message,
      });
      event.target.value = null;
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      const message = 'Documents must be 10MB or smaller.';
      setErrors((current) => ({ ...current, submit: message }));
      toast({
        variant: 'destructive',
        title: 'Document too large',
        description: message,
      });
      event.target.value = null;
      return;
    }

    const form = new FormData();
    form.append('document', file);
    form.append('title', file.name);
    form.append('docType', 'certificate');

    setDocUploading(true);
    try {
      const res = await teacherService.uploadDocument(selectedStaff._id, form);
      setFormData((prev) => ({ ...prev, documents: res.data.documents || [] }));
      setStaffData(staffData.map((staff) => (staff._id === selectedStaff._id ? res.data : staff)));
      toast({
        variant: 'success',
        title: 'Document uploaded',
        description: `${file.name} was added to the teacher profile.`,
      });
    } catch (err) {
      const message = extractApiErrorMessage(err, 'Failed to upload document.');
      setErrors((current) => ({ ...current, submit: message }));
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: message,
      });
    } finally {
      setDocUploading(false);
      event.target.value = null;
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading directory...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title text-3xl font-bold tracking-tight text-slate-900">Staff Management</h1>
          <p className="page-subtitle mt-1 text-slate-500">Oversee staff profiles, assignments, and departmental records.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" icon={Download} className="bg-white font-medium text-slate-700 shadow-sm">Bulk Import (CSV)</Button>
          <Button variant="primary" icon={Plus} onClick={openAddModal} className="bg-blue-600 shadow-sm hover:bg-blue-700">Add Staff Member</Button>
        </div>
      </div>

      {newCredentials && (
        <div className="relative rounded-xl border border-green-200 bg-green-50 p-4 shadow-sm">
          <button
            onClick={() => setNewCredentials(null)}
            className="absolute right-3 top-3 text-green-400 hover:text-green-700"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
          <p className="mb-2 text-sm font-bold text-green-800">✅ Teacher created — share these login credentials:</p>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-green-200 bg-white px-3 py-2">
              <span className="text-slate-500">Email:</span>
              <span className="ml-2 font-mono font-semibold text-slate-800">{newCredentials.loginIdentifier}</span>
              <button
                onClick={() => navigator.clipboard.writeText(newCredentials.loginIdentifier)}
                className="ml-2 text-slate-400 hover:text-slate-700"
                title="Copy email"
              >
                <Copy size={14} />
              </button>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-green-200 bg-white px-3 py-2">
              <span className="text-slate-500">Temp password:</span>
              <span className="ml-2 font-mono font-semibold text-slate-800">{newCredentials.temporaryPassword}</span>
              <button
                onClick={() => navigator.clipboard.writeText(newCredentials.temporaryPassword)}
                className="ml-2 text-slate-400 hover:text-slate-700"
                title="Copy password"
              >
                <Copy size={14} />
              </button>
            </div>
          </div>
          <p className="mt-2 text-xs text-green-700">The teacher will be prompted to change this password on first login.</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><Users size={24} strokeWidth={2.5} /></div>
          <div><p className="mb-0.5 text-sm font-semibold text-slate-500">Total Staff</p><p className="text-2xl font-bold text-slate-900">{staffData.length}</p></div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-50 text-green-600"><UserCheck size={24} strokeWidth={2.5} /></div>
          <div><p className="mb-0.5 text-sm font-semibold text-slate-500">Active Staff</p><p className="text-2xl font-bold text-slate-900">{activeStaff}</p></div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Calendar size={24} strokeWidth={2.5} /></div>
          <div><p className="mb-0.5 text-sm font-semibold text-slate-500">On Leave</p><p className="text-2xl font-bold text-slate-900">{onLeave}</p></div>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600"><AlertCircle size={24} strokeWidth={2.5} /></div>
          <div><p className="mb-0.5 text-sm font-semibold text-slate-500">Unassigned Subjects</p><p className="text-2xl font-bold text-slate-900">{unassigned}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-3">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-4"><h3 className="font-bold text-slate-800">Quick Actions</h3></div>
            <div className="space-y-1 p-2">
              <button className="flex w-full items-center gap-3 rounded-lg bg-blue-50/50 px-3 py-2.5 text-sm font-semibold text-blue-700 transition-colors"><Users size={16} /> All Staff</button>
              <button onClick={() => navigate('/dashboard/academics')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"><Briefcase size={16} /> Manage Subjects</button>
              <button onClick={() => navigate('/dashboard/finances')} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"><FileText size={16} /> Payroll</button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="mb-4 font-bold text-slate-800">Filters</h3>
            <div className="space-y-4 text-sm">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Department</label>
                <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Departments</option>
                  {departmentOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Subject</label>
                <select value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Subjects</option>
                  {subjectOptions.map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Status</label>
                <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option>All Statuses</option>
                  <option>Active</option>
                  <option>On Leave</option>
                  <option>Terminated</option>
                </select>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="mb-4 font-bold text-slate-800">Departments</h3>
            <form onSubmit={handleCreateDepartment} className="space-y-3">
              <input value={newDepartment.name} onChange={(e) => setNewDepartment({ ...newDepartment, name: e.target.value })} placeholder="Department name" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <select value={newDepartment.category} onChange={(e) => setNewDepartment({ ...newDepartment, category: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm">
                {STAFF_CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
              <input value={newDepartment.description} onChange={(e) => setNewDepartment({ ...newDepartment, description: e.target.value })} placeholder="Description" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
              <Button type="submit" variant="outline" className="w-full">Add Department</Button>
            </form>
            <div className="mt-4 space-y-2">
              {(academicOptions.departments || []).slice(0, 6).map((dept) => (
                <div key={dept._id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <p className="font-semibold text-slate-800">{dept.name}</p>
                  <p className="text-xs capitalize text-slate-500">{dept.category}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-9">
          <div className="flex flex-col items-center justify-between gap-4 border-b border-slate-100 p-4 sm:flex-row">
            <div className="relative w-full sm:w-80">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by name, email, or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-200 py-2 pl-10 pr-4 text-sm font-medium text-slate-700 transition-all focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex w-full items-center gap-2 text-sm text-slate-500 sm:w-auto">
              <span className="shrink-0 font-medium">Sort by:</span>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 focus:outline-none sm:w-auto">
                <option value="name-asc">Name (A-Z)</option>
                <option value="name-desc">Name (Z-A)</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Teacher</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Staff ID</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Department</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Assigned Classes/Subjects</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-6 py-4" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/80">
                {filteredStaff.length > 0 ? filteredStaff.map((staff) => (
                  <tr key={staff._id} className="group transition-colors hover:bg-slate-50/50">
                    <td className="whitespace-nowrap px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-sm font-bold text-slate-600 shadow-sm">
                          {staff.avatar ? (
                            <img src={staff.avatar} alt={`${staff.firstName} ${staff.lastName}`} className="h-full w-full object-cover" />
                          ) : (
                            getInitials(staff)
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900">{staff.firstName} {staff.lastName}</p>
                          <p className="text-xs text-slate-500">{staff.email}</p>
                          <div className="mt-1 flex gap-3 text-xs font-semibold">
                            <button type="button" onClick={() => navigate(`/dashboard/staff/${staff._id}`)} className="text-blue-600 hover:text-blue-800">View Profile</button>
                            <button type="button" onClick={() => openEditModal(staff)} className="text-slate-500 hover:text-slate-800">Edit Profile</button>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 font-medium text-slate-600">{getStaffId(staff)}</td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getDepartmentClasses(staff)}`}>
                        {getDepartmentLabel(staff)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <p className="text-sm font-semibold text-slate-800">{getAssignmentSummary(staff).subjects}</p>
                      <p className="text-xs text-slate-500">{getAssignmentSummary(staff).classes}</p>
                      {staff.classTeacherClasses?.length > 0 ? (
                        <p className="mt-1 text-xs font-semibold text-blue-600">Class teacher: {staff.classTeacherClasses.map((item) => item.name).join(', ')}</p>
                      ) : null}
                    </td>
                    <td className="whitespace-nowrap px-6 py-4">
                      <Badge variant={getStaffStatus(staff) === 'active' ? 'success' : getStaffStatus(staff) === 'on_leave' ? 'warning' : 'danger'} className="px-3 py-1 font-bold capitalize">
                        {getStaffStatus(staff).replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-6 py-4 text-right">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{staff.staffCategory || staff.role}</span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-12 text-center">
                      <Users size={40} className="mx-auto mb-3 text-slate-200" />
                      <p className="text-lg font-bold text-slate-700">No records found</p>
                      <p className="text-sm text-slate-500">Adjust your filters or add a new teacher.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 bg-slate-50/50 p-4 text-sm text-slate-600 sm:flex-row">
            <p>Showing <span className="font-semibold text-slate-900">{filteredStaff.length}</span> of <span className="font-semibold text-slate-900">{staffData.length}</span> staff records</p>
          </div>
        </div>
      </div>

      <TeacherFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        selectedStaff={selectedStaff}
        formData={formData}
        setFormData={setFormData}
        errors={errors}
        setErrors={setErrors}
        submitting={submitting}
        docUploading={docUploading}
        onSubmit={handleSaveProfile}
        onUploadDocument={handleFileUpload}
        subjectOptions={academicOptions.subjects}
        classOptions={academicOptions.classes}
        departmentOptions={departmentOptions}
        categoryOptions={STAFF_CATEGORIES}
        permissionPresets={CATEGORY_PERMISSIONS}
      />
    </div>
  );
}
