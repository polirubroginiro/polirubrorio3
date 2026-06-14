import { ChangeEvent, FormEvent, useMemo, useState } from "react";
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
import type { Category, Product, ProductForm, StockStatus } from "../../types";
import { useStore } from "../../context/StoreContext";
import { formatCurrency, slugify, stockStatusLabel } from "../../utils/format";
import {
  getStorageUploadErrorMessage,
  uploadProductImage,
  validateProductImage
} from "../../services/supabase/storageService";
import "../../styles/AdminPages.scss";

const emptyProduct: ProductForm = {
  name: "",
  categoryId: "",
  price: 0,
  stock: 0,
  imageUrl: "",
  description: "",
  stockStatus: "in_stock",
  isFeatured: false,
  isVisible: true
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
    addCategory,
    updateCategory,
    deleteCategory,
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
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [productActionId, setProductActionId] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categorySearch, setCategorySearch] = useState("");
  const [categorySort, setCategorySort] = useState<"asc" | "desc">("asc");
  const [categoryError, setCategoryError] = useState("");
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const text = search.toLowerCase().trim();
    if (!text) return products;
    return products.filter((product) =>
      `${product.name} ${product.categoryName} ${product.description}`.toLowerCase().includes(text)
    );
  }, [products, search]);

  const productCountByCategory = useMemo(
    () =>
      products.reduce<Record<string, number>>((counts, product) => {
        counts[product.categoryId] = (counts[product.categoryId] ?? 0) + 1;
        return counts;
      }, {}),
    [products]
  );

  const filteredCategories = useMemo(() => {
    const text = categorySearch.toLowerCase().trim();
    return categories
      .filter((category) => !text || category.name.toLowerCase().includes(text))
      .sort((a, b) =>
        categorySort === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)
      );
  }, [categories, categorySearch, categorySort]);

  const toForm = (product: Product): ProductForm => ({
    name: product.name,
    categoryId: product.categoryId,
    price: product.price,
    stock: product.stock,
    imageUrl: product.imageUrl,
    description: product.description,
    stockStatus: product.stockStatus,
    isFeatured: product.isFeatured,
    isVisible: product.isVisible
  });

  const clearMessages = () => {
    setFormError("");
    setActionError("");
    setCategoryError("");
    setSuccess("");
  };

  const openCreate = () => {
    setEditingProduct(null);
    setForm(toEditorForm({ ...emptyProduct, categoryId: categories[0]?.id ?? "" }));
    setSelectedImage(null);
    setImagePreview("");
    clearMessages();
    setOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setForm(toEditorForm(toForm(product)));
    setSelectedImage(null);
    setImagePreview(product.imageUrl);
    clearMessages();
    setOpen(true);
  };

  const selectImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    setFormError("");
    setSuccess("");

    if (!file) return;

    const validationError = validateProductImage(file);
    if (validationError) {
      setSelectedImage(null);
      setImagePreview(form.imageUrl);
      setFormError(validationError);
      return;
    }

    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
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

    try {
      setIsSaving(true);
      let imageMessage = "";
      let productToSave = normalizedForm;

      if (selectedImage) {
        setIsUploadingImage(true);
        const publicImageUrl = await uploadProductImage(selectedImage);
        productToSave = { ...normalizedForm, imageUrl: publicImageUrl };
        setForm((current) => ({ ...current, imageUrl: publicImageUrl }));
        imageMessage = " Imagen subida correctamente.";
      }

      if (editingProduct) await updateProduct(editingProduct.id, productToSave);
      else await addProduct(productToSave);
      setSelectedImage(null);
      setSuccess(`${editingProduct ? "Producto actualizado correctamente." : "Producto creado correctamente."}${imageMessage}`);
      setOpen(false);
    } catch (currentError) {
      console.error("Product save error:", currentError);
      setFormError(selectedImage ? getStorageUploadErrorMessage(currentError) : "Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
      setIsUploadingImage(false);
      setIsSaving(false);
    }
  };

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    setCategoryError("");
    setActionError("");
    setSuccess("");
    if (isSaving) return;

    const name = categoryName.trim();
    if (!name) {
      setCategoryError("La categoría necesita un nombre.");
      return;
    }

    try {
      setIsSaving(true);
      if (editingCategory) {
        await updateCategory(editingCategory.id, { name, slug: slugify(name) });
        setEditingCategory(null);
        setSuccess("Categoria actualizada correctamente.");
      } else {
        await addCategory({ name, slug: slugify(name) });
        setSuccess("Categoria creada correctamente.");
      }
      setCategoryName("");
    } catch {
      setCategoryError("Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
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

  const removeCategory = async (category: Category) => {
    setCategoryError("");
    setSuccess("");

    if ((productCountByCategory[category.id] ?? 0) > 0) {
      setCategoryError("Esta categoría tiene productos asociados. Debés reasignarlos o eliminarlos primero.");
      return;
    }

    if (!window.confirm("¿Estás seguro de que querés eliminar esta categoría?")) return;

    try {
      setDeletingCategoryId(category.id);
      await deleteCategory(category.id);
      if (editingCategory?.id === category.id) {
        setEditingCategory(null);
        setCategoryName("");
      }
      setSuccess("Categoria eliminada correctamente.");
    } catch {
      setCategoryError("Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
      setDeletingCategoryId(null);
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
        <h2>Categorias</h2>
        {categoryError && <Alert severity="error" sx={{ mb: 2 }}>{categoryError}</Alert>}
        <form onSubmit={submitCategory} className="category-form">
          <TextField
            label={editingCategory ? "Editar categoría" : "Nueva categoría"}
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            fullWidth
            required
            disabled={isSaving}
          />
          <Button type="submit" variant="contained" disabled={isSaving}>
            {isSaving ? "Guardando..." : editingCategory ? "Actualizar" : "Agregar"}
          </Button>
          {editingCategory && <Button disabled={isSaving} onClick={() => { setEditingCategory(null); setCategoryName(""); }}>Cancelar</Button>}
        </form>
        <div className="category-tools">
          <TextField
            label="Buscar categorías"
            value={categorySearch}
            onChange={(event) => setCategorySearch(event.target.value)}
            size="small"
            fullWidth
          />
          <Button variant="outlined" onClick={() => setCategorySort((current) => (current === "asc" ? "desc" : "asc"))}>
            Orden {categorySort === "asc" ? "A-Z" : "Z-A"}
          </Button>
        </div>
        <div className="category-list category-list--managed">
          {filteredCategories.map((category) => (
            <Card key={category.id} className="category-admin-card">
              <CardContent>
                <Typography variant="h3">{category.name}</Typography>
                <Typography>{productCountByCategory[category.id] ?? 0} productos asociados</Typography>
              </CardContent>
              <CardActions>
                <Button
                  startIcon={<EditIcon />}
                  onClick={() => {
                    setEditingCategory(category);
                    setCategoryName(category.name);
                    setCategoryError("");
                  }}
                  disabled={isSaving || deletingCategoryId === category.id}
                >
                  Editar
                </Button>
                <Button
                  color="error"
                  startIcon={<DeleteIcon />}
                  onClick={() => removeCategory(category)}
                  disabled={isSaving || deletingCategoryId === category.id}
                >
                  {deletingCategoryId === category.id ? "Eliminando..." : "Eliminar"}
                </Button>
              </CardActions>
            </Card>
          ))}
          {filteredCategories.length === 0 && <Typography className="empty-state">No hay categorías para mostrar.</Typography>}
        </div>
      </Paper>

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
            <Typography>Cargando productos y categorias...</Typography>
          </Stack>
        ) : isMobile ? (
          <Stack className="admin-product-cards">
            {filteredProducts.length === 0 ? (
              <Typography className="empty-state">No hay productos cargados.</Typography>
            ) : (
              filteredProducts.map((product) => (
                <Card key={product.id} className="admin-product-card">
                  <CardMedia component="img" image={product.imageUrl || "/logo-rocio.svg"} alt={product.name} />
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
                  filteredProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="product-cell">
                          <img src={product.imageUrl || "/logo-rocio.svg"} alt={product.name} />
                          <div>
                            <strong>{product.name}</strong>
                            {product.description && <span>{product.description}</span>}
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
                <Button component="label" variant="outlined" disabled={isSaving}>
                  Seleccionar imagen
                  <input hidden type="file" accept="image/*" onChange={selectImage} />
                </Button>
                {isUploadingImage && (
                  <Stack direction="row" className="image-upload__status">
                    <CircularProgress size={18} />
                    <span>Subiendo imagen...</span>
                  </Stack>
                )}
              </Stack>
              <Typography className="image-upload__hint">
                JPG, PNG, WEBP o GIF. Maximo 5 MB. En celular podes elegir galeria o camara si el navegador lo permite.
              </Typography>
              {(imagePreview || form.imageUrl) && (
                <div className="image-upload__preview">
                  <img src={imagePreview || form.imageUrl} alt="Preview del producto" />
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
