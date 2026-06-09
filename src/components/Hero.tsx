import { Box, Button, Chip, Container } from "@mui/material";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import FavoriteIcon from "@mui/icons-material/Favorite";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import StorefrontIcon from "@mui/icons-material/Storefront";
import { useStore } from "../context/StoreContext";
import { whatsappLink } from "../utils/format";
import "../styles/Hero.scss";

export default function Hero() {
  const { settings, visibleProducts, categories } = useStore();
  const featuredCount = visibleProducts.filter((product) => product.isFeatured).length;

  return (
    <section className="hero">
      <Container maxWidth="xl" className="hero__container">
        <div className="hero__copy">
          <Chip icon={<FavoriteIcon />} label="Atencion personalizada" className="hero__chip" />
          <h1>{settings.heroTitle}</h1>
          <p>{settings.heroSubtitle}</p>

          <div className="hero__actions">
            <Button href="#productos" variant="contained" size="large" startIcon={<StorefrontIcon />}>
              Ver productos
            </Button>
            <Button
              component="a"
              href={whatsappLink(settings.whatsapp, "Hola, me ayudas a encontrar un producto?")}
              target="_blank"
              variant="outlined"
              size="large"
              startIcon={<WhatsAppIcon />}
            >
              Pedir ayuda
            </Button>
          </div>

          <div className="hero__stats">
            <div>
              <strong>{visibleProducts.length}+</strong>
              <span>productos cargados</span>
            </div>
            <div>
              <strong>{categories.length}</strong>
              <span>categorias</span>
            </div>
            <div>
              <strong>{featuredCount}</strong>
              <span>destacados</span>
            </div>
          </div>
        </div>

        <Box className="hero__visual">
          <span className="hero__glow hero__glow--one" />
          <span className="hero__glow hero__glow--two" />
          <div className="hero-card hero-card--main">
            <div className="hero-card__top">
              <AutoAwesomeIcon />
              <span>{settings.slogan}</span>
            </div>
            <h2>{settings.businessName}</h2>
            <p>En nuestro polirubro encontras variedad, buenos precios y asesoramiento para elegir mejor.</p>
            <div className="hero-card__list">
              {categories.slice(0, 5).map((category) => (
                <span key={category.id}>♡ {category.name}</span>
              ))}
            </div>
          </div>

          <div className="hero-card hero-card--small">
            <LocalOfferIcon />
            <div>
              <strong>Ofertas y novedades</strong>
              <span>Consulta por WhatsApp y te ayudamos.</span>
            </div>
          </div>
        </Box>
      </Container>
    </section>
  );
}
