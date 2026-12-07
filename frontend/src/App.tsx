import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./AuthContext";
import AuthPage from "./pages/AuthPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DashboardPage from "./pages/DashboardPage";
import AcademicsPage from "./pages/AcademicsPage";
import InterestOnboardingPage from "./pages/InterestOnboardingPage";
import "./pages/landing.css";

const LandingPage = lazy(() => import("./pages/LandingPage"));

function ProtectedRoute({ children, allowIncompleteInterests = false }: { children: ReactNode; allowIncompleteInterests?: boolean }) {
  const { user, token } = useAuth();
  if (!user || !token) return <Navigate to="/login" replace />;
  if (!allowIncompleteInterests && user.interestsOnboarded === false) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}

export default function App() {
  const { user, token } = useAuth();
  return (
    <Routes>
      <Route
        path="/"
        element={user && token
          ? <Navigate to={user.interestsOnboarded === false ? "/onboarding" : "/dashboard"} replace />
          : <Suspense fallback={<LandingFallback />}><LandingPage /></Suspense>}
      />
      <Route path="/login" element={user && token ? <Navigate to={user.interestsOnboarded === false ? "/onboarding" : "/dashboard"} replace /> : <AuthPage />} />
      <Route path="/signup" element={user && token ? <Navigate to={user.interestsOnboarded === false ? "/onboarding" : "/dashboard"} replace /> : <AuthPage initialMode="signup" />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/onboarding" element={<ProtectedRoute allowIncompleteInterests><InterestOnboardingPage /></ProtectedRoute>} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/explore" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/mix" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/collections" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/companion" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/create" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/members/:id" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/messages" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/search" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/posts/:id" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/academics" element={<ProtectedRoute><AcademicsPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={user && token ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}

function LandingFallback() {
  return <main className="vyora-landing-loading"><span>VYORA</span></main>;
}
