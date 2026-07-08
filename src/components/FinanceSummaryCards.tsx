import { Paper } from "@mui/material";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import PaymentsIcon from "@mui/icons-material/Payments";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import { formatCurrency } from "../utils/format";

type FinanceSummaryCardsProps = {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  monthSales: number;
  pendingDebt: number;
  productsSold: number;
  averageTicket: number;
};

const cards = [
  { key: "income", label: "Total ingresos", icon: <TrendingUpIcon /> },
  { key: "expense", label: "Total egresos", icon: <TrendingDownIcon /> },
  { key: "balance", label: "Balance / Ganancia", icon: <AccountBalanceWalletIcon /> },
  { key: "sales", label: "Ventas cobradas", icon: <PointOfSaleIcon /> },
  { key: "debt", label: "Deudas pendientes", icon: <PaymentsIcon /> },
  { key: "products", label: "Productos vendidos", icon: <Inventory2Icon /> },
  { key: "ticket", label: "Ticket promedio", icon: <ReceiptLongIcon /> }
] as const;

export default function FinanceSummaryCards({
  totalIncome,
  totalExpense,
  balance,
  monthSales,
  pendingDebt,
  productsSold,
  averageTicket
}: FinanceSummaryCardsProps) {
  const values = {
    income: totalIncome,
    expense: totalExpense,
    balance,
    sales: monthSales,
    debt: pendingDebt,
    products: productsSold,
    ticket: averageTicket
  };

  return (
    <div className="finance-summary-grid">
      {cards.map((card) => (
        <Paper key={card.key} className={`finance-summary-card finance-summary-card--${card.key}`}>
          {card.icon}
          <span>{card.label}</span>
          <strong>{card.key === "products" ? values[card.key] : formatCurrency(values[card.key])}</strong>
        </Paper>
      ))}
    </div>
  );
}
