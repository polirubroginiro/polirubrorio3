import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Pagination,
  Paper,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import StorefrontIcon from "@mui/icons-material/Storefront";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import Header from "../components/Header";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import { useStore } from "../context/StoreContext";
import { whatsappLink } from "../utils/format";
import "../styles/Home.scss";

export default function Home() {
  const { visibleProducts, categories, settings, isLoading } = useStore();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.down("md"));
  const [activeCategory, setActiveCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const productsPerPage = isMobile ? 4 : isTablet ? 6 : 9;
  const categoryPills = useMemo(() => ["Todos", ...categories.map((category) => category.name)], [categories]);

  const filteredProducts = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return visibleProducts.filter((product) => {
      const matchesCategory = activeCategory === "Todos" || product.categoryName === activeCategory;
      const matchesSearch =
        !normalizedSearch ||
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch) ||
        product.categoryName.toLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, search, visibleProducts]);

  const orderedProducts = useMemo(
    () => [...filteredProducts].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured)),
    [filteredProducts]
  );
  const pageCount = Math.max(1, Math.ceil(orderedProducts.length / productsPerPage));
  const visiblePageProducts = orderedProducts.slice((page - 1) * productsPerPage, page * productsPerPage);
  const featuredCount = visibleProducts.filter((product) => product.isFeatured).length;

  useEffect(() => {
    setPage(1);
  }, [activeCategory, search, productsPerPage]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <Box className="public-page">
      <Header />

      <Box component="section" className="landing-hero">
        <Container maxWidth="xl">
          <Stack className="landing-hero__grid">
            <Stack className="landing-hero__copy">
              <Chip label={settings.slogan || "Catalogo online"} className="landing-hero__chip" />
              <Typography variant="h1">{settings.heroTitle}</Typography>
              <Typography>{settings.heroSubtitle}</Typography>
              <Stack className="landing-hero__actions">
                <Button href="#catalogo" variant="contained" size="large" startIcon={<StorefrontIcon />}>
                  Ver catalogo
                </Button>
                <Button
                  component="a"
                  href={whatsappLink(settings.whatsapp, "Hola, quiero consultar por productos del polirubro.")}
                  target="_blank"
                  variant="outlined"
                  size="large"
                  startIcon={<WhatsAppIcon />}
                >
                  Consultar
                </Button>
              </Stack>
            </Stack>

            <Paper className="landing-hero__panel">
              <Stack className="landing-hero__metric">
                <strong>{visibleProducts.length}</strong>
                <span>productos</span>
              </Stack>
              <Stack className="landing-hero__metric">
                <strong>{categories.length}</strong>
                <span>categorias</span>
              </Stack>
              <Stack className="landing-hero__metric">
                <strong>{featuredCount}</strong>
                <span>destacados</span>
              </Stack>
            </Paper>
          </Stack>
        </Container>
      </Box>

      <Box component="section" id="catalogo" className="catalog-section">
        <Container maxWidth="xl">
          <Stack className="catalog-shell">
            <Stack className="catalog-heading">
              <Box>
                <span>Catalogo</span>
                <Typography variant="h2">Productos para consultar</Typography>
              </Box>
              <TextField
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar producto..."
                fullWidth
                slotProps={{ input: { startAdornment: <SearchIcon className="products__search-icon" /> } }}
              />
            </Stack>

            <Stack className="catalog-filters" direction="row">
              {categoryPills.map((category) => (
                <Button
                  key={category}
                  variant={activeCategory === category ? "contained" : "outlined"}
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </Button>
              ))}
            </Stack>

            {isLoading ? (
              <Stack className="catalog-empty">
                <CircularProgress />
                <Typography>Cargando catalogo...</Typography>
              </Stack>
            ) : visiblePageProducts.length > 0 ? (
              <>
                <Box className="catalog-grid">
                  {visiblePageProducts.map((product) => (
                    <ProductCard key={product.id} product={product} settings={settings} />
                  ))}
                </Box>
                {pageCount > 1 && (
                  <Stack sx={{ alignItems: "center" }}>
                    <Pagination
                      count={pageCount}
                      page={page}
                      onChange={(_event, value) => setPage(value)}
                      color="primary"
                      size={isMobile ? "small" : "medium"}
                    />
                  </Stack>
                )}
              </>
            ) : (
              <Stack className="catalog-empty">
                <Typography variant="h3">No encontramos productos.</Typography>
                <Typography>Proba con otra categoria o escribinos por WhatsApp.</Typography>
              </Stack>
            )}
          </Stack>
        </Container>
      </Box>

      <Box component="section" id="sobre-nosotros" className="about-clean">
        <Container maxWidth="lg">
          <Typography variant="overline">Sobre el polirubro</Typography>
          <Typography variant="h2">{settings.businessName}</Typography>
          <Typography>{settings.aboutText}</Typography>
        </Container>
      </Box>

      <Footer />
    </Box>
  );
}
