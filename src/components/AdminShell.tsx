import { ReactNode, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Button, Drawer, IconButton } from "@mui/material";
import CategoryIcon from "@mui/icons-material/Category";
import CloseIcon from "@mui/icons-material/Close";
import DashboardIcon from "@mui/icons-material/Dashboard";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import LogoutIcon from "@mui/icons-material/Logout";
import MenuIcon from "@mui/icons-material/Menu";
import PeopleIcon from "@mui/icons-material/People";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SavingsIcon from "@mui/icons-material/Savings";
import { BRAND_LOGOS, BRAND_NAME } from "../config/branding";
import { useAuth } from "../context/AuthContext";
import "../styles/Admin.scss";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: <DashboardIcon />, end: true },
  { to: "/admin/productos", label: "Productos", icon: <Inventory2Icon /> },
  { to: "/admin/categorias", label: "Categorías", icon: <CategoryIcon /> },
  { to: "/admin/ventas", label: "Ventas", icon: <PointOfSaleIcon /> },
  { to: "/admin/clientes", label: "Clientes / Cuenta Corriente", icon: <PeopleIcon /> },
  { to: "/admin/movimientos", label: "Movimientos", icon: <ReceiptLongIcon /> },
  { to: "/admin/finanzas", label: "Ingresos y Egresos", icon: <SavingsIcon /> }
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
        <div className="admin-sidebar__brand-row">
          <img src={BRAND_LOGOS.sidebar} alt={BRAND_NAME} />
          <IconButton onClick={() => setDrawerOpen(false)} aria-label="Cerrar menu admin" size="small">
            <CloseIcon />
          </IconButton>
        </div>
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
      <header className="admin-topbar">
        <IconButton onClick={() => setDrawerOpen((current) => !current)} aria-label="Abrir o cerrar menu admin">
          <MenuIcon />
        </IconButton>
        <img src={BRAND_LOGOS.icon} alt={BRAND_NAME} />
        <span>Admin</span>
      </header>

      <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)} slotProps={{ paper: { className: "admin-drawer" } }}>
        {sidebar}
      </Drawer>

      <main className="admin-main">{children}</main>
    </div>
  );
}
