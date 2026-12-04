import { Navigate, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "./AuthContext";
import AuthPage from "./pages/AuthPage";
import DashboardPage from "./pages/DashboardPage";
import AcademicsPage from "./pages/AcademicsPage";

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, token } = useAuth();
  return user && token ? children : <Navigate to="/login" replace />;
}

export default function App() {
  const { user, token } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user && token ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/academics" element={<ProtectedRoute><AcademicsPage /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to={user && token ? "/dashboard" : "/login"} replace />} />
    </Routes>
  );
}
