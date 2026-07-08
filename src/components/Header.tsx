import { useState } from "react";
import { Button, Container, Drawer, IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import MenuIcon from "@mui/icons-material/Menu";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link } from "react-router-dom";
import { BRAND_LOGOS } from "../config/branding";
import { useStore } from "../context/StoreContext";
import { PUBLIC_WHATSAPP_MESSAGE, PUBLIC_WHATSAPP_PHONE, whatsappLink } from "../utils/format";
import "../styles/Header.scss";

export default function Header() {
  const { settings } = useStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const whatsappHref = whatsappLink(PUBLIC_WHATSAPP_PHONE, PUBLIC_WHATSAPP_MESSAGE);

  const closeDrawer = () => setDrawerOpen(false);

  return (
    <header className="site-header">
      <Container maxWidth="xl" className="site-header__content">
        <Link to="/" className="site-header__brand" aria-label="Ir al inicio">
          <img src={BRAND_LOGOS.navbar} alt={settings.businessName} />
        </Link>

        <nav className="site-header__nav">
          <a href="#catalogo">Productos</a>
          <a href="#categorias">Categorías</a>
          <a href="#ofertas">Ofertas</a>
          <a href="#contacto">Contacto</a>
        </nav>

        <div className="site-header__actions">
          <Button component="a" href={whatsappHref} target="_blank" variant="contained" startIcon={<WhatsAppIcon />}>
            Consultar
          </Button>
          <IconButton className="site-header__menu" onClick={() => setDrawerOpen(true)} aria-label="Abrir menu">
            <MenuIcon />
          </IconButton>
        </div>
      </Container>

      <Drawer anchor="right" open={drawerOpen} onClose={closeDrawer} slotProps={{ paper: { className: "site-drawer" } }}>
        <div className="site-drawer__top">
          <img src={BRAND_LOGOS.navbar} alt={settings.businessName} loading="lazy" />
          <IconButton onClick={closeDrawer} aria-label="Cerrar menu">
            <CloseIcon />
          </IconButton>
        </div>
        <nav className="site-drawer__nav">
          <a href="#catalogo" onClick={closeDrawer}>Productos</a>
          <a href="#categorias" onClick={closeDrawer}>Categorías</a>
          <a href="#ofertas" onClick={closeDrawer}>Ofertas</a>
          <a href="#sobre-nosotros" onClick={closeDrawer}>Sobre el polirubro</a>
          <a href="#contacto" onClick={closeDrawer}>Contacto</a>
        </nav>
        <div className="site-drawer__actions">
          <Button component="a" href={whatsappHref} target="_blank" variant="contained" startIcon={<WhatsAppIcon />} fullWidth>
            Consultar por WhatsApp
          </Button>
        </div>
      </Drawer>
    </header>
  );
}
