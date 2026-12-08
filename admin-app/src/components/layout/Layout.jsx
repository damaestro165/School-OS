import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Header from './Header';
import useAuthStore from '../../store/authStore';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((state) => state.user);
  const [networkBusy, setNetworkBusy] = useState(false);
  const mustChangePassword = user?.permissions?.includes('must_change_password');
  const isAccountSecurityRoute = location.pathname === '/dashboard/account-security';
  const isStudioRoute = location.pathname.startsWith('/dashboard/website');

  useEffect(() => {
    if (mustChangePassword && !isAccountSecurityRoute) {
      navigate('/dashboard/account-security', { replace: true });
    }
  }, [isAccountSecurityRoute, mustChangePassword, navigate]);

  useEffect(() => {
    let showTimer;
    const handleBusy = (event) => {
      const active = Number(event.detail?.active || 0);
      window.clearTimeout(showTimer);
      if (active > 0) {
        showTimer = window.setTimeout(() => setNetworkBusy(true), 350);
      } else {
        setNetworkBusy(false);
      }
    };

    window.addEventListener('schoolos:network-busy', handleBusy);
    return () => {
      window.clearTimeout(showTimer);
      window.removeEventListener('schoolos:network-busy', handleBusy);
    };
  }, []);

  return (
    <div className={isStudioRoute ? 'min-h-screen bg-slate-100 text-slate-900 font-sans' : 'min-h-screen bg-slate-50 text-slate-900 font-sans md:flex'}>
      {!isStudioRoute ? <Header /> : null}
      {networkBusy ? (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-[120]">
          <div className="h-1 w-full overflow-hidden bg-blue-100">
            <div className="h-full w-1/2 animate-[loading-bar_1.1s_ease-in-out_infinite] rounded-full bg-blue-600" />
          </div>
          <div className="absolute right-4 top-4 hidden items-center gap-2 rounded-full border border-blue-100 bg-white/95 px-3 py-2 text-xs font-semibold text-blue-700 shadow-lg sm:flex">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            Refreshing
          </div>
        </div>
      ) : null}
      <main className={isStudioRoute ? 'w-full min-h-screen' : 'flex-1 w-full min-w-0 px-4 py-6 sm:px-6 lg:px-8 md:ml-72'}>
        <div className={isStudioRoute ? 'w-full' : 'mx-auto max-w-7xl'}>
        {mustChangePassword ? (
          <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Your account is using a temporary password. Change it now to continue using the portal normally.
          </div>
        ) : null}
        <Outlet />
        </div>
      </main>
    </div>
  );
}
