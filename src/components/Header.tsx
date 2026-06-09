import { Button, Container, IconButton } from "@mui/material";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import InstagramIcon from "@mui/icons-material/Instagram";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { whatsappLink } from "../utils/format";
import "../styles/Header.scss";

export default function Header() {
  const { settings } = useStore();
  const instagram = settings.instagram.replace("@", "");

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
          <Button
            component="a"
            href={whatsappLink(settings.whatsapp, "Hola, quiero consultar por productos del polirubro.")}
            target="_blank"
            variant="contained"
            startIcon={<WhatsAppIcon />}
          >
            Consultar
          </Button>
          <IconButton component={Link} to="/login" aria-label="Panel admin" className="site-header__admin">
            <AdminPanelSettingsIcon />
          </IconButton>
        </div>
      </Container>
    </header>
  );
}
