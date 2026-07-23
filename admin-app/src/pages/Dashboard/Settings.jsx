import { useEffect, useState } from 'react';
import { Globe, History, Palette, School, ShieldCheck } from 'lucide-react';
import Input, { Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import { toast } from '../../hooks/use-toast';
import { authService, settingsService } from '../../services';
import useAuthStore from '../../store/authStore';

export default function Settings() {
  const school = useAuthStore((state) => state.school);
  const updateSchool = useAuthStore((state) => state.updateSchool);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState(null);
  const [changingPassword, setChangingPassword] = useState(false);
  const [domainVerification, setDomainVerification] = useState({
    enabled: false,
    cnameTarget: '',
    aRecords: [],
  });
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    motto: '',
    aboutUs: '',
    primaryColor: '#FF6B35',
    secondaryColor: '#004E89',
    customDomain: '',
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [activeTab, setActiveTab] = useState('general'); // 'general', 'security', 'domain', or 'activity'
  const [logs, setLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPages, setLogsPages] = useState(1);
  const [logsFilters, setLogsFilters] = useState({
    search: '',
    action: '',
    startDate: '',
    endDate: '',
    page: 1,
  });

  const loadAuditLogs = async (currentFilters = logsFilters) => {
    try {
      setLogsLoading(true);
      const params = {
        page: currentFilters.page,
        limit: 20,
      };
      if (currentFilters.search) params.search = currentFilters.search;
      if (currentFilters.action) params.action = currentFilters.action;
      if (currentFilters.startDate) params.startDate = currentFilters.startDate;
      if (currentFilters.endDate) params.endDate = currentFilters.endDate;

      const res = await settingsService.getAuditLogs(params);
      setLogs(res.data || []);
      setLogsTotal(res.pagination?.total || 0);
      setLogsPages(res.pagination?.pages || 1);
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Unable to load audit logs',
        description: err.response?.data?.error || 'Audit logs could not be loaded.',
      });
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'activity') {
      loadAuditLogs();
    }
  }, [activeTab, logsFilters.page, logsFilters.action, logsFilters.startDate, logsFilters.endDate]);

  const handleLogsFilterSubmit = (e) => {
    e.preventDefault();
    setLogsFilters((prev) => ({ ...prev, page: 1 }));
    loadAuditLogs({ ...logsFilters, page: 1 });
  };

  const handleLogsFilterReset = () => {
    const defaultFilters = { search: '', action: '', startDate: '', endDate: '', page: 1 };
    setLogsFilters(defaultFilters);
    loadAuditLogs(defaultFilters);
  };

  function formatDateTime(value) {
    if (!value) return 'Not available';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Not available';
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatLogDetails(detailsStr) {
    try {
      const parsed = JSON.parse(detailsStr);
      if (typeof parsed === 'object' && parsed !== null) {
        return Object.entries(parsed)
          .map(([key, val]) => `${key}: ${typeof val === 'object' ? JSON.stringify(val) : val}`)
          .join(', ');
      }
    } catch (e) {
      // Not a JSON or parse failed
    }
    return detailsStr;
  }

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await settingsService.getSettings();
        const schoolData = res.data?.school || school || null;
        setDomainVerification(
          res.data?.domainVerification || {
            enabled: false,
            cnameTarget: '',
            aRecords: [],
          }
        );
        if (schoolData) {
          updateSchool(schoolData);
          setFormData({
            name: schoolData.name || '',
            email: schoolData.email || '',
            phone: schoolData.phone || '',
            address: schoolData.address || '',
            motto: schoolData.motto || '',
            aboutUs: schoolData.aboutUs || '',
            primaryColor: schoolData.primaryColor || '#FF6B35',
            secondaryColor: schoolData.secondaryColor || '#004E89',
            customDomain: schoolData.customDomain || '',
          });
        }
      } catch (err) {
        console.error('Failed to load school settings', err);
        toast({
          variant: 'destructive',
          title: 'Unable to load settings',
          description: err.response?.data?.error || 'School settings could not be loaded right now.',
        });
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, [school, updateSchool]);

  const handleChange = (key, value) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setVerificationFeedback(null);
      const res = await settingsService.updateSchool({
        ...formData,
        currentTerm: school?.currentTerm || 'First Term',
      });
      if (res.data) {
        updateSchool(res.data);
        setFormData((current) => ({
          ...current,
          customDomain: res.data.customDomain || '',
        }));
      }
      toast({
        variant: 'success',
        title: 'Settings saved',
        description: 'School profile and branding changes were saved successfully.',
      });
    } catch (err) {
      console.error('Failed to update school settings', err);
      toast({
        variant: 'destructive',
        title: 'Save failed',
        description: err.response?.data?.error || 'School settings could not be updated.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyDomain = async () => {
    try {
      setVerifyingDomain(true);
      setVerificationFeedback(null);
      const res = await settingsService.verifyCustomDomain();
      if (res.data) {
        updateSchool(res.data);
      }
      setVerificationFeedback({
        type: res.verified ? 'success' : 'warning',
        message: res.message,
        diagnostics: res.diagnostics,
      });
      toast({
        variant: res.verified ? 'success' : 'default',
        title: res.verified ? 'Domain verified' : 'Domain not verified yet',
        description: res.message,
      });
    } catch (err) {
      const message = err.response?.data?.error || 'Failed to verify custom domain';
      setVerificationFeedback({
        type: 'error',
        message,
      });
      toast({
        variant: 'destructive',
        title: 'Verification failed',
        description: message,
      });
    } finally {
      setVerifyingDomain(false);
    }
  };

  const handlePasswordChange = async (event) => {
    event?.preventDefault?.();

    if (!passwordForm.currentPassword || !passwordForm.newPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing fields',
        description: 'Enter your current password and a new password.',
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Passwords do not match',
        description: 'Confirm the new password correctly before saving.',
      });
      return;
    }

    try {
      setChangingPassword(true);
      const res = await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      if (res.data?.user) {
        updateUser(res.data.user);
      }
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast({
        variant: 'success',
        title: 'Password updated',
        description: 'Your admin password has been changed successfully.',
      });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Password update failed',
        description: err.response?.data?.error || 'Your password could not be changed.',
      });
    } finally {
      setChangingPassword(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-slate-500">Loading school settings...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-heading font-extrabold text-slate-900">School Settings</h1>
        <p className="mt-1 text-base text-slate-500">
          Manage school profile details, branding, and access domains.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {[
          { id: 'general', label: 'General Settings', icon: School },
          { id: 'security', label: 'Security', icon: ShieldCheck },
          { id: 'domain', label: 'Domain Settings', icon: Globe },
          { id: 'activity', label: 'Activity History', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} type="button" onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition ${
                isActive ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}>
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'general' && (
        <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in duration-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
                <School size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">School Profile</h2>
                <p className="text-sm text-slate-500">Basic identity and contact details.</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input label="School Name" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} />
              <Input label="School Email" type="email" value={formData.email} onChange={(e) => handleChange('email', e.target.value)} />
              <Input label="Phone" value={formData.phone} onChange={(e) => handleChange('phone', e.target.value)} />
              <Input label="Motto" value={formData.motto} onChange={(e) => handleChange('motto', e.target.value)} />
            </div>
            <Textarea label="Address" value={formData.address} onChange={(e) => handleChange('address', e.target.value)} />
            <Textarea label="About School" value={formData.aboutUs} onChange={(e) => handleChange('aboutUs', e.target.value)} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-100 p-3 text-violet-600">
                <Palette size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Branding</h2>
                <p className="text-sm text-slate-500">Set the platform colors for this school.</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input label="Primary Color" type="text" value={formData.primaryColor} onChange={(e) => handleChange('primaryColor', e.target.value)} />
              <Input label="Secondary Color" type="text" value={formData.secondaryColor} onChange={(e) => handleChange('secondaryColor', e.target.value)} />
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" variant="primary" loading={saving} className="font-semibold">
              Save Settings
            </Button>
          </div>
        </form>
      )}

      {activeTab === 'security' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-slate-100 p-3 text-slate-700">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Admin Security</h2>
                <p className="text-sm text-slate-500">Update the current admin account password.</p>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input label="Current Password" type="password" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm((current) => ({ ...current, currentPassword: e.target.value }))} />
              <div />
              <Input label="New Password" type="password" value={passwordForm.newPassword} onChange={(e) => setPasswordForm((current) => ({ ...current, newPassword: e.target.value }))} />
              <Input label="Confirm New Password" type="password" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm((current) => ({ ...current, confirmPassword: e.target.value }))} />
              <div className="md:col-span-2 flex justify-end">
                <Button type="button" variant="outline" loading={changingPassword} onClick={handlePasswordChange}>Change Password</Button>
              </div>
            </div>
          </section>
        </div>
      )}

      {activeTab === 'domain' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-100 p-3 text-emerald-600">
                <Globe size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">Domain Settings</h2>
                <p className="text-sm text-slate-500">Configure school access domains.</p>
              </div>
            </div>
            <div className="mt-6 space-y-4">
              <Input
                label="Platform Subdomain"
                value={school?.subdomain ? `${school.subdomain}.schoolos.app` : ''}
                disabled
                helpText="This remains available as the default school access URL."
              />
              <Input
                label="Custom Domain"
                value={formData.customDomain}
                onChange={(e) => handleChange('customDomain', e.target.value)}
                placeholder="portal.yourschool.com"
                helpText="Save here, then point your DNS records to the platform before verification."
              />
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleVerifyDomain}
                  loading={verifyingDomain}
                  disabled={!school?.customDomain || !domainVerification.enabled}
                >
                  Verify Custom Domain
                </Button>
              </div>
              {!domainVerification.enabled ? (
                <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                  Custom domain verification is unavailable until hosting is configured. Your school can keep using the
                  platform subdomain for now.
                </div>
              ) : null}
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">Current domain status</p>
                <p className="mt-1 text-base font-bold capitalize text-slate-900">
                  {(school?.domainStatus || 'subdomain_only').replaceAll('_', ' ')}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-sm font-medium text-slate-500">Verified domain</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {school?.customDomainVerified ? school?.customDomain : 'No verified custom domain yet'}
                </p>
              </div>
              {verificationFeedback ? (
                <div
                  className={`rounded-xl p-4 text-sm ${
                    verificationFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800'
                      : verificationFeedback.type === 'warning'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-red-50 text-red-800'
                  }`}
                >
                  <p className="font-semibold">{verificationFeedback.message}</p>
                  {verificationFeedback.diagnostics ? (
                    <div className="mt-2 space-y-1 text-xs">
                      <p>
                        Expected CNAME: {verificationFeedback.diagnostics.expected?.cnameTarget || 'Not configured'}
                      </p>
                      <p>
                        Expected A records:{' '}
                        {verificationFeedback.diagnostics.expected?.aRecords?.length
                          ? verificationFeedback.diagnostics.expected.aRecords.join(', ')
                          : 'Not configured'}
                      </p>
                      <p>
                        Found CNAME: {verificationFeedback.diagnostics.actual?.cname?.length
                          ? verificationFeedback.diagnostics.actual.cname.join(', ')
                          : 'None'}
                      </p>
                      <p>
                        Found A records: {verificationFeedback.diagnostics.actual?.aRecords?.length
                          ? verificationFeedback.diagnostics.actual.aRecords.join(', ')
                          : 'None'}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-amber-100 p-3 text-amber-600">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-lg font-heading font-extrabold text-slate-900">What To Do Next</h2>
                <p className="text-sm text-slate-500">Deployment steps after saving a custom domain.</p>
              </div>
            </div>
            <div className="mt-6 space-y-3 text-sm text-slate-600">
              <p>1. Save the custom domain here.</p>
              <p>
                2. {domainVerification.enabled
                  ? 'Create the DNS record that points the domain to your platform host.'
                  : 'Deploy the platform first so it has a public host or IP for DNS.'}
              </p>
              <p>3. Provision SSL for the domain at the reverse proxy or hosting layer.</p>
              <p>
                4. {domainVerification.enabled
                  ? 'Use the Verify Custom Domain button after DNS is live.'
                  : 'Come back here after deployment to enable verification.'}
              </p>
              {domainVerification.enabled ? (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="font-medium text-slate-700">Expected DNS target</p>
                  <p className="mt-1">
                    CNAME: {domainVerification.cnameTarget || 'Not configured'}
                  </p>
                  <p className="mt-1">
                    A records: {domainVerification.aRecords?.length ? domainVerification.aRecords.join(', ') : 'Not configured'}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-xl font-heading font-extrabold text-slate-900">Filter Activity History</h2>
            <form onSubmit={handleLogsFilterSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4 items-end">
              <Input
                label="Search Keywords"
                placeholder="Search action, details, user..."
                value={logsFilters.search}
                onChange={(e) => setLogsFilters((prev) => ({ ...prev, search: e.target.value }))}
              />
              <Select
                label="Action"
                value={logsFilters.action}
                onChange={(e) => setLogsFilters((prev) => ({ ...prev, action: e.target.value }))}
              >
                <option value="">All Actions</option>
                <option value="CREATE_STUDENT">Create Student</option>
                <option value="UPDATE_STUDENT">Update Student</option>
                <option value="DELETE_STUDENT">Delete Student</option>
                <option value="BULK_TRANSFER_STUDENTS">Bulk Transfer Students</option>
                <option value="RECORD_PAYMENT">Record Payment</option>
                <option value="REVERSE_PAYMENT">Reverse Payment</option>
                <option value="UPDATE_SETTINGS">Update Settings</option>
                <option value="APPROVE_RESULT">Approve Result</option>
                <option value="CREATE_ANNOUNCEMENT">Create Announcement</option>
                <option value="DELETE_ANNOUNCEMENT">Delete Announcement</option>
                <option value="BULK_APPROVE_RESULTS">Bulk Approve Results</option>
                <option value="CREATE_STAFF">Create Staff</option>
                <option value="UPDATE_STAFF">Update Staff</option>
                <option value="DELETE_STAFF">Delete Staff</option>
                <option value="APPROVE_ATTENDANCE">Approve Attendance</option>
                <option value="CHANGE_PASSWORD">Change Password</option>
              </Select>
              <Input
                label="Start Date"
                type="date"
                value={logsFilters.startDate}
                onChange={(e) => setLogsFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              />
              <Input
                label="End Date"
                type="date"
                value={logsFilters.endDate}
                onChange={(e) => setLogsFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              />
              <div className="sm:col-span-2 md:col-span-4 flex justify-end gap-3 mt-2">
                <Button type="button" variant="outline" onClick={handleLogsFilterReset}>
                  Reset
                </Button>
                <Button type="submit" variant="primary">
                  Apply Filters
                </Button>
              </div>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 p-5 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-heading font-extrabold text-slate-900">Activity Logs</h2>
                <p className="text-sm text-slate-500">Chronological trail of administrative actions.</p>
              </div>
              <span className="text-sm font-medium text-slate-500">
                Total Logs: <span className="font-bold text-slate-900">{logsTotal}</span>
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Date & Time</th>
                    <th className="px-6 py-4">User</th>
                    <th className="px-6 py-4">Action</th>
                    <th className="px-6 py-4">Details</th>
                    <th className="px-6 py-4">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logsLoading ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                        Loading activity history...
                      </td>
                    </tr>
                  ) : logs.length > 0 ? (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 whitespace-nowrap text-slate-500">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-semibold text-slate-900">
                            {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'System'}
                          </p>
                          <p className="text-xs text-slate-500 capitalize">{log.user?.role || ''}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 uppercase">
                            {log.action.replaceAll('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 max-w-xs truncate text-slate-600" title={formatLogDetails(log.details)}>
                          {formatLogDetails(log.details)}
                        </td>
                        <td className="px-6 py-4 text-slate-500">
                          {log.ipAddress || '-'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-6 py-10 text-center text-slate-500">
                        No activity logs found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {logsPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 bg-white px-6 py-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={logsFilters.page <= 1 || logsLoading}
                  onClick={() => setLogsFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                >
                  Previous
                </Button>
                <span className="text-sm text-slate-600">
                  Page <span className="font-semibold text-slate-900">{logsFilters.page}</span> of{' '}
                  <span className="font-semibold text-slate-900">{logsPages}</span>
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={logsFilters.page >= logsPages || logsLoading}
                  onClick={() => setLogsFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
