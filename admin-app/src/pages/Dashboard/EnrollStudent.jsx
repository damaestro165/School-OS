import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Copy, User, Users as UsersIcon } from 'lucide-react';
import Input from '../../components/common/Input';
import { Select } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { toast } from '../../hooks/use-toast';
import { settingsService, studentService } from '../../services';
import { extractApiErrorMessage, isValidEmail, isValidPhone, mapApiValidationErrors } from '../../utils/validation';

const initialForm = {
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
};

export default function EnrollStudent() {
  const navigate = useNavigate();
  const location = useLocation();
  const leadPrefill = location.state || null;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [classes, setClasses] = useState([]);
  const [formData, setFormData] = useState(() => {
    if (!leadPrefill) return initialForm;
    const rawStudentName = String(leadPrefill.studentName || '').trim();
    const nameParts = rawStudentName ? rawStudentName.split(/\s+/) : [];
    return {
      ...initialForm,
      firstName: leadPrefill.firstName || nameParts[0] || '',
      lastName: leadPrefill.lastName || nameParts.slice(1).join(' ') || '',
      parentName: leadPrefill.parentName || '',
      parentPhone: leadPrefill.phone || leadPrefill.parentPhone || '',
      parentEmail: leadPrefill.email || leadPrefill.parentEmail || '',
    };
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [createdStudent, setCreatedStudent] = useState(null);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        const res = await settingsService.getSettings();
        const classOptions = res.data?.classes || [];
        setClasses(classOptions);
        const requestedClass = String(leadPrefill?.classApplied || '').trim().toLowerCase();
        const matchedClass = requestedClass
          ? classOptions.find((c) => c.name?.toLowerCase().includes(requestedClass))
          : null;
        setFormData((current) => ({
          ...current,
          class: matchedClass?._id || current.class || classOptions[0]?._id || '',
        }));
      } catch (err) {
        toast({
          variant: 'destructive',
          title: 'Unable to load enrollment form',
          description: err.response?.data?.error || 'Class options could not be loaded.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadOptions();
  }, []);

  const handleChange = (key, value) => {
    setFormData((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: null }));
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError('');

    const nextErrors = {};
    if (!formData.firstName.trim()) nextErrors.firstName = 'First name is required';
    if (!formData.lastName.trim()) nextErrors.lastName = 'Last name is required';
    if (!formData.class) nextErrors.class = 'Please select a class';
    if (!formData.gender) nextErrors.gender = 'Please select gender';
    if (formData.parentPhone && !isValidPhone(formData.parentPhone)) nextErrors.parentPhone = 'Enter a valid phone number';
    if (formData.parentEmail && !isValidEmail(formData.parentEmail)) nextErrors.parentEmail = 'Enter a valid email address';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      setSubmitting(true);
      const res = await studentService.create({
        ...formData,
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        middleName: formData.middleName.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        parentEmail: formData.parentEmail.trim(),
        parentAddress: formData.parentAddress.trim(),
      });

      setCreatedStudent(res.data || null);
      setFormData(initialForm);
      toast({
        variant: 'success',
        title: 'Student enrolled',
        description: `${res.data?.firstName || formData.firstName} ${res.data?.lastName || formData.lastName} now has portal access credentials ready.`,
      });
    } catch (err) {
      const apiErrors = mapApiValidationErrors(err.response?.data);
      if (Object.keys(apiErrors).length > 0) {
        setErrors((current) => ({ ...current, ...apiErrors }));
      }
      const message = extractApiErrorMessage(err, 'The student could not be enrolled.');
      setSubmitError(message);
      toast({
        variant: 'destructive',
        title: 'Enrollment failed',
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading enrollment form...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="mb-1 text-xs text-slate-400">Students / Enrollment</p>
          <h1 className="page-title">Enroll New Student</h1>
          <p className="page-subtitle">Register a student with class placement and guardian contact details.</p>
        </div>
        <Button variant="outline" icon={ArrowLeft} onClick={() => navigate('/dashboard/students')}>
          Back to List
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {submitError ? (
          <div className="rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
            {submitError}
          </div>
        ) : null}
        {createdStudent?.portalAccess ? (
          <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-lg font-heading font-extrabold text-emerald-900">Student portal access created</h2>
                <p className="mt-1 text-sm text-emerald-800">
                  Share these credentials with the student or parent. The login stays inside this school&apos;s portal.
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => navigate(`/dashboard/students/${createdStudent._id}`)}>
                  Open Profile
                </Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    setCreatedStudent(null);
                    setSubmitError('');
                  }}
                >
                  Enroll Another
                </Button>
              </div>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wide text-slate-400">Student ID / Login</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="font-mono text-base font-bold text-slate-900">{createdStudent.portalAccess.loginIdentifier}</p>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(createdStudent.portalAccess.loginIdentifier)}
                    className="shrink-0 text-slate-400 hover:text-slate-700"
                    title="Copy login"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wide text-slate-400">Temporary Password</p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="font-mono text-base font-bold text-slate-900">{createdStudent.portalAccess.temporaryPassword}</p>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard.writeText(createdStudent.portalAccess.temporaryPassword)}
                    className="shrink-0 text-slate-400 hover:text-slate-700"
                    title="Copy password"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              </div>
              <div className="rounded-xl bg-white p-4 shadow-sm">
                <p className="text-xs uppercase tracking-wide text-slate-400">Guardian Reference</p>
                <p className="mt-1 text-base font-bold text-slate-900">{createdStudent.parentName || 'Student / Parent account'}</p>
              </div>
            </div>
            <p className="mt-3 text-xs text-emerald-700">The student will be prompted to change this password on first login.</p>
          </section>
        ) : null}
        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-heading font-bold text-slate-800">
            <User size={18} className="text-info-500" /> Student Information
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
            <Input label="First Name" required error={errors.firstName} value={formData.firstName} onChange={(event) => handleChange('firstName', event.target.value)} />
            <Input label="Last Name" required error={errors.lastName} value={formData.lastName} onChange={(event) => handleChange('lastName', event.target.value)} />
            <Input label="Middle Name" value={formData.middleName} onChange={(event) => handleChange('middleName', event.target.value)} />
            <Select label="Gender" required error={errors.gender} value={formData.gender} onChange={(event) => handleChange('gender', event.target.value)}>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </Select>
            <Input label="Date of Birth" type="date" value={formData.dateOfBirth} onChange={(event) => handleChange('dateOfBirth', event.target.value)} />
            <Select label="Status" value={formData.status} onChange={(event) => handleChange('status', event.target.value)}>
              <option value="active">Active</option>
              <option value="graduated">Graduated</option>
              <option value="withdrawn">Withdrawn</option>
            </Select>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-heading font-bold text-slate-800">
            <BookOpen size={18} className="text-info-500" /> Academic Placement
          </h2>
          <Select label="Class" required error={errors.class} value={formData.class} onChange={(event) => handleChange('class', event.target.value)}>
            <option value="">Select Class</option>
            {classes.map((item) => (
              <option key={item._id} value={item._id}>{item.name}</option>
            ))}
          </Select>
        </section>

        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-heading font-bold text-slate-800">
            <UsersIcon size={18} className="text-info-500" /> Parent / Guardian
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
            <Input label="Guardian Name" value={formData.parentName} onChange={(event) => handleChange('parentName', event.target.value)} />
            <Input label="Phone Number" error={errors.parentPhone} value={formData.parentPhone} onChange={(event) => handleChange('parentPhone', event.target.value)} />
            <Input label="Email Address" type="email" error={errors.parentEmail} value={formData.parentEmail} onChange={(event) => handleChange('parentEmail', event.target.value)} />
            <Input label="Address" value={formData.parentAddress} onChange={(event) => handleChange('parentAddress', event.target.value)} />
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/dashboard/students')}>Cancel</Button>
          <Button variant="primary" type="submit" loading={submitting}>Enroll Student</Button>
        </div>
      </form>
    </div>
  );
}