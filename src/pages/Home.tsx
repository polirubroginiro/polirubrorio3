import { useMemo, useState } from "react";
import { Alert, Button, CircularProgress, Container, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import Header from "../components/Header";
import Hero from "../components/Hero";
import ProductCard from "../components/ProductCard";
import SectionTitle from "../components/SectionTitle";
import Footer from "../components/Footer";
import { useStore } from "../context/StoreContext";
import "../styles/Home.scss";

export default function Home() {
  const { visibleProducts, categories, settings, isLoading, error } = useStore();
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [search, setSearch] = useState("");

  const categoryPills = useMemo(() => ["Todos", ...categories.map((category) => category.name)], [categories]);

  const filteredProducts = useMemo(() => {
    return visibleProducts.filter((product) => {
      const matchesCategory = activeCategory === "Todos" || product.categoryName === activeCategory;
      const normalizedSearch = search.trim().toLowerCase();
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch) ||
        product.categoryName.toLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search, visibleProducts]);

  const featuredProducts = filteredProducts.filter((product) => product.isFeatured);
  const regularProducts = filteredProducts.filter((product) => !product.isFeatured);
  const orderedProducts = [...featuredProducts, ...regularProducts];

  return (
    <div className="public-page">
      <Header />
      <Hero />

      {error && (
        <Container maxWidth="xl" className="status-container">
          <Alert severity="info">{error}</Alert>
        </Container>
      )}

      <section className="categories" id="categorias">
        <Container maxWidth="xl">
          <SectionTitle
            eyebrow="Catalogo"
            title="Busca por categoria"
            text="Elegi lo que necesitas y consulta por WhatsApp. Sin carrito, sin vueltas."
          />
          <div className="categories__pills">
            {categoryPills.map((category) => (
              <Button
                key={category}
                variant={activeCategory === category ? "contained" : "outlined"}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </Button>
            ))}
          </div>
        </Container>
      </section>

      <section className="products" id="productos">
        <Container maxWidth="xl">
          <div className="products__top">
            <SectionTitle
              eyebrow="Productos"
              title="Variedad para todos los dias"
              text="Precios visibles y boton directo para consultar disponibilidad."
            />
            <TextField
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar producto..."
              slotProps={{ input: { startAdornment: <SearchIcon className="products__search-icon" /> } }}
              className="products__search"
            />
          </div>

          {isLoading ? (
            <div className="products__empty">
              <CircularProgress />
              <p>Cargando catalogo...</p>
            </div>
          ) : orderedProducts.length > 0 ? (
            <div className="products__grid">
              {orderedProducts.map((product) => (
                <ProductCard key={product.id} product={product} settings={settings} />
              ))}
            </div>
          ) : (
            <div className="products__empty">
              <h3>No encontramos productos con esa busqueda.</h3>
              <p>Proba con otra palabra o consultanos por WhatsApp.</p>
            </div>
          )}
        </Container>
      </section>

      <section className="about-section" id="sobre-nosotros">
        <Container maxWidth="xl" className="about-section__content">
          <SectionTitle eyebrow="Sobre el polirubro" title={settings.businessName} text={settings.aboutText} />
        </Container>
      </section>

      <section className="trust-band">
        <Container maxWidth="xl" className="trust-band__content">
          <div>
            <strong>No sabes cual elegir?</strong>
            <span>Te ayudamos a encontrar el producto ideal para tu casa, regalo o necesidad del dia.</span>
          </div>
          <Button variant="contained" href="#contacto">
            Consultar contacto
          </Button>
        </Container>
      </section>

      <Footer />
    </div>
  );
}
