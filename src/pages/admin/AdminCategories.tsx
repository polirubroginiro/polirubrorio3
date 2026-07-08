import { FormEvent, useEffect, useMemo, useState } from "react";
import { Alert, Button, Card, CardActions, CardContent, Paper, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import type { Category } from "../../types";
import { useStore } from "../../context/StoreContext";
import { slugify } from "../../utils/format";
import CustomPagination, { getPageCount, getPageItems } from "../../components/CustomPagination";
import "../../styles/AdminPages.scss";

export default function AdminCategories() {
  const { categories, products, addCategory, updateCategory, deleteCategory, error } = useStore();
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categorySearch, setCategorySearch] = useState("");
  const [categorySort, setCategorySort] = useState<"asc" | "desc">("asc");
  const [categoryError, setCategoryError] = useState("");
  const [success, setSuccess] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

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
      .sort((a, b) => (categorySort === "asc" ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
  }, [categories, categorySearch, categorySort]);
  const pageCount = getPageCount(filteredCategories.length);
  const paginatedCategories = getPageItems(filteredCategories, page);

  useEffect(() => {
    setPage(1);
  }, [categorySearch, categorySort]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    setCategoryError("");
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
        setSuccess("Categoría actualizada correctamente.");
      } else {
        await addCategory({ name, slug: slugify(name) });
        setSuccess("Categoría creada correctamente.");
      }
      setCategoryName("");
    } catch {
      setCategoryError("Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
      setIsSaving(false);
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
      setSuccess("Categoría eliminada correctamente.");
    } catch {
      setCategoryError("Ocurrió un error inesperado. Contactate con soporte.");
    } finally {
      setDeletingCategoryId(null);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page__heading">
        <span>Catálogo</span>
        <h1>Categorías</h1>
        <p>Creá, editá y ordená las categorías que se usan en productos y en la tienda.</p>
      </div>

      {error && <Alert severity="warning">{error}</Alert>}
      {success && <Alert severity="success">{success}</Alert>}

      <Paper className="admin-panel-card">
        <h2>{editingCategory ? "Editar categoría" : "Nueva categoría"}</h2>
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
          <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={isSaving}>
            {isSaving ? "Guardando..." : editingCategory ? "Actualizar" : "Agregar"}
          </Button>
          {editingCategory && (
            <Button disabled={isSaving} onClick={() => { setEditingCategory(null); setCategoryName(""); }}>
              Cancelar
            </Button>
          )}
        </form>
      </Paper>

      <Paper className="admin-panel-card">
        <h2>Listado</h2>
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
          {paginatedCategories.map((category) => (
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
        <CustomPagination page={page} totalPages={pageCount} onPageChange={setPage} />
      </Paper>
    </div>
  );
}
