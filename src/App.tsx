import { Navigate, Route, Routes } from "react-router-dom";
import { useEffect } from "react";
import { CircularProgress } from "@mui/material";
import Home from "./pages/Home";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminFinance from "./pages/admin/AdminFinance";
import AdminSales from "./pages/admin/AdminSales";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminMovements from "./pages/admin/AdminMovements";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminShell from "./components/AdminShell";
import { BRAND_LOGOS } from "./config/branding";
import { useAuth } from "./context/AuthContext";
import { useStore } from "./context/StoreContext";

function ProtectedAdmin() {
  const { session, isLoading } = useAuth();
  const { refreshStore } = useStore();

  useEffect(() => {
    if (session) void refreshStore(true);
  }, [refreshStore, session]);

  if (isLoading) return <AppLoading />;
  if (!session) return <Navigate to="/login" replace />;

  return (
    <AdminShell>
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="productos" element={<AdminProducts />} />
        <Route path="categorias" element={<AdminCategories />} />
        <Route path="ventas" element={<AdminSales />} />
        <Route path="clientes" element={<AdminCustomers />} />
        <Route path="movimientos" element={<AdminMovements />} />
        <Route path="finanzas" element={<AdminFinance />} />
        <Route path="configuracion" element={<AdminSettings />} />
      </Routes>
    </AdminShell>
  );
}

function AppLoading() {
  return (
    <main className="app-loading" aria-label="Cargando sistema">
      <img src={BRAND_LOGOS.loading} alt="Polirubro Rocio" />
      <CircularProgress size={32} />
    </main>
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
