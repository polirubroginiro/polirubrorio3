import { Paper } from "@mui/material";
import { formatCurrency } from "../utils/format";

export type FinanceChartPoint = {
  label: string;
  income: number;
  expense: number;
};

export default function FinanceChart({ points }: { points: FinanceChartPoint[] }) {
  const maxValue = Math.max(1, ...points.flatMap((point) => [point.income, point.expense]));

  return (
    <Paper className="finance-chart-card">
      <div className="finance-chart-card__heading">
        <div>
          <span>Comparativo</span>
          <h2>Ingresos vs egresos</h2>
        </div>
        <div className="finance-chart-card__legend">
          <span><i className="income" /> Ingresos</span>
          <span><i className="expense" /> Egresos</span>
        </div>
      </div>

      {points.length === 0 ? (
        <p className="empty-state">Todavía no hay ingresos o egresos registrados.</p>
      ) : (
        <div className="finance-chart">
          {points.map((point) => (
            <div key={point.label} className="finance-chart__group">
              <div className="finance-chart__bars">
                <span
                  className="finance-chart__bar finance-chart__bar--income"
                  style={{ height: `${Math.max(6, (point.income / maxValue) * 100)}%` }}
                  title={`Ingresos: ${formatCurrency(point.income)}`}
                />
                <span
                  className="finance-chart__bar finance-chart__bar--expense"
                  style={{ height: `${Math.max(6, (point.expense / maxValue) * 100)}%` }}
                  title={`Egresos: ${formatCurrency(point.expense)}`}
                />
              </div>
              <small>{point.label}</small>
            </div>
          ))}
        </div>
      )}
    </Paper>
  );
}
