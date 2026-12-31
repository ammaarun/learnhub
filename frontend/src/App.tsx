import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './lib/theme';
import { AuthProvider } from './lib/auth';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { CoursesPage } from './pages/CoursesPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { CoursePlayerPage } from './pages/learn/CoursePlayerPage';
import { QuizPlayerPage } from './pages/quiz/QuizPlayerPage';
import { QuizResultPage } from './pages/quiz/QuizResultPage';
import { QuizHistoryPage } from './pages/quiz/QuizHistoryPage';
import { AboutPage } from './pages/AboutPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ProfilePage } from './pages/auth/ProfilePage';
import { StudentDashboardPage } from './pages/dashboard/StudentDashboardPage';
import { InstructorDashboardPage } from './pages/dashboard/InstructorDashboardPage';
import { AdminDashboardPage } from './pages/dashboard/AdminDashboardPage';
import { QuizBuilderPage } from './pages/instructor/QuizBuilderPage';
import { CertificatesListPage } from './pages/certificates/CertificatesListPage';
import { CertificateViewPage } from './pages/certificates/CertificateViewPage';
import { VerifyCertificatePage } from './pages/certificates/VerifyCertificatePage';

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 transition-colors duration-200 dark:bg-slate-950 dark:text-slate-100">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/courses" element={<CoursesPage />} />
                <Route path="/courses/:slug" element={<CourseDetailPage />} />
                <Route
                  path="/learn/:courseId"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <CoursePlayerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quizzes/:quizId/take"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <QuizPlayerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/quizzes/:quizId/history"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <QuizHistoryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/attempts/:attemptId"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <QuizResultPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/student"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <StudentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/instructor"
                  element={
                    <ProtectedRoute allowedRoles={['INSTRUCTOR', 'ADMIN']}>
                      <InstructorDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/instructor/courses/:courseId/quizzes"
                  element={
                    <ProtectedRoute allowedRoles={['INSTRUCTOR', 'ADMIN']}>
                      <QuizBuilderPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/certificates"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <CertificatesListPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/certificates/:certificateId"
                  element={
                    <ProtectedRoute allowedRoles={['STUDENT', 'INSTRUCTOR', 'ADMIN']}>
                      <CertificateViewPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/verify" element={<VerifyCertificatePage />} />
                <Route path="/verify/:code" element={<VerifyCertificatePage />} />
                <Route
                  path="/dashboard/admin"
                  element={
                    <ProtectedRoute allowedRoles={['ADMIN']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<LandingPage />} />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
