import { useState } from "react";
import { Button, Container, Drawer, IconButton } from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import CloseIcon from "@mui/icons-material/Close";
import InstagramIcon from "@mui/icons-material/Instagram";
import MenuIcon from "@mui/icons-material/Menu";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { whatsappLink } from "../utils/format";
import "../styles/Header.scss";

export default function Header() {
  const { settings } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const instagram = settings.instagram.replace("@", "");
  const whatsappHref = whatsappLink(settings.whatsapp, "Hola, quiero consultar por productos del polirubro.");

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <header className="site-header">
      <Container maxWidth="xl" className="site-header__content">
        <Link to="/" className="site-header__brand" aria-label="Ir al inicio">
          <img src="/logo-rocio.svg" alt={settings.businessName} />
        </Link>

        <nav className="site-header__nav">
          <a href="#productos">Productos</a>
          <a href="#categorias">Categorias</a>
          <a href="#contacto">Contacto</a>
        </nav>

        <div className="site-header__actions">
          {instagram && (
            <IconButton component="a" href={`https://instagram.com/${instagram}`} target="_blank" aria-label="Instagram">
              <InstagramIcon />
            </IconButton>
          )}
          <Button component="a" href={whatsappHref} target="_blank" variant="contained" startIcon={<WhatsAppIcon />}>
            Consultar
          </Button>
          <IconButton component={Link} to="/login" aria-label="Panel admin" className="site-header__admin">
            <AdminPanelSettingsIcon />
          </IconButton>
          <IconButton className="site-header__menu" onClick={() => setDrawerOpen(true)} aria-label="Abrir menu">
            <MenuIcon />
          </IconButton>
        </div>
      </Container>

      <Drawer anchor="right" open={drawerOpen} onClose={closeDrawer} slotProps={{ paper: { className: "site-drawer" } }}>
        <div className="site-drawer__top">
          <img src="/logo-rocio.svg" alt={settings.businessName} />
          <IconButton onClick={closeDrawer} aria-label="Cerrar menu">
            <CloseIcon />
          </IconButton>
        </div>
        <nav className="site-drawer__nav">
          <a href="#productos" onClick={closeDrawer}>Productos</a>
          <a href="#categorias" onClick={closeDrawer}>Categorias</a>
          <a href="#sobre-nosotros" onClick={closeDrawer}>Sobre el polirubro</a>
          <a href="#contacto" onClick={closeDrawer}>Contacto</a>
          <Link to="/login" onClick={closeDrawer}>Panel admin</Link>
        </nav>
        <div className="site-drawer__actions">
          <Button component="a" href={whatsappHref} target="_blank" variant="contained" startIcon={<WhatsAppIcon />} fullWidth>
            Consultar por WhatsApp
          </Button>
          {instagram && (
            <Button component="a" href={`https://instagram.com/${instagram}`} target="_blank" variant="outlined" startIcon={<InstagramIcon />} fullWidth>
              Instagram
            </Button>
          )}
        </div>
      </Drawer>
    </header>
  );
}
