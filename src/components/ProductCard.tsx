import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Chip, Dialog, IconButton } from "@mui/material";
import ChevronLeftIcon from "@mui/icons-material/ChevronLeft";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import CloseIcon from "@mui/icons-material/Close";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import type { Product } from "../types";
import {
  formatCurrency,
  PUBLIC_WHATSAPP_MESSAGE,
  PUBLIC_WHATSAPP_PHONE,
  stockStatusLabel,
  whatsappLink
} from "../utils/format";
import "../styles/ProductCard.scss";

export default function ProductCard({ product }: { product: Product }) {
  const message = PUBLIC_WHATSAPP_MESSAGE;
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const galleryImages = useMemo(
    () =>
      (product.images.length > 0 ? product.images.map((image) => image.imageUrl) : product.imageUrl ? [product.imageUrl] : [])
        .map((image) => image.trim())
        .filter((image) => image && !image.startsWith("blob:"))
        .filter((image, index, images) => images.indexOf(image) === index)
        .slice(0, 5),
    [product.imageUrl, product.images]
  );
  const [selectedImage, setSelectedImage] = useState("");
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const availableImages = useMemo(
    () => galleryImages.filter((image) => !failedImages.includes(image)),
    [failedImages, galleryImages]
  );
  const selectedIndex = Math.max(0, availableImages.indexOf(selectedImage));
  const canShowImage = selectedImage.length > 0 && !failedImages.includes(selectedImage);
  const hasGallery = availableImages.length > 1;

  useEffect(() => {
    const firstImage = galleryImages[0] ?? "";
    console.log("Producto imagen:", firstImage);
    setSelectedImage(firstImage);
    setFailedImages([]);
    setLightboxOpen(false);
  }, [galleryImages]);

  useEffect(() => {
    if (!selectedImage && availableImages.length > 0) {
      setSelectedImage(availableImages[0]);
      return;
    }

    if (selectedImage && failedImages.includes(selectedImage)) {
      setSelectedImage(availableImages[0] ?? "");
    }
  }, [availableImages, failedImages, selectedImage]);

  useEffect(() => {
    const selectedThumb = galleryRef.current?.querySelector<HTMLElement>("[data-active='true']");
    selectedThumb?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [selectedImage]);

  const markImageAsFailed = (image: string) => {
    setFailedImages((current) => (current.includes(image) ? current : [...current, image]));
  };

  const selectImage = (image: string) => {
    setSelectedImage(image);
  };

  const showPreviousImage = () => {
    if (!hasGallery) return;
    const nextIndex = selectedIndex <= 0 ? availableImages.length - 1 : selectedIndex - 1;
    selectImage(availableImages[nextIndex]);
  };

  const showNextImage = () => {
    if (!hasGallery) return;
    const nextIndex = selectedIndex >= availableImages.length - 1 ? 0 : selectedIndex + 1;
    selectImage(availableImages[nextIndex]);
  };

  return (
    <article className="product-card">
      <div className="product-card__image">
        {canShowImage ? (
          <button className="product-card__main-image" type="button" onClick={() => setLightboxOpen(true)} aria-label={`Abrir imagen de ${product.name}`}>
            <img key={selectedImage} src={selectedImage} alt={product.name} onError={() => markImageAsFailed(selectedImage)} />
          </button>
        ) : (
          <div className="product-card__placeholder">PR</div>
        )}
        {hasGallery && (
          <>
            <IconButton className="product-card__arrow product-card__arrow--left" onClick={showPreviousImage} aria-label="Imagen anterior">
              <ChevronLeftIcon />
            </IconButton>
            <IconButton className="product-card__arrow product-card__arrow--right" onClick={showNextImage} aria-label="Imagen siguiente">
              <ChevronRightIcon />
            </IconButton>
          </>
        )}
        <Chip label={stockStatusLabel(product.stockStatus)} className="product-card__badge" />
      </div>

      <div className="product-card__body">
        <span className="product-card__category">{product.categoryName}</span>
        <h3>{product.name}</h3>
        {product.description && <p>{product.description}</p>}
        <span className={`product-card__stock ${product.stock === 0 ? "product-card__stock--empty" : ""}`}>
          {product.stock > 0 ? `Stock disponible: ${product.stock}` : "Sin stock"}
        </span>
        {hasGallery && (
          <div ref={galleryRef} className="product-card__gallery" aria-label={`Galeria de ${product.name}`}>
            {availableImages.map((image, index) => (
              <button
                key={`${image}-${index}`}
                type="button"
                className={image === selectedImage ? "product-card__thumb product-card__thumb--active" : "product-card__thumb"}
                data-active={image === selectedImage}
                onClick={() => selectImage(image)}
                aria-label={`Ver imagen ${index + 1} de ${product.name}`}
              >
                <img src={image} alt={`${product.name} ${index + 1}`} onError={() => markImageAsFailed(image)} />
              </button>
            ))}
          </div>
        )}
        <div className="product-card__footer">
          <strong>{formatCurrency(product.price)}</strong>
          <Button
            component="a"
            href={whatsappLink(PUBLIC_WHATSAPP_PHONE, message)}
            target="_blank"
            size="small"
            variant="contained"
            startIcon={<WhatsAppIcon />}
            disabled={product.stockStatus === "out_of_stock" || product.stock === 0}
          >
            Consultar
          </Button>
        </div>
      </div>

      <Dialog open={lightboxOpen && canShowImage} onClose={() => setLightboxOpen(false)} fullScreen className="product-lightbox">
        <IconButton className="product-lightbox__close" onClick={() => setLightboxOpen(false)} aria-label="Cerrar galeria">
          <CloseIcon />
        </IconButton>
        {hasGallery && (
          <IconButton className="product-lightbox__arrow product-lightbox__arrow--left" onClick={showPreviousImage} aria-label="Imagen anterior">
            <ChevronLeftIcon />
          </IconButton>
        )}
        <div className="product-lightbox__content">
          <img key={`lightbox-${selectedImage}`} src={selectedImage} alt={product.name} onError={() => markImageAsFailed(selectedImage)} />
          <span>{availableImages.length > 0 ? `${selectedIndex + 1} / ${availableImages.length}` : "0 / 0"}</span>
        </div>
        {hasGallery && (
          <IconButton className="product-lightbox__arrow product-lightbox__arrow--right" onClick={showNextImage} aria-label="Imagen siguiente">
            <ChevronRightIcon />
          </IconButton>
        )}
      </Dialog>
    </article>
  );
}
