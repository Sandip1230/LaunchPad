import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import CookieConsent from './components/CookieConsent.jsx';
import BackToTop from './components/BackToTop.jsx';

const Landing = lazy(() => import('./pages/Landing.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Privacy = lazy(() => import('./pages/Privacy.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard.jsx'));
const Tasks = lazy(() => import('./pages/Tasks.jsx'));
const Milestones = lazy(() => import('./pages/Milestones.jsx'));
const Calendar = lazy(() => import('./pages/Calendar.jsx'));
const Activity = lazy(() => import('./pages/Activity.jsx'));
const Announcements = lazy(() => import('./pages/Announcements.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const Learning = lazy(() => import('./pages/Learning.jsx'));
const CourseCertificate = lazy(() => import('./pages/CourseCertificate.jsx'));

export default function App() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center text-sm text-steel-300" role="status">
          Loading workspace…
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route
          path="/learning/certificates/:courseId"
          element={
            <ProtectedRoute>
              <CourseCertificate />
            </ProtectedRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute projectLeadOnly>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects"
          element={
            <ProtectedRoute projectLeadOnly>
              <Projects />
            </ProtectedRoute>
          }
        />
        <Route
          path="/learning"
          element={
            <ProtectedRoute>
              <Learning />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tasks"
          element={
            <ProtectedRoute>
              <Tasks />
            </ProtectedRoute>
          }
        />

        <Route
          path="/milestones"
          element={
            <ProtectedRoute>
              <Milestones />
            </ProtectedRoute>
          }
        />

        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Calendar />
            </ProtectedRoute>
          }
        />

        <Route
          path="/activity"
          element={
            <ProtectedRoute>
              <Activity />
            </ProtectedRoute>
          }
        />

        <Route
          path="/announcements"
          element={
            <ProtectedRoute>
              <Announcements />
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
      <CookieConsent />
      <BackToTop />
    </Suspense>
  );
}