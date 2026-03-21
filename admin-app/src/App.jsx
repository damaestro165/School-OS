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
import Reports from './pages/Dashboard/Reports';
import Announcements from './pages/Dashboard/Announcements';
import Settings from './pages/Dashboard/Settings';
import { Toaster } from './components/ui/toaster';
import useAuthStore from './store/authStore';

function ProtectedRoute({ children }) {
  const token = useAuthStore((state) => state.token);
  return token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/setup" element={<SetupWizard />} />

          {/* Dashboard with layout */}
          <Route path="/dashboard" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="student-view" element={<StudentDashboard />} />
            <Route path="schedule" element={<WeeklySchedule />} />
            <Route path="students" element={<Students />} />
            <Route path="students/enroll" element={<EnrollStudent />} />
            <Route path="students/:id" element={<StudentProfile />} />
            <Route path="teachers" element={<TeacherDashboard />} />
            <Route path="staff" element={<StaffManagement />} />
            <Route path="staff/:id" element={<TeacherProfile />} />
            <Route path="finances" element={<Finances />} />
            <Route path="academics" element={<Academics />} />
            <Route path="attendance" element={<AttendanceManagement />} />
            <Route path="results-review" element={<ResultsReview />} />
            <Route path="reports" element={<Reports />} />
            <Route path="announcements" element={<Announcements />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          {/* Default redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        <Toaster />
      </>
    </BrowserRouter>
  );
}
