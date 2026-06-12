import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, School } from 'lucide-react';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { setupService } from '../../services';
import useAuthStore from '../../store/authStore';
import { toast } from '../../hooks/use-toast';
import {
  extractApiErrorMessage,
  getAcademicSessionOptions,
  isValidAcademicSession,
  isValidEmail,
  isValidPhone,
  mapApiValidationErrors,
  validatePasswordStrength,
} from '../../utils/validation';

const steps = [
  { number: 1, title: 'Your Information', desc: 'Tell us about yourself' },
  { number: 2, title: 'School Branding', desc: 'Customize your school portal' },
  { number: 3, title: 'Academic Setup', desc: 'Configure academic year' },
];

const classTemplates = [
  { label: 'Nursery 1-3', level: 'Nursery', names: ['Nursery 1', 'Nursery 2', 'Nursery 3'] },
  { label: 'Primary 1-6', level: 'Primary', names: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6'] },
  { label: 'JSS 1-3', level: 'Junior Secondary', names: ['JSS 1', 'JSS 2', 'JSS 3'] },
  { label: 'SS 1-3', level: 'Senior Secondary', names: ['SS 1', 'SS 2', 'SS 3'] },
];

const academicSessionOptions = getAcademicSessionOptions();

export default function SetupWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [errors, setErrors] = useState({});
  const [subdomainStatus, setSubdomainStatus] = useState({ checking: false, available: null, message: '' });

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [schoolPhone, setSchoolPhone] = useState('');
  const [schoolEmail, setSchoolEmail] = useState('');
  const [address, setAddress] = useState('');

  const [primaryColor, setPrimaryColor] = useState('#FF6B35');
  const [secondaryColor, setSecondaryColor] = useState('#004E89');
  const [motto, setMotto] = useState('');
  const [logoFile, setLogoFile] = useState(null);

  const [sessionName, setSessionName] = useState('2024/2025');
  const [currentTerm, setCurrentTerm] = useState('First Term');
  const [selectedClasses, setSelectedClasses] = useState([]);

  const selectedClassPayload = useMemo(
    () => classTemplates
      .filter((item) => selectedClasses.includes(item.label))
      .flatMap(({ names, level }) => names.map((name) => ({ name, level }))),
    [selectedClasses]
  );

  useEffect(() => {
    if (!subdomain.trim()) {
      setSubdomainStatus({ checking: false, available: null, message: '' });
      return undefined;
    }

    const cleanSubdomain = subdomain.trim().toLowerCase();
    const timeout = setTimeout(async () => {
      setSubdomainStatus({ checking: true, available: null, message: 'Checking availability...' });
      try {
        const res = await setupService.checkSubdomain(cleanSubdomain);
        setSubdomainStatus({
          checking: false,
          available: Boolean(res.available),
          message: res.available ? `${cleanSubdomain}.schoolos.app is available` : 'This subdomain is already taken',
        });
      } catch (err) {
        setSubdomainStatus({
          checking: false,
          available: false,
          message: err.response?.data?.error || 'Unable to validate subdomain right now',
        });
      }
    }, 400);

    return () => clearTimeout(timeout);
  }, [subdomain]);

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: null }));
    }
    if (error) setError(null);
  };

  const handleNextStep1 = async () => {
    try {
      setLoading(true);
      setError(null);
      setErrors({});

      const nextErrors = {};
      if (!firstName.trim()) nextErrors.firstName = 'First name is required';
      if (!lastName.trim()) nextErrors.lastName = 'Last name is required';
      if (!schoolName.trim()) nextErrors.schoolName = 'School name is required';
      if (!subdomain.trim()) nextErrors.subdomain = 'Subdomain is required';
      if (!address.trim()) nextErrors.address = 'Address is required';
      if (!isValidEmail(email)) nextErrors.email = 'Please enter a valid personal email';
      if (!isValidEmail(schoolEmail)) nextErrors.schoolEmail = 'Please enter a valid school email';
      if (!isValidPhone(phone)) nextErrors.phone = 'Please enter a valid phone number (+234...)';
      if (!isValidPhone(schoolPhone)) nextErrors.schoolPhone = 'Please enter a valid phone number (+234...)';

      const passwordError = validatePasswordStrength(password);
      if (passwordError) nextErrors.password = passwordError;

      if (subdomainStatus.available === false) {
        nextErrors.subdomain = subdomainStatus.message || 'This subdomain is not available';
      }

      if (Object.keys(nextErrors).length > 0) {
        setErrors(nextErrors);
        setError('Please correct the highlighted fields below.');
        return;
      }

      const payload = {
        firstName,
        lastName,
        email,
        phone,
        password,
        schoolName,
        subdomain: subdomain.trim().toLowerCase(),
        address,
        schoolPhone,
        schoolEmail,
      };

      const res = await setupService.register(payload);
      useAuthStore.getState().setAuth({ ...res.data.user, school: res.data.school }, res.token);
      toast({
        variant: 'success',
        title: 'Account created',
        description: 'Your school admin account is ready. Next, let us brand the portal.',
      });
      setStep(2);
    } catch (err) {
      const message = extractApiErrorMessage(err, 'Registration failed');
      const apiErrors = mapApiValidationErrors(err.response?.data);
      if (Object.keys(apiErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Registration failed',
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNextStep2 = async () => {
    try {
      setLoading(true);
      setError(null);
      setErrors({});

      if (logoFile) {
        if (!logoFile.type.startsWith('image/')) {
          setErrors({ logo: 'Please choose an image file for the school logo' });
          setError('Please correct the highlighted branding field below.');
          return;
        }

        if (logoFile.size > 2 * 1024 * 1024) {
          setErrors({ logo: 'School logo must be 2MB or smaller' });
          setError('Please correct the highlighted branding field below.');
          return;
        }
      }

      const formData = new FormData();
      formData.append('primaryColor', primaryColor);
      formData.append('secondaryColor', secondaryColor);
      formData.append('motto', motto);
      if (logoFile) formData.append('logo', logoFile);

      await setupService.updateBranding(formData);
      toast({
        variant: 'success',
        title: 'Branding saved',
        description: 'Your school colors and portal branding have been updated.',
      });
      setStep(3);
    } catch (err) {
      const message = extractApiErrorMessage(err, 'Branding update failed');
      const apiErrors = mapApiValidationErrors(err.response?.data);
      if (Object.keys(apiErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Branding update failed',
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteSetup = async () => {
    try {
      setLoading(true);
      setError(null);
      setErrors({});

      if (!isValidAcademicSession(sessionName)) {
        setError('Please configure the academic session using yyyy/yyyy format.');
        setErrors({ sessionName: 'Use yyyy/yyyy format, for example 2026/2027' });
        return;
      }

      const payload = {
        sessionName,
        currentTerm,
        classes: selectedClassPayload,
      };

      await setupService.configureAcademic(payload);
      toast({
        variant: 'success',
        title: 'Setup complete',
        description: 'Your academic structure is saved. Taking you to the admin dashboard now.',
      });
      navigate('/dashboard');
    } catch (err) {
      const message = extractApiErrorMessage(err, 'Academic setup failed');
      const apiErrors = mapApiValidationErrors(err.response?.data);
      if (Object.keys(apiErrors).length > 0) {
        setErrors((prev) => ({ ...prev, ...apiErrors }));
      }
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Academic setup failed',
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  const executeAction = () => {
    if (step === 1) handleNextStep1();
    else if (step === 2) handleNextStep2();
    else handleCompleteSetup();
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 p-6">
      <div className="w-full max-w-3xl">
        <div className="mb-10 flex items-center justify-between">
          {steps.map((item, index) => (
            <div key={item.number} className="flex flex-1 items-center last:flex-initial">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-full text-sm font-bold transition-all ${
                    step > item.number
                      ? 'bg-success-500 text-white'
                      : step === item.number
                        ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/30'
                        : 'border-2 border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {step > item.number ? <Check size={18} /> : item.number}
                </div>
                <p className={`mt-2 text-xs font-semibold ${step >= item.number ? 'text-slate-800' : 'text-slate-400'}`}>
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-400">{item.desc}</p>
              </div>
              {index < steps.length - 1 ? (
                <div className={`mx-4 mt-[-28px] h-0.5 flex-1 rounded ${step > item.number ? 'bg-success-500' : 'bg-slate-200'}`} />
              ) : null}
            </div>
          ))}
        </div>

        <div className="card relative animate-fade-in p-8 shadow-modal">
          {error ? (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600">
              {error}
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-heading font-bold text-slate-800">Tell us about yourself</h2>
                <p className="mt-1 text-sm text-slate-400">We&apos;ll use this to set up your admin account</p>
              </div>
              <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
                <Input label="First Name" placeholder="John" required error={errors.firstName} value={firstName} onChange={(e) => { setFirstName(e.target.value); clearError('firstName'); }} />
                <Input label="Last Name" placeholder="Doe" required error={errors.lastName} value={lastName} onChange={(e) => { setLastName(e.target.value); clearError('lastName'); }} />
                <Input label="Email Address" type="email" placeholder="john@school.com" required error={errors.email} className="md:col-span-2" value={email} onChange={(e) => { setEmail(e.target.value); clearError('email'); }} />
                <Input label="Phone Number" placeholder="+234 800 000 0000" type="tel" required error={errors.phone} value={phone} onChange={(e) => { setPhone(e.target.value); clearError('phone'); }} />
                <Input label="Password" type="password" placeholder="********" required error={errors.password} value={password} onChange={(e) => { setPassword(e.target.value); clearError('password'); }} />
              </div>

              <div className="border-t border-slate-100 pt-6">
                <h3 className="mb-4 text-base font-heading font-bold text-slate-800">School Information</h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
                  <Input label="School Name" placeholder="St. Paul's Primary School" required error={errors.schoolName} className="md:col-span-2" value={schoolName} onChange={(e) => { setSchoolName(e.target.value); clearError('schoolName'); }} />
                  <Input
                    label="Choose Your URL Subdomain"
                    placeholder="stpaulsprimary"
                    required
                    error={errors.subdomain}
                    helpText={
                      subdomainStatus.message
                        ? subdomainStatus.message
                        : 'Example: stpaulsprimary'
                    }
                    className="md:col-span-2"
                    value={subdomain}
                    onChange={(e) => {
                      setSubdomain(e.target.value);
                      clearError('subdomain');
                    }}
                  />
                  <Input label="School Phone" placeholder="+234 800 111 1111" type="tel" required error={errors.schoolPhone} value={schoolPhone} onChange={(e) => { setSchoolPhone(e.target.value); clearError('schoolPhone'); }} />
                  <Input label="School Email" type="email" placeholder="info@stpauls.com" required error={errors.schoolEmail} value={schoolEmail} onChange={(e) => { setSchoolEmail(e.target.value); clearError('schoolEmail'); }} />
                  <Input label="School Address" placeholder="123 School Road, Lagos" required error={errors.address} className="md:col-span-2" value={address} onChange={(e) => { setAddress(e.target.value); clearError('address'); }} />
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-heading font-bold text-slate-800">Customize Your Portal</h2>
                <p className="mt-1 text-sm text-slate-400">Make your school portal unique</p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div>
                  <label className="label">School Logo</label>
                  <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center transition-colors hover:border-primary-400">
                    <input type="file" className="hidden" accept="image/*" onChange={(e) => setLogoFile(e.target.files?.[0] || null)} />
                    <svg className="mx-auto mb-2 h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    <p className="text-sm text-slate-500">{logoFile ? logoFile.name : 'Click to upload or drag and drop'}</p>
                    <p className="mt-0.5 text-xs text-slate-400">PNG, JPG up to 2MB</p>
                  </label>
                  {errors.logo ? <p className="mt-2 text-xs font-medium text-danger-600">{errors.logo}</p> : null}
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="label">Primary Color</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200" />
                      <Input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="!mb-0 flex-1" />
                    </div>
                  </div>
                  <div>
                    <label className="label">Secondary Color</label>
                    <div className="flex items-center gap-3">
                      <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200" />
                      <Input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="!mb-0 flex-1" />
                    </div>
                  </div>
                  <Input label="School Motto" placeholder="Excellence in Education" value={motto} onChange={(e) => setMotto(e.target.value)} />
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl bg-slate-50 p-6" style={{ borderColor: primaryColor, borderWidth: '2px' }}>
                <div className="absolute left-0 top-0 h-2 w-full" style={{ backgroundColor: secondaryColor }} />
                <p className="mb-3 ml-2 mt-2 text-xs font-medium text-slate-500">Preview</p>
                <div className="rounded-xl border border-slate-100 bg-white p-6 text-center">
                  <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: `${primaryColor}20` }}>
                    <School size={24} style={{ color: primaryColor }} />
                  </div>
                  <h3 className="text-lg font-heading font-bold text-slate-800">{schoolName || 'Your School Name'}</h3>
                  <p className="mt-0.5 text-sm text-slate-400">{motto || 'Your motto here'}</p>
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-heading font-bold text-slate-800">Academic Configuration</h2>
                <p className="mt-1 text-sm text-slate-400">Set up your academic year and school structure</p>
              </div>

              <div className="grid grid-cols-1 gap-x-6 gap-y-1 md:grid-cols-2">
                <div className="mb-4 space-y-2">
                  <label className="label">Academic Session <span className="text-destructive">*</span></label>
                  <input
                    list="academic-session-options"
                    value={sessionName}
                    onChange={(e) => {
                      setSessionName(e.target.value);
                      clearError('sessionName');
                    }}
                    placeholder="2026/2027"
                    className={`flex h-10 w-full rounded-md border bg-slate-50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${errors.sessionName ? 'border-destructive focus:ring-destructive' : 'border-input'}`}
                  />
                  <datalist id="academic-session-options">
                    {academicSessionOptions.map((option) => (
                      <option key={option} value={option} />
                    ))}
                  </datalist>
                  {errors.sessionName ? (
                    <p className="text-xs font-medium text-destructive">{errors.sessionName}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">Choose a session or type one in yyyy/yyyy format.</p>
                  )}
                </div>
                <div>
                  <label className="label">Current Term</label>
                  <div className="mb-4 flex gap-2">
                    {['First Term', 'Second Term', 'Third Term'].map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => setCurrentTerm(term)}
                        className={`flex-1 rounded-xl border-2 px-3 py-2 text-sm font-medium transition-colors ${
                          currentTerm === term
                            ? 'border-primary-500 bg-primary-50 text-primary-700'
                            : 'border-slate-200 text-slate-600 hover:border-primary-300'
                        }`}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="label">Select Class Groups Offered</label>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  {classTemplates.map((item) => (
                    <label key={item.label} className="flex cursor-pointer items-center gap-2.5 rounded-xl border-2 border-slate-200 p-3 transition-colors hover:border-primary-400">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded text-primary-500 focus:ring-primary-400"
                        checked={selectedClasses.includes(item.label)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedClasses([...selectedClasses, item.label]);
                          else setSelectedClasses(selectedClasses.filter((value) => value !== item.label));
                        }}
                      />
                      <span className="text-sm font-medium text-slate-700">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-success-200 bg-success-50 p-4">
                <Check size={18} className="mt-0.5 shrink-0 text-success-600" />
                <div>
                  <p className="text-sm font-semibold text-success-900">Almost done</p>
                  <p className="mt-0.5 text-xs text-success-700">
                    Click &quot;Complete Setup&quot; to launch your school portal at{' '}
                    <span className="font-bold">{subdomain || 'yourschool'}.schoolos.app</span>
                  </p>
                </div>
              </div>
            </div>
          ) : null}

          <div className="mt-8 flex items-center justify-between border-t border-slate-100 pt-6">
            {step === 1 ? <div /> : (
              <Button variant="ghost" onClick={() => setStep(step - 1)} disabled={loading}>
                Previous
              </Button>
            )}

            {step < 3 ? (
              <Button variant="primary" onClick={executeAction} loading={loading} disabled={loading}>
                Next Step
              </Button>
            ) : (
              <Button variant="success" size="lg" onClick={executeAction} loading={loading} disabled={loading}>
                Complete Setup
              </Button>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">School OS Platform</p>
      </div>
    </div>
  );
}
