import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import PageLoader from './components/common/PageLoader';
import { Toaster } from './components/ui/toaster';
import useAuthStore from './store/authStore';

const Landing = lazy(() => import('./pages/Landing'));
const Login = lazy(() => import('./pages/Login'));
const SetupWizard = lazy(() => import('./pages/Setup/SetupWizard'));
const AdminDashboard = lazy(() => import('./pages/Dashboard/AdminDashboard'));
const Students = lazy(() => import('./pages/Dashboard/Students'));
const EnrollStudent = lazy(() => import('./pages/Dashboard/EnrollStudent'));
const StudentProfile = lazy(() => import('./pages/Dashboard/StudentProfile'));
const TeacherDashboard = lazy(() => import('./pages/Dashboard/TeacherDashboard'));
const StudentDashboard = lazy(() => import('./pages/Dashboard/StudentDashboard'));
const WeeklySchedule = lazy(() => import('./pages/Dashboard/WeeklySchedule'));
const Finances = lazy(() => import('./pages/Dashboard/Finances'));
const Academics = lazy(() => import('./pages/Dashboard/Academics'));
const AttendanceManagement = lazy(() => import('./pages/Dashboard/AttendanceManagement'));
const StaffManagement = lazy(() => import('./pages/Dashboard/StaffManagement'));
const TeacherProfile = lazy(() => import('./pages/Dashboard/TeacherProfile'));
const ResultsReview = lazy(() => import('./pages/Dashboard/ResultsReview'));
const Results = lazy(() => import('./pages/Dashboard/Results'));
const Reports = lazy(() => import('./pages/Dashboard/Reports'));
const Announcements = lazy(() => import('./pages/Dashboard/Announcements'));
const Settings = lazy(() => import('./pages/Dashboard/Settings'));
const Website = lazy(() => import('./pages/Dashboard/Website'));
const AccountSecurity = lazy(() => import('./pages/Dashboard/AccountSecurity'));
const PublicWebsitePage = lazy(() => import('./pages/PublicWebsitePage'));

const PLATFORM_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'schoolos.app', 'www.schoolos.app']);
const PLATFORM_SUFFIXES = ['.vercel.app', '.netlify.app', '.onrender.com', '.render.com', '.railway.app'];

function normalizeHostname(value = '') {
  return value.toLowerCase().trim().split(':')[0];
}

function isTenantHost() {
  if (typeof window === 'undefined') return false;
  const hostname = normalizeHostname(window.location.hostname);
  if (PLATFORM_HOSTS.has(hostname) || hostname.endsWith('.localhost')) return false;
  if (PLATFORM_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return false;
  return true;
}

function ProtectedRoute({ children }) {
  const token = useAuthStore((state) => state.token);
  return token ? children : <Navigate to="/login" replace />;
}

function RoleRoute({ allow, children }) {
  const role = useAuthStore((state) => state.user?.role);

  if (!role || allow.includes(role)) {
    return children;
  }

  return <Navigate to="/dashboard" replace />;
}

function DashboardHome() {
  const role = useAuthStore((state) => state.user?.role);

  if (role === 'teacher') {
    return <TeacherDashboard />;
  }

  if (role === 'student') {
    return <StudentDashboard />;
  }

  if (role === 'accountant') {
    return <Finances />;
  }

  return <AdminDashboard />;
}

function PublicHome() {
  return isTenantHost() ? <PublicWebsitePage /> : <Landing />;
}

function PublicFallback() {
  return isTenantHost() ? <PublicWebsitePage /> : <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Public */}
            <Route path="/" element={<PublicHome />} />
            <Route path="/login" element={<Login />} />
            <Route path="/setup" element={<SetupWizard />} />
            <Route path="/site/:schoolHint/*" element={<PublicWebsitePage />} />
            <Route path="/site/*" element={<PublicWebsitePage />} />

            {/* Dashboard with layout */}
            <Route path="/dashboard" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
              <Route index element={<DashboardHome />} />
              <Route path="student-view" element={<Navigate to="/dashboard" replace />} />
              <Route path="schedule" element={<RoleRoute allow={['student', 'teacher', 'admin']}><WeeklySchedule /></RoleRoute>} />
              <Route path="students" element={<RoleRoute allow={['admin']}><Students /></RoleRoute>} />
              <Route path="students/enroll" element={<RoleRoute allow={['admin']}><EnrollStudent /></RoleRoute>} />
              <Route path="students/:id" element={<RoleRoute allow={['admin', 'student', 'accountant']}><StudentProfile /></RoleRoute>} />
              <Route path="teacher" element={<RoleRoute allow={['teacher', 'admin']}><TeacherDashboard /></RoleRoute>} />
              <Route path="teachers" element={<RoleRoute allow={['teacher', 'admin']}><TeacherDashboard /></RoleRoute>} />
              <Route path="account-security" element={<AccountSecurity />} />
              <Route path="staff" element={<RoleRoute allow={['admin']}><StaffManagement /></RoleRoute>} />
              <Route path="staff/:id" element={<RoleRoute allow={['admin']}><TeacherProfile /></RoleRoute>} />
              <Route path="finances" element={<RoleRoute allow={['admin', 'accountant']}><Finances /></RoleRoute>} />
              <Route path="academics" element={<RoleRoute allow={['admin']}><Academics /></RoleRoute>} />
              <Route path="attendance" element={<RoleRoute allow={['teacher', 'admin']}><AttendanceManagement /></RoleRoute>} />
              <Route path="results-review" element={<RoleRoute allow={['teacher', 'admin']}><ResultsReview /></RoleRoute>} />
              <Route path="results" element={<RoleRoute allow={['teacher', 'admin']}><Results /></RoleRoute>} />
              <Route path="reports" element={<RoleRoute allow={['admin']}><Reports /></RoleRoute>} />
              <Route path="announcements" element={<Announcements />} />
              <Route path="website" element={<RoleRoute allow={['admin']}><Website /></RoleRoute>} />
              <Route path="settings" element={<RoleRoute allow={['admin']}><Settings /></RoleRoute>} />
            </Route>

            {/* Default redirect */}
            <Route path="*" element={<PublicFallback />} />
          </Routes>
        </Suspense>
        <Toaster />
      </>
    </BrowserRouter>
  );
}
