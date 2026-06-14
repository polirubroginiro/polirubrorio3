import { useEffect, useMemo, useState } from "react";
import { Alert, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import type { AccountPayment, Sale, SaleStatus } from "../../types";
import { listAccountPayments, listSales } from "../../services/sales/salesService";
import { formatCurrency } from "../../utils/format";
import "../../styles/AdminPages.scss";

const methodLabels: Record<string, string> = {
  cash: "Efectivo",
  card: "Tarjeta",
  transfer: "Transferencia",
  account: "Cuenta corriente"
};

const statusLabels: Record<SaleStatus, string> = {
  pagado: "Pagado",
  parcial: "Parcial",
  pendiente: "Pendiente",
  cancelado: "Cancelado"
};

export default function AdminMovements() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<AccountPayment[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | SaleStatus>("all");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([listSales(), listAccountPayments()])
      .then(([salesData, paymentsData]) => {
        setSales(salesData);
        setPayments(paymentsData);
      })
      .catch(() => setError("No se pudieron cargar los movimientos."));
  }, []);

  const filteredSales = useMemo(
    () => sales.filter((sale) => statusFilter === "all" || sale.status === statusFilter),
    [sales, statusFilter]
  );

  return (
    <div className="admin-page">
      <div className="admin-page__heading">
        <span>Historial</span>
        <h1>Movimientos</h1>
        <p>Consultá ventas, pagos de cuenta corriente y estados de deuda.</p>
      </div>

      {error && <Alert severity="error">{error}</Alert>}

      <Paper className="admin-panel-card">
        <div className="finance-filter">
          <TextField
            select
            label="Estado"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as "all" | SaleStatus)}
          >
            <MenuItem value="all">Todos</MenuItem>
            <MenuItem value="pagado">Pagado</MenuItem>
            <MenuItem value="parcial">Parcial</MenuItem>
            <MenuItem value="pendiente">Pendiente</MenuItem>
            <MenuItem value="cancelado">Cancelado</MenuItem>
          </TextField>
        </div>

        <Stack className="movement-list">
          {filteredSales.length === 0 ? (
            <Typography className="empty-state">Todavía no hay ventas registradas.</Typography>
          ) : (
            filteredSales.map((sale) => (
              <article key={sale.id} className="movement-card">
                <div className="movement-card__top">
                  <ReceiptLongIcon />
                  <div>
                    <strong>{new Date(sale.saleDate).toLocaleString("es-AR")}</strong>
                    <span>{sale.customerName || "Venta mostrador"} - {methodLabels[sale.paymentMethod]}</span>
                  </div>
                  <b className={`movement-status movement-status--${sale.status}`}>{statusLabels[sale.status]}</b>
                </div>
                <p>{sale.items.map((item) => `${item.productName} x${item.quantity}`).join(", ")}</p>
                <div className="movement-card__amounts">
                  <span>Total: <strong>{formatCurrency(sale.total)}</strong></span>
                  <span>Entregado: <strong>{formatCurrency(sale.paidAmount)}</strong></span>
                  <span>Pendiente: <strong>{formatCurrency(sale.pendingAmount)}</strong></span>
                </div>
              </article>
            ))
          )}
        </Stack>
      </Paper>

      <Paper className="admin-panel-card">
        <h2>Pagos de cuenta corriente</h2>
        <Stack className="movement-list">
          {payments.length === 0 ? (
            <Typography className="empty-state">Todavía no hay pagos registrados.</Typography>
          ) : (
            payments.map((payment) => (
              <article key={payment.id} className="movement-card movement-card--payment">
                <div className="movement-card__top">
                  <ReceiptLongIcon />
                  <div>
                    <strong>{new Date(payment.paymentDate).toLocaleString("es-AR")}</strong>
                    <span>{methodLabels[payment.paymentMethod]}</span>
                  </div>
                  <b>{formatCurrency(payment.amount)}</b>
                </div>
                {payment.note && <p>{payment.note}</p>}
              </article>
            ))
          )}
        </Stack>
      </Paper>
    </div>
  );
}
