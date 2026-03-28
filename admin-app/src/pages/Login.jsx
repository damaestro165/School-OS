import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, School } from 'lucide-react';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { authService } from '../services';
import { toast } from '../hooks/use-toast';
import useAuthStore from '../store/authStore';
import { extractApiErrorMessage, isValidEmail, mapApiValidationErrors } from '../utils/validation';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [schoolHint, setSchoolHint] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setErrors({});

    const nextErrors = {};
    if (!email) nextErrors.email = 'Email is required';
    else if (!isValidEmail(email)) nextErrors.email = 'Invalid email format';
    if (!password) nextErrors.password = 'Password is required';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const response = await authService.login(email, password, schoolHint);
      setAuth(response.data.user, response.token);
      toast({
        variant: 'success',
        title: 'Signed in',
        description: 'Welcome back to your school portal.',
      });
      navigate('/dashboard');
    } catch (err) {
      const apiErrors = mapApiValidationErrors(err.response?.data);
      const message = extractApiErrorMessage(err, 'Invalid credentials');
      if (Object.keys(apiErrors).length > 0) {
        setErrors((current) => ({ ...current, ...apiErrors }));
      }
      setError(message);
      toast({
        variant: 'destructive',
        title: 'Sign in failed',
        description: message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-50 via-white to-secondary-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 shadow-lg">
            <School size={28} className="text-white" />
          </div>
          <h1 className="text-3xl font-heading font-bold text-slate-800">School OS</h1>
          <p className="mt-1 text-slate-500">Sign in to your school portal</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-1">
            {error ? (
              <div className="mb-4 rounded-xl border border-danger-200 bg-danger-50 px-4 py-3 text-sm text-danger-700">
                {error}
              </div>
            ) : null}

            <Input
              label="Email Address"
              type="email"
              placeholder="you@school.com"
              icon={Mail}
              error={errors.email}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (errors.email) setErrors({ ...errors, email: null });
              }}
              required
            />

            <Input
              label="School Subdomain or Domain"
              type="text"
              placeholder="stpaulsprimary or portal.school.com"
              icon={School}
              value={schoolHint}
              onChange={(event) => setSchoolHint(event.target.value)}
              helpText="Optional when your school has a unique login domain. Helpful in local development too."
            />

            <Input
              label="Password"
              type="password"
              placeholder="********"
              icon={Lock}
              error={errors.password}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (errors.password) setErrors({ ...errors, password: null });
              }}
              required
            />

            <div className="flex items-center justify-between pb-2 pt-1 text-sm">
              <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                <input type="checkbox" className="h-4 w-4 rounded text-primary-500 focus:ring-primary-400" />
                Remember me
              </label>
              <a href="#" className="font-medium text-primary-600 hover:text-primary-700">
                Forgot password?
              </a>
            </div>

            <Button variant="primary" type="submit" fullWidth loading={loading} size="lg">
              Sign In
            </Button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-500">
            Don&apos;t have an account?{' '}
            <a href="/setup" className="font-medium text-primary-600 hover:text-primary-700">
              Set up your school
            </a>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">School OS Platform • Version 2.5.0</p>
      </div>
    </div>
  );
}
