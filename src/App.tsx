import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import Home from "./pages/Home";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminFinance from "./pages/admin/AdminFinance";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminShell from "./components/AdminShell";
import { useAuth } from "./context/AuthContext";
import { useStore } from "./context/StoreContext";

function ProtectedAdmin() {
  const { session, isLoading } = useAuth();
  const { refreshStore } = useStore();

  useEffect(() => {
    if (session) void refreshStore(true);
  }, [refreshStore, session]);

  if (isLoading) return null;
  if (!session) return <Navigate to="/login" replace />;

  return (
    <AdminShell>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="productos" element={<AdminProducts />} />
        <Route path="finanzas" element={<AdminFinance />} />
        <Route path="configuracion" element={<AdminSettings />} />
      </Routes>
    </AdminShell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<AdminLogin />} />
      <Route path="/admin/*" element={<ProtectedAdmin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
