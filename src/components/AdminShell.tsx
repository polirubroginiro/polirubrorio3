import { ReactNode, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button, Drawer, IconButton } from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import SavingsIcon from "@mui/icons-material/Savings";
import SettingsIcon from "@mui/icons-material/Settings";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useAuth } from "../context/AuthContext";
import "../styles/Admin.scss";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: <DashboardIcon />, end: true },
  { to: "/admin/productos", label: "Productos", icon: <Inventory2Icon /> },
  { to: "/admin/finanzas", label: "Ingresos / egresos", icon: <SavingsIcon /> },
  { to: "/admin/configuracion", label: "Configuracion", icon: <SettingsIcon /> },
  { to: "/", label: "Ver tienda", icon: <StorefrontIcon /> }
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const logout = async () => {
    await signOut();
    navigate("/login");
  };

  const sidebar = (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand">
        <img src="/logo-rocio.svg" alt="Polirubro Rocio" />
        <span>Panel administrador</span>
      </div>

      <nav>
        {navItems.map((item) => (
          <NavLink key={item.to} end={item.end} to={item.to} onClick={() => setDrawerOpen(false)}>
            {item.icon} {item.label}
          </NavLink>
        ))}
      </nav>

      <Button onClick={logout} startIcon={<LogoutIcon />} variant="outlined" fullWidth>
        Cerrar sesion
      </Button>
    </aside>
  );

  return (
    <div className="admin-layout">
      <div className="admin-desktop-sidebar">{sidebar}</div>

      <header className="admin-mobile-topbar">
        <img src="/logo-rocio.svg" alt="Polirubro Rocio" />
        <IconButton onClick={() => setDrawerOpen(true)} aria-label="Abrir menu admin">
          <MenuIcon />
        </IconButton>
      </header>

      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)} slotProps={{ paper: { className: "admin-mobile-drawer" } }}>
        {sidebar}
      </Drawer>

      <main className="admin-main">{children}</main>
    </div>
  );
}
