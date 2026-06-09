import { FormEvent, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import FinanceSummary from "../../components/FinanceSummary";
import { useStore } from "../../context/StoreContext";
import type { FinanceEntry, FinanceForm, FinanceType } from "../../types";
import { formatCurrency, todayISO } from "../../utils/format";
import "../../styles/AdminPages.scss";

const emptyEntry: FinanceForm = {
  type: "income",
  title: "",
  amount: 0,
  category: "Ventas",
  description: "",
  date: todayISO()
};

export default function AdminFinance() {
  const { financeEntries, addFinanceEntry, updateFinanceEntry, deleteFinanceEntry, error } = useStore();
  const [open, setOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<FinanceEntry | null>(null);
  const [form, setForm] = useState<FinanceForm>(emptyEntry);
  const [monthFilter, setMonthFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | FinanceType>("all");
  const [formError, setFormError] = useState("");

  const filteredEntries = useMemo(() => {
    return financeEntries.filter((entry) => {
      const matchesMonth = !monthFilter || entry.date.startsWith(monthFilter);
      const matchesType = typeFilter === "all" || entry.type === typeFilter;
      return matchesMonth && matchesType;
    });
  }, [financeEntries, monthFilter, typeFilter]);

  const openCreate = () => {
    setEditingEntry(null);
    setForm(emptyEntry);
    setFormError("");
    setOpen(true);
  };

  const openEdit = (entry: FinanceEntry) => {
    setEditingEntry(entry);
    const { id: _id, createdAt: _createdAt, ...entryForm } = entry;
    setForm(entryForm);
    setFormError("");
    setOpen(true);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const normalizedForm = {
      ...form,
      title: form.title.trim() || form.description.trim() || form.category.trim(),
      amount: Number(form.amount)
    };

    if (!normalizedForm.title) {
      setFormError("El movimiento necesita un titulo.");
      return;
    }

    if (normalizedForm.amount <= 0) {
      setFormError("El monto debe ser mayor a cero.");
      return;
    }

    if (editingEntry) await updateFinanceEntry(editingEntry.id, normalizedForm);
    else await addFinanceEntry(normalizedForm);

    setOpen(false);
  };

  const removeEntry = async (entry: FinanceEntry) => {
    if (window.confirm(`Eliminar "${entry.title}"? Esta accion no se puede deshacer.`)) {
      await deleteFinanceEntry(entry.id);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page__toolbar">
        <div>
          <span>Control del negocio</span>
          <h1>Ingresos y egresos</h1>
          <p>Registra ventas, compras, servicios y cualquier movimiento del polirubro.</p>
        </div>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Nuevo movimiento
        </Button>
      </div>

      {error && <Alert severity="warning">{error}</Alert>}

      <FinanceSummary entries={filteredEntries} />

      <Paper className="admin-panel-card">
        <div className="finance-filter">
          <TextField
            label="Filtrar por mes"
            type="month"
            value={monthFilter}
            onChange={(event) => setMonthFilter(event.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          <TextField
            label="Tipo"
            select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as "all" | FinanceType)}
          >
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="income">Ingresos</MenuItem>
            <MenuItem value="expense">Egresos</MenuItem>
          </TextField>
          {(monthFilter || typeFilter !== "all") && (
            <Button onClick={() => { setMonthFilter(""); setTypeFilter("all"); }}>Limpiar filtros</Button>
          )}
        </div>

        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Fecha</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Titulo</TableCell>
                <TableCell>Categoria</TableCell>
                <TableCell>Importe</TableCell>
                <TableCell align="right">Opciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEntries.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>No hay movimientos para los filtros seleccionados.</TableCell>
                </TableRow>
              ) : (
                filteredEntries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell>{entry.date}</TableCell>
                    <TableCell>
                      <span className={entry.type === "income" ? "badge-positive" : "badge-negative"}>
                        {entry.type === "income" ? "Ingreso" : "Egreso"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <strong>{entry.title}</strong>
                      <span className="table-muted">{entry.description}</span>
                    </TableCell>
                    <TableCell>{entry.category}</TableCell>
                    <TableCell>{formatCurrency(entry.amount)}</TableCell>
                    <TableCell align="right">
                      <IconButton onClick={() => openEdit(entry)} aria-label="Editar movimiento">
                        <EditIcon />
                      </IconButton>
                      <IconButton onClick={() => removeEntry(entry)} aria-label="Eliminar movimiento">
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={submit}>
          <DialogTitle>{editingEntry ? "Editar movimiento" : "Nuevo movimiento"}</DialogTitle>
          <DialogContent className="form-grid form-grid--single">
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField
              select
              label="Tipo"
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value as FinanceType })}
              fullWidth
            >
              <MenuItem value="income">Ingreso</MenuItem>
              <MenuItem value="expense">Egreso</MenuItem>
            </TextField>
            <TextField
              label="Titulo"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Importe"
              type="number"
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })}
              required
              fullWidth
            />
            <TextField
              label="Categoria"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value })}
              required
              fullWidth
              helperText="Ejemplo: Ventas, Reposicion, Servicios, Alquiler, Sueldos"
            />
            <TextField
              label="Fecha"
              type="date"
              value={form.date}
              onChange={(event) => setForm({ ...form, date: event.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
              required
              fullWidth
            />
            <TextField
              label="Descripcion"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              multiline
              minRows={3}
              fullWidth
            />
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
