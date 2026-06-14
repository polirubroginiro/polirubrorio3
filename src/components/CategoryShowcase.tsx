import { Box, Container, Typography } from "@mui/material";
import AutoStoriesIcon from "@mui/icons-material/AutoStories";
import CelebrationIcon from "@mui/icons-material/Celebration";
import CleaningServicesIcon from "@mui/icons-material/CleaningServices";
import HomeIcon from "@mui/icons-material/Home";
import KitchenIcon from "@mui/icons-material/Kitchen";
import LocalOfferIcon from "@mui/icons-material/LocalOffer";
import "../styles/CategoryShowcase.scss";

const categoryCards = [
  { name: "Hogar", icon: <HomeIcon />, tone: "home" },
  { name: "Bazar", icon: <KitchenIcon />, tone: "bazar" },
  { name: "Limpieza", icon: <CleaningServicesIcon />, tone: "clean" },
  { name: "Juguetes", icon: <CelebrationIcon />, tone: "toys" },
  { name: "Blanquería", icon: <AutoStoriesIcon />, tone: "linen" },
  { name: "Ofertas", icon: <LocalOfferIcon />, tone: "offers" }
];

type CategoryShowcaseProps = {
  onSelectCategory: (category: string) => void;
};

export default function CategoryShowcase({ onSelectCategory }: CategoryShowcaseProps) {
  const selectCategory = (category: string) => {
    onSelectCategory(category);
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Box component="section" id="categorias" className="category-showcase">
      <Container maxWidth="xl">
        <div className="category-showcase__heading">
          <span>Categorías</span>
          <Typography variant="h2">Explorá por categorías</Typography>
        </div>
        <div className="category-showcase__grid">
          {categoryCards.map((category) => (
            <button
              key={category.name}
              id={category.name === "Ofertas" ? "ofertas" : undefined}
              type="button"
              className={`category-showcase__card category-showcase__card--${category.tone}`}
              onClick={() => selectCategory(category.name)}
            >
              <span className="category-showcase__icon">{category.icon}</span>
              <strong>{category.name}</strong>
            </button>
          ))}
        </div>
      </Container>
    </Box>
  );
}
