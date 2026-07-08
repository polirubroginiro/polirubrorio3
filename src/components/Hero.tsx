import { Box, Button, Chip, Container, Stack, Typography } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import StorefrontIcon from "@mui/icons-material/Storefront";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { BRAND_LOGOS } from "../config/branding";
import type { BusinessSettings } from "../types";
import { PUBLIC_WHATSAPP_MESSAGE, PUBLIC_WHATSAPP_PHONE, whatsappLink } from "../utils/format";
import "../styles/Hero.scss";

const benefits = [
  { label: "Atención personalizada", icon: <SupportAgentIcon /> },
  { label: "Envíos a domicilio", icon: <LocalShippingIcon /> },
  { label: "Mejores precios", icon: <LocalOfferIcon /> }
];

export default function Hero({ settings }: { settings: BusinessSettings }) {
  const whatsappHref = whatsappLink(PUBLIC_WHATSAPP_PHONE, PUBLIC_WHATSAPP_MESSAGE);

  return (
    <Box component="section" className="hero">
      <Container maxWidth="xl" className="hero__container">
        <Stack className="hero__content">
          <Stack className="hero__copy">
            <img className="hero__brand-mark" src={BRAND_LOGOS.hero} alt={settings.businessName} />
            <Chip
              className="hero__badge"
              icon={<AutoAwesomeIcon />}
              label="Variedad, buenos precios y atención personalizada"
            />
            <Typography variant="h1">
              Todo lo que necesitás,
              <span>en un solo lugar</span>
            </Typography>
            <Typography className="hero__subtitle">
              Artículos para el hogar, bazar, limpieza, juguetes y más. Calidad, confianza y las mejores ofertas te esperan.
            </Typography>
            <Stack className="hero__actions" direction="row">
              <Button href="#catalogo" variant="contained" size="large" startIcon={<StorefrontIcon />}>
                Ver catálogo
              </Button>
              <Button
                component="a"
                href={whatsappHref}
                target="_blank"
                variant="outlined"
                size="large"
                startIcon={<WhatsAppIcon />}
              >
                Consultar
              </Button>
            </Stack>
            <Stack className="hero__benefits">
              {benefits.map((benefit) => (
                <div key={benefit.label}>
                  {benefit.icon}
                  <span>{benefit.label}</span>
                </div>
              ))}
            </Stack>
          </Stack>

          <Box className="hero__visual">
            <span className="hero__spark hero__spark--one">✦</span>
            <span className="hero__spark hero__spark--two">✧</span>
            <div className="hero__image-shell">
              <img src="/hero-polirubro-ecommerce.png" alt="Productos de limpieza, hogar y bazar en tonos rosados" />
            </div>
            <div className="hero__offer-card">
              <LocalOfferIcon />
              <div>
                <strong>Ofertas todos los días</strong>
                <span>Consultá novedades por WhatsApp</span>
              </div>
            </div>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
