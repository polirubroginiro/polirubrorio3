import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
  useTheme
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import StarIcon from "@mui/icons-material/Star";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import { BRAND_LOGOS } from "../../config/branding";
import type { Product, ProductForm, StockStatus } from "../../types";
import { useStore } from "../../context/StoreContext";
import { formatCurrency, stockStatusLabel } from "../../utils/format";
import {
  getStorageUploadErrorMessage,
  uploadProductImage,
  validateProductImage
} from "../../services/supabase/storageService";
import CustomPagination, { getPageCount, getPageItems } from "../../components/CustomPagination";
import "../../styles/AdminPages.scss";

const emptyProduct: ProductForm = {
  name: "",
  categoryId: "",
  price: 0,
  stock: 0,
  imageUrl: "",
  imageUrls: [],
  description: "",
  stockStatus: "in_stock",
  isFeatured: false,
  isVisible: true
};

type ProductImageDraft = {
  id: string;
  url: string;
  file?: File;
};

type ProductEditorForm = Omit<ProductForm, "price" | "stock"> & {
  price: string;
  stock: string;
};

const toEditorForm = (product: ProductForm): ProductEditorForm => ({
  ...product,
  price: String(product.price),
  stock: String(product.stock)
});

export default function AdminProducts() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const {
    products,
    categories,
    addProduct,
    updateProduct,
    deleteProduct,
    isLoading,
    error
  } = useStore();
  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductEditorForm>(toEditorForm(emptyProduct));
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [imageDrafts, setImageDrafts] = useState<ProductImageDraft[]>([]);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [productActionId, setProductActionId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const filteredProducts = useMemo(() => {
    const text = search.toLowerCase().trim();
    if (!text) return products;
    return products.filter((product) =>
      `${product.name} ${product.categoryName} ${product.description}`.toLowerCase().includes(text)
    );
  }, [products, search]);
  const pageCount = getPageCount(filteredProducts.length);
  const paginatedProducts = getPageItems(filteredProducts, page);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const toForm = (product: Product): ProductForm => ({
    name: product.name,
    categoryId: product.categoryId,
    price: product.price,
    stock: product.stock,
    imageUrl: product.imageUrl,
    imageUrls: product.images.length > 0 ? product.images.map((image) => image.imageUrl) : product.imageUrl ? [product.imageUrl] : [],
    description: product.description,
    stockStatus: product.stockStatus,
    isFeatured: product.isFeatured,
    isVisible: product.isVisible
  });

  const clearMessages = () => {
    setFormError("");
    setActionError("");
    setSuccess("");
  };

  const openCreate = () => {
    setEditingProduct(null);
    setForm(toEditorForm({ ...emptyProduct, categoryId: categories[0]?.id ?? "" }));
    setImageDrafts([]);
    clearMessages();
    setOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setForm(toEditorForm(toForm(product)));
    setImageDrafts(
      (product.images.length > 0 ? product.images.map((image) => image.imageUrl) : product.imageUrl ? [product.imageUrl] : [])
        .slice(0, 5)
        .map((url, index) => ({ id: `${product.id}-${index}`, url }))
    );
    clearMessages();
    setOpen(true);
  };

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    setFormError("");
    setSuccess("");

    if (files.length === 0) return;

    if (imageDrafts.length + files.length > 5) {
      setFormError("Podés cargar hasta 5 imágenes por producto.");
      return;
    }

    const invalidFile = files.find((file) => validateProductImage(file));
    if (invalidFile) {
      setFormError(validateProductImage(invalidFile) ?? "No se pudo subir una imagen.");
      return;
    }

    setImageDrafts((current) => [
      ...current,
      ...files.map((file) => ({
        id: crypto.randomUUID(),
        url: URL.createObjectURL(file),
        file
      }))
    ]);
  };

  const removeImageDraft = (imageId: string) => {
    setImageDrafts((current) => {
      const image = current.find((draft) => draft.id === imageId);
      if (image?.url.startsWith("blob:")) URL.revokeObjectURL(image.url);
      return current.filter((draft) => draft.id !== imageId);
    });
    setSuccess("Imagen eliminada correctamente.");
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError("");
    setActionError("");
    setSuccess("");

    if (isSaving) return;

    const parsedPrice = Number(form.price);
    const parsedStock = Number(form.stock);
    const normalizedForm = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      imageUrls: imageDrafts.length > 0 ? imageDrafts.map((image) => image.url) : form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      price: parsedPrice,
      stock: parsedStock
    };

    if (!normalizedForm.name) {
      setFormError("El producto necesita un nombre.");
      return;
    }

    if (!form.price.trim() || Number.isNaN(normalizedForm.price) || normalizedForm.price < 0) {
      setFormError("El precio debe ser un numero mayor o igual a cero.");
      return;
    }

    if (!form.stock.trim() || !Number.isInteger(normalizedForm.stock) || normalizedForm.stock < 0) {
      setFormError("El stock debe ser un numero entero mayor o igual a cero.");
      return;
    }

    if (!normalizedForm.categoryId) {
      setFormError("Elegí una categoría.");
      return;
    }

    if (normalizedForm.imageUrl.startsWith("blob:") || imageDrafts.some((image) => image.url.startsWith("blob:") && !image.file)) {
      setFormError("La imagen seleccionada todavía no fue subida. Volvé a seleccionarla para subirla a Supabase.");
      return;
    }

    try {
      setIsSaving(true);
      let imageMessage = "";
      let productToSave = normalizedForm;

      if (imageDrafts.some((image) => image.file)) {
        setIsUploadingImage(true);
        const uploadedUrls: string[] = [];
        for (const image of imageDrafts) {
          uploadedUrls.push(image.file ? await uploadProductImage(image.file) : image.url);
        }
        productToSave = { ...normalizedForm, imageUrl: uploadedUrls[0] ?? "", imageUrls: uploadedUrls };
        setForm((current) => ({ ...current, imageUrl: uploadedUrls[0] ?? "", imageUrls: uploadedUrls }));
        setImageDrafts(uploadedUrls.map((url, index) => ({ id: `${Date.now()}-${index}`, url })));
        imageMessage = " Imágenes subidas correctamente.";
      }

      if (editingProduct) await updateProduct(editingProduct.id, productToSave);
      else await addProduct(productToSave);
      setSuccess(`${editingProduct ? "Producto actualizado correctamente." : "Producto creado correctamente."}${imageMessage}`);
      setOpen(false);
    } catch (currentError) {
      console.error("Product save error:", currentError);
      setFormError(imageDrafts.some((image) => image.file) ? getStorageUploadErrorMessage(currentError) : "Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
      setIsUploadingImage(false);
      setIsSaving(false);
    }
  };

  const removeProduct = async (product: Product) => {
    if (window.confirm(`Eliminar "${product.name}"? Esta accion no se puede deshacer.`)) {
      try {
        setActionError("");
        setSuccess("");
        setProductActionId(product.id);
        await deleteProduct(product.id);
        setSuccess("Producto eliminado correctamente.");
      } catch {
        setSuccess("");
        setActionError("No se pudo eliminar el producto. Revisá permisos o intentá nuevamente.");
      } finally {
        setProductActionId(null);
      }
    }
  };

  const toggleProduct = async (product: Product, patch: Partial<ProductForm>) => {
    try {
      setActionError("");
      setSuccess("");
      setProductActionId(product.id);
      await updateProduct(product.id, { ...toForm(product), ...patch });
      setSuccess("Producto actualizado correctamente.");
    } catch {
      setActionError("No se pudo actualizar el producto. Revisá permisos o intentá nuevamente.");
    } finally {
      setProductActionId(null);
    }
  };

  const productActions = (product: Product) => (
    <>
      <Button startIcon={<EditIcon />} onClick={() => openEdit(product)} disabled={productActionId === product.id}>
        Editar
      </Button>
      <Button
        startIcon={product.isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
        onClick={() => toggleProduct(product, { isVisible: !product.isVisible })}
        disabled={productActionId === product.id}
      >
        {product.isVisible ? "Ocultar" : "Mostrar"}
      </Button>
      <Button
        startIcon={<StarIcon />}
        onClick={() => toggleProduct(product, { isFeatured: !product.isFeatured })}
        disabled={productActionId === product.id}
      >
        {product.isFeatured ? "Quitar destacado" : "Destacar"}
      </Button>
      <Button color="error" startIcon={<DeleteIcon />} onClick={() => removeProduct(product)} disabled={productActionId === product.id}>
        Eliminar
      </Button>
    </>
  );

  return (
    <div className="admin-page">
      <div className="admin-page__toolbar">
        <div>
          <span>Catalogo</span>
          <h1>Productos</h1>
          <p>Crea productos, edita precios y decidi cuales se ven en la landing.</p>
        </div>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Nuevo producto
        </Button>
      </div>

      {error && <Alert severity="warning">{error}</Alert>}
      {actionError && <Alert severity="error">{actionError}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper className="admin-panel-card">
        <TextField
          label="Buscar producto"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          fullWidth
          className="admin-search"
        />

        {isLoading ? (
          <Stack className="admin-loading">
            <CircularProgress />
            <Typography>Cargando productos...</Typography>
          </Stack>
        ) : isMobile ? (
          <Stack className="admin-product-cards">
            {filteredProducts.length === 0 ? (
              <Typography className="empty-state">No hay productos cargados.</Typography>
            ) : (
              paginatedProducts.map((product) => (
                <Card key={product.id} className="admin-product-card">
                  <CardMedia component="img" image={product.imageUrl || BRAND_LOGOS.icon} alt={product.name} loading="lazy" />
                  <CardContent>
                    <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap", mb: 1 }}>
                      <Chip size="small" label={product.categoryName} />
                      <Chip size="small" label={stockStatusLabel(product.stockStatus)} color={product.stockStatus === "out_of_stock" ? "default" : "primary"} />
                      <Chip size="small" label={product.stock > 0 ? `Stock ${product.stock}` : "Sin stock"} color={product.stock > 0 ? "success" : "default"} />
                      {product.isFeatured && <Chip size="small" label="Destacado" color="secondary" />}
                      {!product.isVisible && <Chip size="small" label="Oculto" />}
                    </Stack>
                    <Typography variant="h3">{product.name}</Typography>
                    {product.description && <Typography>{product.description}</Typography>}
                    {product.images.length > 1 && (
                      <div className="admin-product-gallery">
                        {product.images.map((image) => (
                          <img key={image.id} src={image.imageUrl} alt={product.name} />
                        ))}
                      </div>
                    )}
                    <strong>{formatCurrency(product.price)}</strong>
                  </CardContent>
                  <CardActions>{productActions(product)}</CardActions>
                </Card>
              ))
            )}
          </Stack>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Producto</TableCell>
                  <TableCell>Categoria</TableCell>
                  <TableCell>Precio</TableCell>
                  <TableCell>Stock</TableCell>
                  <TableCell>Estado</TableCell>
                  <TableCell align="right">Opciones</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>No hay productos cargados.</TableCell>
                  </TableRow>
                ) : (
                  paginatedProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="product-cell">
                          <img src={product.imageUrl || BRAND_LOGOS.icon} alt={product.name} loading="lazy" />
                          <div>
                            <strong>{product.name}</strong>
                            {product.description && <span>{product.description}</span>}
                            {product.images.length > 1 && (
                              <div className="admin-product-gallery">
                                {product.images.map((image) => (
                                  <img key={image.id} src={image.imageUrl} alt={product.name} />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{product.categoryName}</TableCell>
                      <TableCell>{formatCurrency(product.price)}</TableCell>
                      <TableCell>{product.stock > 0 ? product.stock : "Sin stock"}</TableCell>
                      <TableCell>
                        <Box className="table-status">
                          {stockStatusLabel(product.stockStatus)} / {product.isVisible ? "Visible" : "Oculto"}
                          {product.isFeatured ? " / Destacado" : ""}
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton onClick={() => openEdit(product)} aria-label="Editar producto" disabled={productActionId === product.id}>
                          <EditIcon />
                        </IconButton>
                        <IconButton
                          onClick={() => toggleProduct(product, { isVisible: !product.isVisible })}
                          aria-label="Cambiar visibilidad"
                          disabled={productActionId === product.id}
                        >
                          {product.isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                        <IconButton
                          onClick={() => toggleProduct(product, { isFeatured: !product.isFeatured })}
                          aria-label="Cambiar destacado"
                          disabled={productActionId === product.id}
                        >
                          <StarIcon color={product.isFeatured ? "primary" : "inherit"} />
                        </IconButton>
                        <IconButton onClick={() => removeProduct(product)} aria-label="Eliminar producto" disabled={productActionId === product.id}>
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        )}
        <CustomPagination page={page} totalPages={pageCount} onPageChange={setPage} />
      </Paper>

      <Dialog open={open} onClose={() => !isSaving && setOpen(false)} fullWidth maxWidth="md">
        <form onSubmit={submit}>
          <DialogTitle>{editingProduct ? "Editar producto" : "Crear producto"}</DialogTitle>
          <DialogContent className="form-grid">
            {formError && <Alert severity="error" className="form-grid__wide">{formError}</Alert>}
            <TextField
              label="Nombre"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
              fullWidth
              disabled={isSaving}
            />
            <TextField
              label="Categoria"
              select
              value={form.categoryId}
              onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
              required
              fullWidth
              disabled={isSaving}
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Precio"
              type="number"
              value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })}
              required
              fullWidth
              disabled={isSaving}
              slotProps={{ htmlInput: { inputMode: "decimal", step: "0.01", min: "0" } }}
            />
            <TextField
              label="Stock"
              type="number"
              value={form.stock}
              onChange={(event) => setForm({ ...form, stock: event.target.value })}
              required
              fullWidth
              disabled={isSaving}
              slotProps={{ htmlInput: { inputMode: "numeric", step: "1", min: "0" } }}
            />
            <TextField
              label="Estado de stock"
              select
              value={form.stockStatus}
              onChange={(event) => setForm({ ...form, stockStatus: event.target.value as StockStatus })}
              required
              fullWidth
              disabled={isSaving}
            >
              <MenuItem value="in_stock">Disponible</MenuItem>
              <MenuItem value="low_stock">Stock bajo</MenuItem>
              <MenuItem value="out_of_stock">Sin stock</MenuItem>
            </TextField>
            <TextField
              label="URL de imagen"
              value={form.imageUrl}
              onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
              fullWidth
              className="form-grid__wide"
              helperText="Pega el link de una imagen. Si lo dejas vacio se usa un diseño de marca."
              disabled={isSaving}
            />
            <Stack className="image-upload form-grid__wide">
              <Stack direction="row" className="image-upload__actions">
                <Button component="label" variant="outlined" disabled={isSaving || imageDrafts.length >= 5}>
                  Seleccionar imágenes
                  <input hidden type="file" accept="image/*" multiple onChange={selectImage} />
                </Button>
                {isUploadingImage && (
                  <Stack direction="row" className="image-upload__status">
                    <CircularProgress size={18} />
                    <span>Subiendo imagen...</span>
                  </Stack>
                )}
              </Stack>
              <Typography className="image-upload__hint">
                Hasta 5 imágenes. JPG, PNG, WEBP o GIF. Máximo 5 MB por imagen. La primera es la portada.
              </Typography>
              {imageDrafts.length > 0 && (
                <div className="image-upload__grid">
                  {imageDrafts.map((image, index) => (
                    <div key={image.id} className="image-upload__preview">
                      <img src={image.url} alt={`Imagen ${index + 1} del producto`} />
                      {index === 0 && <span>Portada</span>}
                      <Button size="small" color="error" onClick={() => removeImageDraft(image.id)} disabled={isSaving}>
                        Eliminar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Stack>
            <TextField
              label="Descripcion"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              fullWidth
              multiline
              minRows={3}
              className="form-grid__wide"
              disabled={isSaving}
              helperText="Opcional"
            />
            <Stack className="form-grid__switches">
              <FormControlLabel
                control={<Switch checked={form.isFeatured} disabled={isSaving} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />}
                label="Destacado"
              />
              <FormControlLabel
                control={<Switch checked={form.isVisible} disabled={isSaving} onChange={(event) => setForm({ ...form, isVisible: event.target.checked })} />}
                label="Visible en la web"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} disabled={isSaving}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSaving}>
              {isUploadingImage ? "Subiendo imagen..." : isSaving ? "Guardando..." : "Guardar"}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
