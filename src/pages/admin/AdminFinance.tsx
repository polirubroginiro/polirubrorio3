import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  TextField
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DownloadIcon from "@mui/icons-material/Download";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import FinanceChart, { type FinanceChartPoint } from "../../components/FinanceChart";
import FinanceSummaryCards from "../../components/FinanceSummaryCards";
import FinanceTransactionsList, { type FinanceListItem } from "../../components/FinanceTransactionsList";
import { useStore } from "../../context/StoreContext";
import { listSales } from "../../services/sales/salesService";
import type { FinanceEntry, FinanceForm, FinanceType, PaymentMethod, Sale } from "../../types";
import { formatCurrency, todayISO } from "../../utils/format";
import CustomPagination, { getPageCount, getPageItems } from "../../components/CustomPagination";
import "../../styles/AdminPages.scss";

type RangeFilter = "today" | "yesterday" | "week" | "month" | "year" | "custom";
type FinanceItemType = "income" | "expense" | "debt";

const methodLabels: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  account: "Cuenta corriente"
};

const emptyEntry: FinanceForm = {
  type: "income",
  title: "",
  concept: "",
  amount: 0,
  category: "General",
  description: "",
  note: "",
  date: todayISO(),
  transactionDate: todayISO(),
  paymentMethod: "cash",
  customerId: null,
  customerName: "",
  saleId: null
};

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const toISODate = (date: Date) => date.toISOString().slice(0, 10);

const getRange = (filter: RangeFilter, customFrom: string, customTo: string) => {
  const now = new Date();
  const today = startOfDay(now);

  if (filter === "today") return { from: today, to: now };
  if (filter === "yesterday") {
    const from = new Date(today);
    from.setDate(today.getDate() - 1);
    const to = new Date(from);
    to.setHours(23, 59, 59, 999);
    return { from, to };
  }
  if (filter === "week") {
    const from = new Date(today);
    from.setDate(today.getDate() - 6);
    return { from, to: now };
  }
  if (filter === "month") return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: now };
  if (filter === "year") return { from: new Date(now.getFullYear(), 0, 1), to: now };

  return {
    from: customFrom ? startOfDay(new Date(`${customFrom}T00:00:00`)) : new Date(0),
    to: customTo ? new Date(`${customTo}T23:59:59`) : now
  };
};

const isInRange = (dateValue: string, from: Date, to: Date) => {
  const date = new Date(dateValue);
  return date >= from && date <= to;
};

export default function AdminFinance() {
  const { products, financeEntries, addFinanceEntry, deleteFinanceEntry, error } = useStore();
  const [sales, setSales] = useState<Sale[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FinanceForm>(emptyEntry);
  const [rangeFilter, setRangeFilter] = useState<RangeFilter>("month");
  const [typeFilter, setTypeFilter] = useState<"all" | FinanceItemType>("all");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [formError, setFormError] = useState("");
  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    listSales()
      .then(setSales)
      .catch(() => setActionError("No se pudieron cargar ventas y pagos."));
  }, []);

  const financeItems = useMemo<FinanceListItem[]>(() => {
    const manualItems = financeEntries.map((entry) => ({
      id: entry.id,
      source: "manual" as const,
      date: entry.transactionDate ?? entry.date,
      type: entry.type,
      concept: entry.concept ?? entry.title,
      amount: entry.amount,
      paymentMethod: methodLabels[entry.paymentMethod ?? "cash"],
      customerName: entry.customerName ?? "",
      saleId: entry.saleId ?? null,
      note: entry.note ?? entry.description,
      canDelete: true
    }));

    const saleItems = sales
      .filter((sale) => sale.status !== "cancelado" && sale.paidAmount > 0)
      .map((sale) => ({
        id: sale.id,
        source: "sale" as const,
        date: sale.saleDate,
        type: "income" as const,
        concept: "Venta registrada",
        amount: sale.paidAmount,
        paymentMethod: methodLabels[sale.paymentMethod],
        customerName: sale.customerName,
        saleId: sale.id,
        note: sale.items.map((item) => `${item.productName} x${item.quantity}`).join(", "),
        canDelete: false
      }));

    const debtItems = sales
      .filter((sale) => sale.status !== "cancelado" && sale.pendingAmount > 0)
      .map((sale) => ({
        id: `${sale.id}-debt`,
        source: "debt" as const,
        date: sale.saleDate,
        type: "debt" as const,
        concept: "Deuda pendiente",
        amount: sale.pendingAmount,
        paymentMethod: "Cuenta corriente",
        customerName: sale.customerName,
        saleId: sale.id,
        note: "Pendiente de cobro",
        canDelete: false
      }));

    return [...manualItems, ...saleItems, ...debtItems].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [financeEntries, sales]);

  const filteredItems = useMemo(() => {
    const { from, to } = getRange(rangeFilter, customFrom, customTo);

    return financeItems.filter((item) => {
      const matchesRange = isInRange(item.date, from, to);
      const matchesType = typeFilter === "all" || item.type === typeFilter;
      const matchesMethod = methodFilter === "all" || item.paymentMethod === methodLabels[methodFilter];
      return matchesRange && matchesType && matchesMethod;
    });
  }, [customFrom, customTo, financeItems, methodFilter, rangeFilter, typeFilter]);
  const pageCount = getPageCount(filteredItems.length);
  const paginatedItems = getPageItems(filteredItems, page);

  useEffect(() => {
    setPage(1);
  }, [customFrom, customTo, methodFilter, rangeFilter, typeFilter]);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  const summary = useMemo(() => {
    const totalIncome = filteredItems.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
    const totalExpense = filteredItems.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);
    const pendingDebt = filteredItems.filter((item) => item.type === "debt").reduce((sum, item) => sum + item.amount, 0);
    const monthKey = new Date().toISOString().slice(0, 7);
    const monthSales = sales
      .filter((sale) => sale.saleDate.startsWith(monthKey) && sale.status !== "cancelado")
      .reduce((sum, sale) => sum + sale.total, 0);
    const chargedSales = filteredItems.filter((item) => item.source === "sale" && item.type === "income");
    const productsSold = sales
      .filter((sale) => sale.status !== "cancelado" && isInRange(sale.saleDate, getRange(rangeFilter, customFrom, customTo).from, getRange(rangeFilter, customFrom, customTo).to))
      .flatMap((sale) => sale.items)
      .reduce((sum, item) => sum + item.quantity, 0);
    const averageTicket = chargedSales.length > 0 ? chargedSales.reduce((sum, item) => sum + item.amount, 0) / chargedSales.length : 0;

    return { totalIncome, totalExpense, balance: totalIncome - totalExpense, monthSales, pendingDebt, productsSold, averageTicket };
  }, [customFrom, customTo, filteredItems, rangeFilter, sales]);

  const chartPoints = useMemo<FinanceChartPoint[]>(() => {
    const grouped = new Map<string, FinanceChartPoint>();

    filteredItems
      .filter((item) => item.type !== "debt")
      .forEach((item) => {
        const label = toISODate(new Date(item.date)).slice(5);
        const current = grouped.get(label) ?? { label, income: 0, expense: 0 };
        if (item.type === "income") current.income += item.amount;
        if (item.type === "expense") current.expense += item.amount;
        grouped.set(label, current);
      });

    return [...grouped.values()].slice(-14);
  }, [filteredItems]);

  const paymentMethodPoints = useMemo(() => {
    const grouped = new Map<string, number>();
    filteredItems
      .filter((item) => item.type === "income")
      .forEach((item) => grouped.set(item.paymentMethod, (grouped.get(item.paymentMethod) ?? 0) + item.amount));

    return [...grouped.entries()].map(([label, amount]) => ({ label, amount }));
  }, [filteredItems]);

  const productRanking = useMemo(() => {
    const { from, to } = getRange(rangeFilter, customFrom, customTo);
    const grouped = new Map<string, { name: string; quantity: number; total: number }>();

    sales
      .filter((sale) => sale.status !== "cancelado" && isInRange(sale.saleDate, from, to))
      .flatMap((sale) => sale.items)
      .forEach((item) => {
        const current = grouped.get(item.productId) ?? { name: item.productName, quantity: 0, total: 0 };
        current.quantity += item.quantity;
        current.total += item.subtotal;
        grouped.set(item.productId, current);
      });

    return [...grouped.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 6);
  }, [customFrom, customTo, rangeFilter, sales]);

  const alerts = useMemo(() => {
    const pendingSales = sales.filter((sale) => sale.status !== "cancelado" && sale.pendingAmount > 0);
    const customersWithDebt = new Set(pendingSales.map((sale) => sale.customerId).filter(Boolean)).size;
    const outOfStockProducts = products.filter((product) => product.stock <= 0).length;

    return {
      customersWithDebt,
      pendingSales: pendingSales.length,
      outOfStockProducts
    };
  }, [products, sales]);

  const openCreate = (type: FinanceType = "income") => {
    setForm({ ...emptyEntry, type });
    setFormError("");
    setOpen(true);
  };

  const exportExcel = () => {
    const headers = ["Fecha", "Tipo", "Concepto", "Monto", "Metodo", "Cliente", "Venta", "Nota"];
    const rows = filteredItems.map((item) => [
      new Date(item.date).toLocaleString("es-AR"),
      item.type,
      item.concept,
      item.amount,
      item.paymentMethod,
      item.customerName,
      item.saleId ?? "",
      item.note
    ]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "finanzas-polirubro-rocio.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    window.print();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const concept = (form.concept ?? form.title).trim();
    const amount = Number(form.amount);

    if (!concept) {
      setFormError("El movimiento necesita un concepto.");
      return;
    }
    if (amount <= 0) {
      setFormError("El monto debe ser mayor a cero.");
      return;
    }

    await addFinanceEntry({
      ...form,
      title: concept,
      concept,
      amount,
      description: form.note ?? form.description,
      date: form.date,
      transactionDate: form.date
    });
    setMessage("Movimiento creado correctamente.");
    setOpen(false);
  };

  const removeItem = async (item: FinanceListItem) => {
    if (!window.confirm("¿Seguro que querés eliminar este movimiento?")) return;

    try {
      setDeletingId(item.id);
      setActionError("");
      setMessage("");
      await deleteFinanceEntry(item.id);
      setMessage("Movimiento eliminado correctamente.");
    } catch {
      setActionError("No se pudo eliminar el movimiento.");
    } finally {
      setDeletingId(null);
    }
  };

  const showDetail = (item: FinanceListItem) => {
    window.alert(
      `${item.concept}\nMonto: ${formatCurrency(item.amount)}\nMétodo: ${item.paymentMethod}\nCliente: ${item.customerName || "-"}\nNota: ${item.note || "-"}`
    );
  };

  return (
    <div className="admin-page">
      <div className="admin-page__toolbar">
        <div>
          <span>Control financiero</span>
          <h1>Ingresos y Egresos</h1>
          <p>Resumen de ventas cobradas, deudas pendientes y movimientos manuales.</p>
        </div>
        <div className="admin-toolbar-actions">
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => openCreate("income")}>
            Crear ingreso
          </Button>
          <Button variant="outlined" startIcon={<AddIcon />} onClick={() => openCreate("expense")}>
            Crear egreso
          </Button>
          <Button variant="outlined" startIcon={<DownloadIcon />} onClick={exportExcel}>
            Exportar Excel
          </Button>
          <Button variant="outlined" startIcon={<PictureAsPdfIcon />} onClick={exportPdf}>
            Exportar PDF
          </Button>
        </div>
      </div>

      {error && <Alert severity="warning">{error}</Alert>}
      {actionError && <Alert severity="error">{actionError}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}

      <FinanceSummaryCards {...summary} />
      <FinanceChart points={chartPoints} />

      <div className="finance-insights-grid">
        <Paper className="admin-panel-card">
          <h2>Métodos de pago</h2>
          <div className="payment-method-chart">
            {paymentMethodPoints.length === 0 ? (
              <p className="empty-state">Todavía no hay ingresos registrados.</p>
            ) : (
              paymentMethodPoints.map((point) => (
                <div key={point.label}>
                  <span>{point.label}</span>
                  <strong>{formatCurrency(point.amount)}</strong>
                  <i style={{ width: `${Math.max(8, (point.amount / Math.max(...paymentMethodPoints.map((item) => item.amount))) * 100)}%` }} />
                </div>
              ))
            )}
          </div>
        </Paper>

        <Paper className="admin-panel-card">
          <h2>Productos más vendidos</h2>
          <div className="ranking-list">
            {productRanking.length === 0 ? (
              <p className="empty-state">Todavía no hay productos vendidos.</p>
            ) : (
              productRanking.map((item) => (
                <div key={item.name}>
                  <strong>{item.name}</strong>
                  <span>{item.quantity} unidades - {formatCurrency(item.total)}</span>
                </div>
              ))
            )}
          </div>
        </Paper>

        <Paper className="admin-panel-card">
          <h2>Alertas</h2>
          <div className="finance-alerts">
            <span>Clientes con deuda: <strong>{alerts.customersWithDebt}</strong></span>
            <span>Ventas pendientes de cobrar: <strong>{alerts.pendingSales}</strong></span>
            <span>Productos sin stock: <strong>{alerts.outOfStockProducts}</strong></span>
          </div>
        </Paper>
      </div>

      <Paper className="admin-panel-card">
        <div className="finance-filter finance-filter--rich">
          <TextField select label="Periodo" value={rangeFilter} onChange={(event) => setRangeFilter(event.target.value as RangeFilter)}>
            <MenuItem value="today">Hoy</MenuItem>
            <MenuItem value="yesterday">Ayer</MenuItem>
            <MenuItem value="week">Semana</MenuItem>
            <MenuItem value="month">Mes</MenuItem>
            <MenuItem value="year">Año</MenuItem>
            <MenuItem value="custom">Rango personalizado</MenuItem>
          </TextField>
          {rangeFilter === "custom" && (
            <>
              <TextField label="Desde" type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="Hasta" type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
            </>
          )}
          <TextField select label="Tipo" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as "all" | FinanceItemType)}>
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="income">Ingreso</MenuItem>
            <MenuItem value="expense">Egreso</MenuItem>
            <MenuItem value="debt">Deuda</MenuItem>
          </TextField>
          <TextField select label="Método de pago" value={methodFilter} onChange={(event) => setMethodFilter(event.target.value as "all" | PaymentMethod)}>
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="cash">Efectivo</MenuItem>
            <MenuItem value="card">Tarjeta</MenuItem>
            <MenuItem value="transfer">Transferencia</MenuItem>
            <MenuItem value="account">Cuenta corriente</MenuItem>
          </TextField>
        </div>
      </Paper>

      <FinanceTransactionsList items={paginatedItems} onDelete={removeItem} onDetail={showDetail} deletingId={deletingId} />
      <CustomPagination page={page} totalPages={pageCount} onPageChange={setPage} />

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={submit}>
          <DialogTitle>Nuevo movimiento manual</DialogTitle>
          <DialogContent className="form-grid form-grid--single">
            {formError && <Alert severity="error">{formError}</Alert>}
            <TextField select label="Tipo" value={form.type} onChange={(event) => setForm({ ...form, type: event.target.value as FinanceType })} fullWidth>
              <MenuItem value="income">Ingreso</MenuItem>
              <MenuItem value="expense">Egreso</MenuItem>
            </TextField>
            <TextField label="Concepto" value={form.concept ?? ""} onChange={(event) => setForm({ ...form, concept: event.target.value, title: event.target.value })} required fullWidth />
            <TextField label="Monto" type="number" value={form.amount} onChange={(event) => setForm({ ...form, amount: Number(event.target.value) })} required fullWidth />
            <TextField select label="Método de pago" value={form.paymentMethod ?? "cash"} onChange={(event) => setForm({ ...form, paymentMethod: event.target.value as PaymentMethod })} fullWidth>
              <MenuItem value="cash">Efectivo</MenuItem>
              <MenuItem value="card">Tarjeta</MenuItem>
              <MenuItem value="transfer">Transferencia</MenuItem>
              <MenuItem value="account">Cuenta corriente</MenuItem>
            </TextField>
            <TextField label="Fecha" type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value, transactionDate: event.target.value })} slotProps={{ inputLabel: { shrink: true } }} required fullWidth />
            <TextField label="Nota" value={form.note ?? ""} onChange={(event) => setForm({ ...form, note: event.target.value, description: event.target.value })} multiline minRows={3} fullWidth />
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
