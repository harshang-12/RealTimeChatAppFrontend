import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { LoadingScreen } from "@/components/common/LoadingScreen";
import { AppLayout } from "@/layouts/AppLayout";
import { LoginPage } from "@/features/auth/LoginPage";
import { RegisterPage } from "@/features/auth/RegisterPage";

export default function App() {
  const { token, loading, theme } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <Router>
        <Routes>
          <Route
            path="/"
            element={<Navigate to={token ? "/app/chat" : "/login"} replace />}
          />
          <Route
            path="/login"
            element={token ? <Navigate to="/app/chat" replace /> : <LoginPage />}
          />
          <Route
            path="/register"
            element={token ? <Navigate to="/app/chat" replace /> : <RegisterPage />}
          />
          <Route
            path="/app/*"
            element={token ? <AppLayout /> : <Navigate to="/login" replace />}
          />
          <Route
            path="*"
            element={<Navigate to={token ? "/app/chat" : "/login"} replace />}
          />
        </Routes>
      </Router>

      <Toaster
        position="top-right"
        theme={theme}
        richColors
        closeButton
      />
    </>
  );
}
