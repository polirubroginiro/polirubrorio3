import { ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import SavingsIcon from "@mui/icons-material/Savings";
import SettingsIcon from "@mui/icons-material/Settings";
import LogoutIcon from "@mui/icons-material/Logout";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useAuth } from "../context/AuthContext";
import "../styles/Admin.scss";

export default function AdminShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { signOut } = useAuth();

  const logout = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <img src="/logo-rocio.svg" alt="Polirubro Rocio" />
          <span>Panel administrador</span>
        </div>

        <nav>
          <NavLink end to="/admin">
            <DashboardIcon /> Dashboard
          </NavLink>
          <NavLink to="/admin/productos">
            <Inventory2Icon /> Productos
          </NavLink>
          <NavLink to="/admin/finanzas">
            <SavingsIcon /> Ingresos / egresos
          </NavLink>
          <NavLink to="/admin/configuracion">
            <SettingsIcon /> Configuracion
          </NavLink>
          <NavLink to="/">
            <StorefrontIcon /> Ver tienda
          </NavLink>
        </nav>

        <Button onClick={logout} startIcon={<LogoutIcon />} variant="outlined" fullWidth>
          Cerrar sesion
        </Button>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
