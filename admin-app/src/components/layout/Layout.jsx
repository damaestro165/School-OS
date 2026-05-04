import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Header from './Header';
import useAuthStore from '../../store/authStore';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const mustChangePassword = user?.permissions?.includes('must_change_password');
  const isAccountSecurityRoute = location.pathname === '/dashboard/account-security';

  useEffect(() => {
    if (mustChangePassword && !isAccountSecurityRoute) {
      navigate('/dashboard/account-security', { replace: true });
    }
  }, [isAccountSecurityRoute, mustChangePassword, navigate]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <Header />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {mustChangePassword ? (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Your account is using a temporary password. Change it now to continue using the portal normally.
          </div>
        ) : null}
        <Outlet />
      </main>
    </div>
  );
}
