import { useEffect, useMemo, useState } from "react";
import { Paper, Skeleton } from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import PaymentsIcon from "@mui/icons-material/Payments";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import SavingsIcon from "@mui/icons-material/Savings";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import { useStore } from "../../context/StoreContext";
import { listCustomers, listSales } from "../../services/sales/salesService";
import type { Customer, Sale } from "../../types";
import { formatCurrency } from "../../utils/format";
import "../../styles/AdminPages.scss";

const isSameDay = (dateValue: string, date = new Date()) => {
  const current = new Date(dateValue);
  return current.toISOString().slice(0, 10) === date.toISOString().slice(0, 10);
};

const isSameMonth = (dateValue: string, date = new Date()) => {
  const current = new Date(dateValue);
  return current.toISOString().slice(0, 7) === date.toISOString().slice(0, 7);
};

export default function AdminDashboard() {
  const { products, financeEntries, settings, isLoading } = useStore();
  const [sales, setSales] = useState<Sale[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(true);

  useEffect(() => {
    Promise.all([listSales(), listCustomers()])
      .then(([salesData, customersData]) => {
        setSales(salesData);
        setCustomers(customersData);
      })
      .finally(() => setDashboardLoading(false));
  }, []);

  const metrics = useMemo(() => {
    const activeSales = sales.filter((sale) => sale.status !== "cancelado");
    const todaySales = activeSales.filter((sale) => isSameDay(sale.saleDate));
    const monthSales = activeSales.filter((sale) => isSameMonth(sale.saleDate));
    const todayTotal = todaySales.reduce((sum, sale) => sum + sale.total, 0);
    const monthTotal = monthSales.reduce((sum, sale) => sum + sale.total, 0);
    const outOfStock = products.filter((product) => product.stock <= 0);
    const lowStock = products.filter((product) => product.stock > 0 && product.stock <= 5);
    const customersWithDebt = customers.filter((customer) => customer.pendingBalance > 0);
    const pendingDebt = customersWithDebt.reduce((sum, customer) => sum + customer.pendingBalance, 0);
    const monthBalance = financeEntries
      .filter((entry) => isSameMonth(entry.transactionDate ?? entry.date))
      .reduce((sum, entry) => sum + (entry.type === "income" ? entry.amount : -entry.amount), 0);
    const lastMovement = [...financeEntries].sort(
      (a, b) => new Date(b.transactionDate ?? b.date).getTime() - new Date(a.transactionDate ?? a.date).getTime()
    )[0];
    const pendingSales = activeSales.filter((sale) => sale.pendingAmount > 0);

    return {
      todaySales,
      monthSales,
      todayTotal,
      monthTotal,
      outOfStock,
      lowStock,
      customersWithDebt,
      pendingDebt,
      monthBalance,
      lastMovement,
      pendingSales,
      recentMovements: financeEntries.slice(0, 6)
    };
  }, [customers, financeEntries, products, sales]);

  const loading = isLoading || dashboardLoading;

  const cards = [
    { label: "Ventas de hoy", value: metrics.todaySales.length, icon: <PointOfSaleIcon /> },
    { label: "Ventas del mes", value: metrics.monthSales.length, icon: <ReceiptLongIcon /> },
    { label: "Total vendido hoy", value: formatCurrency(metrics.todayTotal), icon: <SavingsIcon /> },
    { label: "Total vendido este mes", value: formatCurrency(metrics.monthTotal), icon: <AccountBalanceWalletIcon /> },
    { label: "Productos sin stock", value: metrics.outOfStock.length, icon: <WarningAmberIcon /> },
    { label: "Productos con poco stock", value: metrics.lowStock.length, icon: <Inventory2Icon /> },
    { label: "Clientes con deuda", value: metrics.customersWithDebt.length, icon: <PaymentsIcon /> },
    { label: "Deudas pendientes", value: formatCurrency(metrics.pendingDebt), icon: <PaymentsIcon /> },
    { label: "Último movimiento", value: metrics.lastMovement?.concept ?? metrics.lastMovement?.title ?? "-", icon: <ReceiptLongIcon /> },
    { label: "Balance del mes", value: formatCurrency(metrics.monthBalance), icon: <SavingsIcon /> }
  ];

  return (
    <div className="admin-page">
      <div className="admin-page__heading">
        <span>Resumen general</span>
        <h1>{settings.businessName}</h1>
        <p>Indicadores clave, alertas y movimientos recientes del negocio.</p>
      </div>

      <div className="dashboard-grid dashboard-grid--wide">
        {cards.map((card) => (
          <Paper key={card.label} className="metric-card">
            {card.icon}
            <span>{card.label}</span>
            <strong>{loading ? <Skeleton width={90} /> : card.value}</strong>
          </Paper>
        ))}
      </div>

      <div className="dashboard-sections">
        <Paper className="admin-panel-card">
          <h2>Alertas</h2>
          <div className="dashboard-alert-list">
            {loading ? (
              <>
                <Skeleton height={48} />
                <Skeleton height={48} />
                <Skeleton height={48} />
              </>
            ) : metrics.outOfStock.length === 0 && metrics.lowStock.length === 0 && metrics.customersWithDebt.length === 0 && metrics.pendingSales.length === 0 ? (
              <p className="empty-state">No hay alertas importantes por ahora.</p>
            ) : (
              <>
                {metrics.outOfStock.slice(0, 5).map((product) => (
                  <span key={`out-${product.id}`} className="dashboard-alert dashboard-alert--danger">
                    Sin stock: <strong>{product.name}</strong>
                  </span>
                ))}
                {metrics.lowStock.slice(0, 5).map((product) => (
                  <span key={`low-${product.id}`} className="dashboard-alert dashboard-alert--warning">
                    Stock bajo ({product.stock}): <strong>{product.name}</strong>
                  </span>
                ))}
                {metrics.customersWithDebt.slice(0, 5).map((customer) => (
                  <span key={`debt-${customer.id}`} className="dashboard-alert dashboard-alert--warning">
                    Deuda pendiente: <strong>{customer.fullName} - {formatCurrency(customer.pendingBalance)}</strong>
                  </span>
                ))}
                {metrics.pendingSales.slice(0, 5).map((sale) => (
                  <span key={`sale-${sale.id}`} className="dashboard-alert dashboard-alert--warning">
                    Venta pendiente: <strong>{sale.customerName || "Venta mostrador"} - {formatCurrency(sale.pendingAmount)}</strong>
                  </span>
                ))}
              </>
            )}
          </div>
        </Paper>

        <Paper className="admin-panel-card">
          <h2>Movimientos recientes</h2>
          <div className="mini-table">
            {metrics.recentMovements.length === 0 ? (
              <p className="empty-state">Todavía no hay movimientos cargados.</p>
            ) : (
              metrics.recentMovements.map((entry) => (
                <div key={entry.id} className="mini-table__row">
                  <span className={entry.type === "income" ? "positive" : "negative"}>
                    {entry.type === "income" ? "Ingreso" : "Egreso"}
                  </span>
                  <strong>{entry.concept ?? entry.title}</strong>
                  <small>{entry.date}</small>
                  <b>{formatCurrency(entry.amount)}</b>
                </div>
              ))
            )}
          </div>
        </Paper>
      </div>
    </div>
  );
}
