import { Paper } from "@mui/material";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import type { FinanceEntry } from "../types";
import { formatCurrency } from "../utils/format";
import "../styles/FinanceSummary.scss";

export default function FinanceSummary({ entries }: { entries: FinanceEntry[] }) {
  const income = entries.filter((entry) => entry.type === "income").reduce((acc, entry) => acc + entry.amount, 0);
  const expense = entries.filter((entry) => entry.type === "expense").reduce((acc, entry) => acc + entry.amount, 0);
  const balance = income - expense;

  return (
    <div className="finance-summary">
      <Paper className="finance-card finance-card--income">
        <TrendingUpIcon />
        <span>Ingresos</span>
        <strong>{formatCurrency(income)}</strong>
      </Paper>
      <Paper className="finance-card finance-card--expense">
        <TrendingDownIcon />
        <span>Egresos</span>
        <strong>{formatCurrency(expense)}</strong>
      </Paper>
      <Paper className="finance-card finance-card--balance">
        <AccountBalanceWalletIcon />
        <span>Balance</span>
        <strong>{formatCurrency(balance)}</strong>
      </Paper>
    </div>
  );
}
