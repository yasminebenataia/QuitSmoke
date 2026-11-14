import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Home from "./pages/Home";
import AuthPage from "./pages/AuthPage";
import AppLayout from "./components/AppLayout";
import History from "./pages/History";
import Relatives from "./pages/Relatives";
import Following from "./pages/Following";
import Profile from "./pages/Profile";

function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return children;
}

function DashboardRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "addict" ? "/app/history" : "/app/following"} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<AuthPage key="login" mode="login" />} />
          <Route path="/register" element={<AuthPage key="register" mode="register" />} />
          <Route path="/dashboard" element={<DashboardRedirect />} />

          <Route path="/app" element={<Protected><AppLayout /></Protected>}>
            <Route path="profile" element={<Profile />} />
            <Route path="history" element={<Protected role="addict"><History /></Protected>} />
            <Route path="relatives" element={<Protected role="addict"><Relatives /></Protected>} />
            <Route path="following" element={<Protected role="relative"><Following /></Protected>} />
            <Route path="following/:addictId" element={<Protected role="relative"><History /></Protected>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}