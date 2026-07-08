import { Container } from "@mui/material";
import InstagramIcon from "@mui/icons-material/Instagram";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import { BRAND_LOGOS } from "../config/branding";
import { useStore } from "../context/StoreContext";
import { PUBLIC_WHATSAPP_MESSAGE, PUBLIC_WHATSAPP_PHONE, whatsappLink } from "../utils/format";
import "../styles/Footer.scss";

export default function Footer() {
  const { settings } = useStore();
  const instagram = settings.instagram.replace("@", "");

  return (
    <footer className="footer" id="contacto">
      <Container maxWidth="xl" className="footer__grid">
        <div>
          <img src={BRAND_LOGOS.footer} alt={settings.businessName} loading="lazy" />
          <p>{settings.heroSubtitle}</p>
        </div>
        <div>
          <h3>Contacto</h3>
          <a href={whatsappLink(PUBLIC_WHATSAPP_PHONE, PUBLIC_WHATSAPP_MESSAGE)} target="_blank">
            <WhatsAppIcon /> WhatsApp {PUBLIC_WHATSAPP_PHONE}
          </a>
          {instagram && (
            <a href={`https://instagram.com/${instagram}`} target="_blank">
              <InstagramIcon /> @{instagram}
            </a>
          )}
        </div>
        <div>
          <h3>Ubicacion y horarios</h3>
          <p>
            <LocationOnIcon /> {settings.address}
          </p>
          <p>
            <AccessTimeIcon /> {settings.openingHours}
          </p>
        </div>
      </Container>
      <div className="footer__bottom">© {new Date().getFullYear()} {settings.businessName}. Catalogo online.</div>
    </footer>
  );
}
