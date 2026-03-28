import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuthStore } from './store/authStore';
import { useThemeStore } from './store/themeStore';
import { AnimatePresence } from 'framer-motion';
import { Helmet } from 'react-helmet-async';
import ToastContainer from './components/ToastContainer';
import ErrorBoundary from './components/ErrorBoundary';

// Base Pages
const Landing = lazy(() => import('./pages/Landing'));
const Dashboard = lazy(() => import('./pages/Dashboard'));

// Detail Pages
const Languages = lazy(() => import('./pages/Languages'));
const Courses = lazy(() => import('./pages/Courses'));
const CourseDetail = lazy(() => import('./pages/CourseDetail'));
const Roles = lazy(() => import('./pages/Roles'));
const RoleDetail = lazy(() => import('./pages/RoleDetail'));

// App Features
const Wizard = lazy(() => import('./pages/Wizard'));
const Chat = lazy(() => import('./pages/Chat'));
const Quiz = lazy(() => import('./pages/Quiz'));
const Analytics = lazy(() => import('./pages/Analytics'));

const LoadingSpinner = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

function App() {
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const initializeTheme = useThemeStore((s) => s.initializeTheme);

  useEffect(() => {
    initializeAuth();
    initializeTheme();
  }, [initializeAuth, initializeTheme]);

  return (
    <BrowserRouter>
      <Helmet>
        <title>Career Blueprint - AI-Powered Learning Paths</title>
        <meta name="description" content="Generate personalized, day-by-day learning schedules with AI." />
      </Helmet>
      
      <ErrorBoundary>
        <Suspense fallback={<LoadingSpinner />}>
          <AnimatePresence mode="wait">
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/languages" element={<Languages />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/courses/:slug" element={<CourseDetail />} />
                <Route path="/roles" element={<Roles />} />
                <Route path="/roles/:slug" element={<RoleDetail />} />
                <Route path="/analytics" element={<Analytics />} />

                {/* Protected Routes */}
                <Route element={<ProtectedRoute />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/wizard" element={<Wizard />} />
                  <Route path="/chat" element={<Chat />} />
                  <Route path="/quiz" element={<Quiz />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </AnimatePresence>
        </Suspense>
      </ErrorBoundary>
      <ToastContainer />
    </BrowserRouter>
  );
}

export default App;
