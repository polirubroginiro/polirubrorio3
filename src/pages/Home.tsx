import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  Pagination,
  Stack,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from "@mui/material";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import SearchIcon from "@mui/icons-material/Search";
import Header from "../components/Header";
import Hero from "../components/Hero";
import CategoryShowcase from "../components/CategoryShowcase";
import EmptyState from "../components/EmptyState";
import ProductCard from "../components/ProductCard";
import Footer from "../components/Footer";
import { useStore } from "../context/StoreContext";
import { PUBLIC_WHATSAPP_MESSAGE, PUBLIC_WHATSAPP_PHONE, whatsappLink } from "../utils/format";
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
  const hasSearch = search.trim().length > 0;
  const emptyTitle = hasSearch ? "No encontramos productos con esa búsqueda" : "No hay productos disponibles todavía";
  const emptyDescription = hasSearch
    ? "Probá con otro nombre o consultanos por WhatsApp."
    : "Estamos preparando nuevos productos para esta categoría. Consultanos por WhatsApp y te ayudamos.";

  const openWhatsApp = () => {
    window.open(whatsappLink(PUBLIC_WHATSAPP_PHONE, PUBLIC_WHATSAPP_MESSAGE), "_blank", "noopener,noreferrer");
  };

  useEffect(() => {
    setPage(1);
  }, [activeCategory, search, productsPerPage]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return (
    <Box className="public-page">
      <Header />

      <Hero settings={settings} />
      <CategoryShowcase onSelectCategory={setActiveCategory} />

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
              <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                actionText="Consultar por WhatsApp"
                onAction={openWhatsApp}
                icon={<Inventory2Icon />}
              />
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
