import { Button, Chip } from "@mui/material";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { Product, StoreSettings } from "../types";
import { formatCurrency, stockStatusLabel, whatsappLink } from "../utils/format";
import "../styles/ProductCard.scss";

export default function ProductCard({ product, settings }: { product: Product; settings: StoreSettings }) {
  const message = `Hola, quiero consultar por este producto: ${product.name}`;

  return (
    <article className="product-card">
      <div className="product-card__image">
        {product.imageUrl ? (
          <img src={product.imageUrl} alt={product.name} />
        ) : (
          <div className="product-card__placeholder">PR</div>
        )}
        <Chip label={stockStatusLabel(product.stockStatus)} className="product-card__badge" />
      </div>

      <div className="product-card__body">
        <span className="product-card__category">{product.categoryName}</span>
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="product-card__footer">
          <strong>{formatCurrency(product.price)}</strong>
          <Button
            component="a"
            href={whatsappLink(settings.whatsapp, message)}
            target="_blank"
            size="small"
            variant="contained"
            startIcon={<WhatsAppIcon />}
            disabled={product.stockStatus === "out_of_stock"}
          >
            Consultar
          </Button>
        </div>
      </div>
    </article>
  );
}
