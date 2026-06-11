import { FormEvent, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardMedia,
  Chip,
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
import "../../styles/AdminPages.scss";

const emptyProduct: ProductForm = {
  name: "",
  categoryId: "",
  price: 0,
  imageUrl: "",
  description: "",
  stockStatus: "in_stock",
  isFeatured: false,
  isVisible: true
};

export default function AdminProducts() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { products, categories, addProduct, updateProduct, deleteProduct, addCategory, updateCategory, error } = useStore();
  const [open, setOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductForm>(emptyProduct);
  const [search, setSearch] = useState("");
  const [formError, setFormError] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const filteredProducts = useMemo(() => {
    const text = search.toLowerCase().trim();
    if (!text) return products;
    return products.filter((product) =>
      `${product.name} ${product.categoryName} ${product.description}`.toLowerCase().includes(text)
    );
  }, [products, search]);

  const toForm = (product: Product): ProductForm => ({
    name: product.name,
    categoryId: product.categoryId,
    price: product.price,
    imageUrl: product.imageUrl,
    description: product.description,
    stockStatus: product.stockStatus,
    isFeatured: product.isFeatured,
    isVisible: product.isVisible
  });

  const openCreate = () => {
    setEditingProduct(null);
    setForm({ ...emptyProduct, categoryId: categories[0]?.id ?? "" });
    setFormError("");
    setOpen(true);
  };

  const openEdit = (product: Product) => {
    setEditingProduct(product);
    setForm(toForm(product));
    setFormError("");
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedForm = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      price: Number(form.price)
    };

    if (!normalizedForm.name) {
      setFormError("El producto necesita un nombre.");
      return;
    }

    if (Number.isNaN(normalizedForm.price) || normalizedForm.price < 0) {
      setFormError("El precio debe ser un numero mayor o igual a cero.");
      return;
    }

    if (!normalizedForm.categoryId) {
      setFormError("Elegi una categoria.");
      return;
    }

    try {
      if (editingProduct) await updateProduct(editingProduct.id, normalizedForm);
      else await addProduct(normalizedForm);
      setOpen(false);
    } catch {
      setFormError("Ocurrió un error inesperado. Contactate con soporte.");
    }
  };

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    const name = categoryName.trim();
    if (!name) return;

    if (editingCategory) {
      await updateCategory(editingCategory.id, { name, slug: slugify(name) });
      setEditingCategory(null);
    } else {
      await addCategory({ name, slug: slugify(name) });
    }

    setCategoryName("");
  };

  const removeProduct = async (product: Product) => {
    if (window.confirm(`Eliminar "${product.name}"? Esta accion no se puede deshacer.`)) {
      await deleteProduct(product.id);
    }
  };

  const toggleProduct = async (product: Product, patch: Partial<ProductForm>) => {
    await updateProduct(product.id, { ...toForm(product), ...patch });
  };

  const productActions = (product: Product) => (
    <>
      <Button startIcon={<EditIcon />} onClick={() => openEdit(product)}>
        Editar
      </Button>
      <Button
        startIcon={product.isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
        onClick={() => toggleProduct(product, { isVisible: !product.isVisible })}
      >
        {product.isVisible ? "Ocultar" : "Mostrar"}
      </Button>
      <Button startIcon={<StarIcon />} onClick={() => toggleProduct(product, { isFeatured: !product.isFeatured })}>
        {product.isFeatured ? "Quitar destacado" : "Destacar"}
      </Button>
      <Button color="error" startIcon={<DeleteIcon />} onClick={() => removeProduct(product)}>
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

      <Paper className="admin-panel-card">
        <h2>Categorias</h2>
        <form onSubmit={submitCategory} className="category-form">
          <TextField
            label={editingCategory ? "Editar categoria" : "Nueva categoria"}
            value={categoryName}
            onChange={(event) => setCategoryName(event.target.value)}
            fullWidth
          />
          <Button type="submit" variant="contained">
            {editingCategory ? "Actualizar" : "Agregar"}
          </Button>
          {editingCategory && <Button onClick={() => { setEditingCategory(null); setCategoryName(""); }}>Cancelar</Button>}
        </form>
        <div className="category-list">
          {categories.map((category) => (
            <Button
              key={category.id}
              variant="outlined"
              onClick={() => {
                setEditingCategory(category);
                setCategoryName(category.name);
              }}
            >
              {category.name}
            </Button>
          ))}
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

        {isMobile ? (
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
                      {product.isFeatured && <Chip size="small" label="Destacado" color="secondary" />}
                      {!product.isVisible && <Chip size="small" label="Oculto" />}
                    </Stack>
                    <Typography variant="h3">{product.name}</Typography>
                    <Typography>{product.description}</Typography>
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
                            <span>{product.description}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{product.categoryName}</TableCell>
                      <TableCell>{formatCurrency(product.price)}</TableCell>
                      <TableCell>{stockStatusLabel(product.stockStatus)}</TableCell>
                      <TableCell>
                        <Box className="table-status">
                          {product.isVisible ? "Visible" : "Oculto"}
                          {product.isFeatured ? " / Destacado" : ""}
                        </Box>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton onClick={() => openEdit(product)} aria-label="Editar producto">
                          <EditIcon />
                        </IconButton>
                        <IconButton onClick={() => toggleProduct(product, { isVisible: !product.isVisible })} aria-label="Cambiar visibilidad">
                          {product.isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
                        </IconButton>
                        <IconButton onClick={() => toggleProduct(product, { isFeatured: !product.isFeatured })} aria-label="Cambiar destacado">
                          <StarIcon color={product.isFeatured ? "primary" : "inherit"} />
                        </IconButton>
                        <IconButton onClick={() => removeProduct(product)} aria-label="Eliminar producto">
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

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="md">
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
            />
            <TextField
              label="Categoria"
              select
              value={form.categoryId}
              onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
              required
              fullWidth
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
              onChange={(event) => setForm({ ...form, price: Number(event.target.value) })}
              required
              fullWidth
              slotProps={{ htmlInput: { inputMode: "decimal", step: "0.01", min: "0" } }}
            />
            <TextField
              label="Stock"
              select
              value={form.stockStatus}
              onChange={(event) => setForm({ ...form, stockStatus: event.target.value as StockStatus })}
              required
              fullWidth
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
            />
            <TextField
              label="Descripcion"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              required
              fullWidth
              multiline
              minRows={3}
              className="form-grid__wide"
            />
            <Stack className="form-grid__switches">
              <FormControlLabel
                control={<Switch checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />}
                label="Destacado"
              />
              <FormControlLabel
                control={<Switch checked={form.isVisible} onChange={(event) => setForm({ ...form, isVisible: event.target.checked })} />}
                label="Visible en la web"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained">Guardar</Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
