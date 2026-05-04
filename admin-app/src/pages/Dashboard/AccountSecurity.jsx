import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { toast } from '../../hooks/use-toast';
import { authService } from '../../services';
import useAuthStore from '../../store/authStore';

export default function AccountSecurity() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const mustChangePassword = user?.permissions?.includes('must_change_password');

  const handleChange = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.currentPassword || !form.newPassword || !form.confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Missing fields',
        description: 'Enter your current password and confirm the new one.',
      });
      return;
    }

    if (form.newPassword.length < 6) {
      toast({
        variant: 'destructive',
        title: 'Password too short',
        description: 'Use at least 6 characters for the new password.',
      });
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Passwords do not match',
        description: 'Confirm the new password exactly before saving.',
      });
      return;
    }

    try {
      setSaving(true);
      const res = await authService.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      if (res.data?.user) {
        updateUser(res.data.user);
      }

      setForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      toast({
        variant: 'success',
        title: 'Password updated',
        description: mustChangePassword
          ? 'Your temporary password has been replaced successfully.'
          : 'Your password has been changed successfully.',
      });

      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast({
        variant: 'destructive',
        title: 'Password update failed',
        description: err.response?.data?.error || 'Your password could not be changed right now.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl animate-in fade-in duration-500">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-heading font-extrabold text-slate-900">Account Security</h1>
            <p className="mt-1 text-sm text-slate-500">
              {mustChangePassword
                ? 'This account was created with a temporary password. Set a new password before continuing.'
                : 'Update your password to keep your school portal account secure.'}
            </p>
          </div>
        </div>

        {mustChangePassword ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Use a password you can remember easily but that others cannot guess. After this step, the dashboard will unlock normally.
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-8 space-y-2">
          <Input
            label="Current Password"
            type="password"
            value={form.currentPassword}
            onChange={(event) => handleChange('currentPassword', event.target.value)}
            required
          />
          <Input
            label="New Password"
            type="password"
            value={form.newPassword}
            onChange={(event) => handleChange('newPassword', event.target.value)}
            helpText="Use at least 6 characters."
            required
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={form.confirmPassword}
            onChange={(event) => handleChange('confirmPassword', event.target.value)}
            required
          />

          <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:justify-end">
            {!mustChangePassword ? (
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard')}>
                Cancel
              </Button>
            ) : null}
            <Button type="submit" variant="primary" loading={saving}>
              Save New Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
