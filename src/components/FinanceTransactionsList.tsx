import { Button, Paper } from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";
import { formatCurrency } from "../utils/format";

export type FinanceListItem = {
  id: string;
  source: "manual" | "sale" | "payment" | "debt";
  date: string;
  type: "income" | "expense" | "debt";
  concept: string;
  amount: number;
  paymentMethod: string;
  customerName: string;
  saleId: string | null;
  note: string;
  canDelete: boolean;
};

const typeLabel = {
  income: "Ingreso",
  expense: "Egreso",
  debt: "Deuda"
};

export default function FinanceTransactionsList({
  items,
  onDelete,
  onDetail,
  deletingId
}: {
  items: FinanceListItem[];
  onDelete: (item: FinanceListItem) => void;
  onDetail: (item: FinanceListItem) => void;
  deletingId: string | null;
}) {
  return (
    <Paper className="admin-panel-card">
      <h2>Ingresos y egresos</h2>
      <div className="finance-list">
        {items.length === 0 ? (
          <p className="empty-state">Todavía no hay ingresos o egresos registrados.</p>
        ) : (
          items.map((item) => (
            <article key={`${item.source}-${item.id}`} className="finance-list-item">
              <div>
                <span className={`finance-type finance-type--${item.type}`}>{typeLabel[item.type]}</span>
                <strong>{item.concept}</strong>
                <small>{new Date(item.date).toLocaleString("es-AR")}</small>
              </div>
              <div>
                <span>Método</span>
                <strong>{item.paymentMethod}</strong>
              </div>
              <div>
                <span>Cliente</span>
                <strong>{item.customerName || "-"}</strong>
              </div>
              <div>
                <span>Venta</span>
                <strong>{item.saleId ? item.saleId.slice(0, 8) : "-"}</strong>
              </div>
              <div>
                <span>Monto</span>
                <strong>{formatCurrency(item.amount)}</strong>
              </div>
              <div className="finance-list-item__actions">
                <Button startIcon={<VisibilityIcon />} onClick={() => onDetail(item)}>
                  Ver detalle
                </Button>
                {item.canDelete && (
                  <Button
                    color="error"
                    startIcon={<DeleteIcon />}
                    onClick={() => onDelete(item)}
                    disabled={deletingId === item.id}
                  >
                    Eliminar
                  </Button>
                )}
              </div>
              {item.note && <p>{item.note}</p>}
            </article>
          ))
        )}
      </div>
    </Paper>
  );
}
