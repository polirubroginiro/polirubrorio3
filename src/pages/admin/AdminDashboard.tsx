import { Paper } from "@mui/material";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import VisibilityIcon from "@mui/icons-material/Visibility";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import SavingsIcon from "@mui/icons-material/Savings";
import { useStore } from "../../context/StoreContext";
import FinanceSummary from "../../components/FinanceSummary";
import { formatCurrency } from "../../utils/format";
import "../../styles/AdminPages.scss";

export default function AdminDashboard() {
  const { products, visibleProducts, financeEntries, settings } = useStore();
  const lowStock = products.filter((product) => product.stockStatus === "low_stock").length;
  const balance = financeEntries.reduce((acc, entry) => acc + (entry.type === "income" ? entry.amount : -entry.amount), 0);
  const recentEntries = financeEntries.slice(0, 5);

  return (
    <div className="admin-page">
      <div className="admin-page__heading">
        <span>Resumen general</span>
        <h1>{settings.businessName}</h1>
        <p>Desde aca controlas el catalogo visible y los movimientos del negocio.</p>
      </div>

      <div className="dashboard-grid">
        <Paper className="metric-card">
          <Inventory2Icon />
          <span>Total productos</span>
          <strong>{products.length}</strong>
        </Paper>
        <Paper className="metric-card">
          <VisibilityIcon />
          <span>Productos visibles</span>
          <strong>{visibleProducts.length}</strong>
        </Paper>
        <Paper className="metric-card">
          <WarningAmberIcon />
          <span>Stock bajo</span>
          <strong>{lowStock}</strong>
        </Paper>
        <Paper className="metric-card">
          <SavingsIcon />
          <span>Balance</span>
          <strong>{formatCurrency(balance)}</strong>
        </Paper>
      </div>

      <FinanceSummary entries={financeEntries} />

      <Paper className="admin-panel-card">
        <h2>Ultimos movimientos</h2>
        <div className="mini-table">
          {recentEntries.length === 0 ? (
            <p className="empty-state">Todavia no hay movimientos cargados.</p>
          ) : (
            recentEntries.map((entry) => (
              <div key={entry.id} className="mini-table__row">
                <span className={entry.type === "income" ? "positive" : "negative"}>
                  {entry.type === "income" ? "Ingreso" : "Egreso"}
                </span>
                <strong>{entry.title}</strong>
                <small>{entry.date}</small>
                <b>{formatCurrency(entry.amount)}</b>
              </div>
            ))
          )}
        </div>
      </Paper>
    </div>
  );
}
