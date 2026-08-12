import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import SetupWizard from './pages/Setup/SetupWizard';
import AdminDashboard from './pages/Dashboard/AdminDashboard';
import Students from './pages/Dashboard/Students';
import EnrollStudent from './pages/Dashboard/EnrollStudent';
import StudentProfile from './pages/Dashboard/StudentProfile';
import TeacherDashboard from './pages/Dashboard/TeacherDashboard';
import StudentDashboard from './pages/Dashboard/StudentDashboard';
import WeeklySchedule from './pages/Dashboard/WeeklySchedule';
import Finances from './pages/Dashboard/Finances';
import Academics from './pages/Dashboard/Academics';
import AttendanceManagement from './pages/Dashboard/AttendanceManagement';
import StaffManagement from './pages/Dashboard/StaffManagement';
import TeacherProfile from './pages/Dashboard/TeacherProfile';
import ResultsReview from './pages/Dashboard/ResultsReview';
import Results from './pages/Dashboard/Results';
import Reports from './pages/Dashboard/Reports';
import Announcements from './pages/Dashboard/Announcements';
import Settings from './pages/Dashboard/Settings';
import Website from './pages/Dashboard/Website';
import AccountSecurity from './pages/Dashboard/AccountSecurity';
import PublicWebsitePage from './pages/PublicWebsitePage';
import { Toaster } from './components/ui/toaster';
import useAuthStore from './store/authStore';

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
            <Route path="students/:id" element={<RoleRoute allow={['admin', 'student']}><StudentProfile /></RoleRoute>} />
            <Route path="teacher" element={<RoleRoute allow={['teacher', 'admin']}><TeacherDashboard /></RoleRoute>} />
            <Route path="teachers" element={<RoleRoute allow={['teacher', 'admin']}><TeacherDashboard /></RoleRoute>} />
            <Route path="account-security" element={<AccountSecurity />} />
            <Route path="staff" element={<RoleRoute allow={['admin']}><StaffManagement /></RoleRoute>} />
            <Route path="staff/:id" element={<RoleRoute allow={['admin']}><TeacherProfile /></RoleRoute>} />
            <Route path="finances" element={<RoleRoute allow={['admin']}><Finances /></RoleRoute>} />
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
        <Toaster />
      </>
    </BrowserRouter>
  );
}
