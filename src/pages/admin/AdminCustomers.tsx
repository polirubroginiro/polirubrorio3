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
  Stack,
  TextField,
  Typography
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import EditIcon from "@mui/icons-material/Edit";
import PaymentsIcon from "@mui/icons-material/Payments";
import type { AccountPayment, Customer, CustomerForm, PaymentMethod, Sale } from "../../types";
import {
  createCustomer,
  deleteCustomerById,
  listAccountPayments,
  listCustomers,
  listSales,
  recordAccountPayment,
  updateCustomer
} from "../../services/sales/salesService";
import { formatCurrency } from "../../utils/format";
import CustomPagination, { getPageCount, getPageItems } from "../../components/CustomPagination";
import "../../styles/AdminPages.scss";

const emptyCustomer: CustomerForm = { fullName: "", phone: "", dni: "" };
const paymentMethods: Array<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Efectivo" },
  { value: "card", label: "Tarjeta" },
  { value: "transfer", label: "Transferencia" }
];

export default function AdminCustomers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [payments, setPayments] = useState<AccountPayment[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [customerForm, setCustomerForm] = useState<CustomerForm>(emptyCustomer);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [paymentNote, setPaymentNote] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [customersPage, setCustomersPage] = useState(1);
  const [salesPage, setSalesPage] = useState(1);
  const [paymentsPage, setPaymentsPage] = useState(1);

  const reload = async () => {
    const [customersData, salesData, paymentsData] = await Promise.all([
      listCustomers(),
      listSales(),
      listAccountPayments()
    ]);
    setCustomers(customersData);
    setSales(salesData);
    setPayments(paymentsData);
    if (!selectedCustomerId && customersData[0]) setSelectedCustomerId(customersData[0].id);
  };

  useEffect(() => {
    void reload().catch(() => setError("No se pudieron cargar los clientes."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedCustomer = customers.find((customer) => customer.id === selectedCustomerId) ?? null;
  const customerSales = useMemo(
    () => sales.filter((sale) => sale.customerId === selectedCustomerId),
    [sales, selectedCustomerId]
  );
  const customerPayments = useMemo(
    () => payments.filter((payment) => payment.customerId === selectedCustomerId),
    [payments, selectedCustomerId]
  );
  const customersPageCount = getPageCount(customers.length);
  const salesPageCount = getPageCount(customerSales.length);
  const paymentsPageCount = getPageCount(customerPayments.length);
  const paginatedCustomers = getPageItems(customers, customersPage);
  const paginatedCustomerSales = getPageItems(customerSales, salesPage);
  const paginatedCustomerPayments = getPageItems(customerPayments, paymentsPage);

  useEffect(() => {
    setSalesPage(1);
    setPaymentsPage(1);
  }, [selectedCustomerId]);

  useEffect(() => {
    if (customersPage > customersPageCount) setCustomersPage(customersPageCount);
  }, [customersPage, customersPageCount]);

  useEffect(() => {
    if (salesPage > salesPageCount) setSalesPage(salesPageCount);
  }, [salesPage, salesPageCount]);

  useEffect(() => {
    if (paymentsPage > paymentsPageCount) setPaymentsPage(paymentsPageCount);
  }, [paymentsPage, paymentsPageCount]);

  const openCreate = () => {
    setEditingCustomer(null);
    setCustomerForm(emptyCustomer);
    setCustomerDialogOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerForm({ fullName: customer.fullName, phone: customer.phone, dni: customer.dni });
    setCustomerDialogOpen(true);
  };

  const saveCustomer = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const fullName = customerForm.fullName.trim();
    if (!fullName) {
      setError("El cliente necesita nombre y apellido.");
      return;
    }

    try {
      setIsSaving(true);
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, { ...customerForm, fullName });
        setMessage("Cliente actualizado correctamente.");
      } else {
        await createCustomer({ ...customerForm, fullName });
        setMessage("Cliente creado correctamente.");
      }
      setCustomerDialogOpen(false);
      await reload();
    } catch {
      setError("No se pudo guardar el cliente.");
    } finally {
      setIsSaving(false);
    }
  };

  const savePayment = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const amount = Number(paymentAmount);
    if (selectedCustomer && amount > selectedCustomer.pendingBalance) {
      setError("El pago no puede ser mayor a la deuda pendiente.");
      return;
    }
    if (!selectedCustomerId || amount <= 0) {
      setError("Ingresá un monto válido para registrar el pago.");
      return;
    }

    try {
      setIsSaving(true);
      await recordAccountPayment({
        customerId: selectedCustomerId,
        saleId: null,
        amount,
        paymentMethod,
        note: paymentNote
      });
      setPaymentDialogOpen(false);
      setPaymentAmount("");
      setPaymentNote("");
      setMessage("Pago registrado correctamente.");
      await reload();
    } catch (currentError) {
      const messageText = currentError instanceof Error ? currentError.message : "";
      setError(messageText.toLowerCase().includes("deuda") ? "El pago no puede ser mayor a la deuda pendiente." : "No se pudo registrar el pago.");
    } finally {
      setIsSaving(false);
    }
  };

  const removeCustomer = async (customer: Customer) => {
    setError("");
    setMessage("");

    if (customer.pendingBalance > 0) {
      setError("Este cliente tiene deuda pendiente. Primero debés cancelar o saldar la cuenta corriente.");
      return;
    }

    const hasSales = sales.some((sale) => sale.customerId === customer.id);
    const confirmationMessage = hasSales
      ? "Este cliente tiene ventas asociadas. ¿Querés archivarlo de forma segura sin borrar el historial?"
      : "¿Seguro que querés eliminar este cliente?";

    if (!window.confirm(confirmationMessage)) return;

    try {
      setIsSaving(true);
      await deleteCustomerById(customer.id);
      setMessage("Cliente eliminado correctamente.");
      const nextCustomers = await listCustomers();
      const nextSelection = nextCustomers.find((item) => item.id !== customer.id)?.id ?? "";
      setCustomers(nextCustomers);
      setSelectedCustomerId(nextSelection);
      const [salesData, paymentsData] = await Promise.all([listSales(), listAccountPayments()]);
      setSales(salesData);
      setPayments(paymentsData);
      setCustomersPage(1);
    } catch {
      setError("No se pudo eliminar el cliente.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page__toolbar">
        <div>
          <span>Cuenta corriente</span>
          <h1>Clientes</h1>
          <p>Gestioná clientes, deudas pendientes e historial de pagos.</p>
        </div>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openCreate}>
          Nuevo cliente
        </Button>
      </div>

      {message && <Alert severity="success">{message}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}

      <div className="customers-layout">
        <Paper className="admin-panel-card">
          <h2>Clientes</h2>
          <Stack className="customer-list">
            {customers.length === 0 ? (
              <Typography className="empty-state">Todavía no hay clientes cargados.</Typography>
            ) : (
              paginatedCustomers.map((customer) => (
                <button
                  key={customer.id}
                  type="button"
                  className={`customer-card ${selectedCustomerId === customer.id ? "customer-card--active" : ""}`}
                  onClick={() => setSelectedCustomerId(customer.id)}
                >
                  <strong>{customer.fullName}</strong>
                  <span>{customer.phone || "Sin celular"} {customer.dni ? `- DNI ${customer.dni}` : ""}</span>
                  <b>{formatCurrency(customer.pendingBalance)}</b>
                </button>
              ))
            )}
          </Stack>
          <CustomPagination page={customersPage} totalPages={customersPageCount} onPageChange={setCustomersPage} />
        </Paper>

        <Paper className="admin-panel-card">
          <div className="customer-detail-heading">
            <div>
              <h2>{selectedCustomer?.fullName ?? "Seleccioná un cliente"}</h2>
              {selectedCustomer && <p>Saldo pendiente: {formatCurrency(selectedCustomer.pendingBalance)}</p>}
            </div>
            {selectedCustomer && (
              <Stack direction="row" className="customer-actions">
                <Button startIcon={<EditIcon />} onClick={() => openEdit(selectedCustomer)}>
                  Editar
                </Button>
                <Button variant="contained" startIcon={<PaymentsIcon />} onClick={() => setPaymentDialogOpen(true)}>
                  Registrar pago
                </Button>
                <Button color="error" startIcon={<DeleteIcon />} onClick={() => removeCustomer(selectedCustomer)} disabled={isSaving}>
                  Eliminar cliente
                </Button>
              </Stack>
            )}
          </div>

          {selectedCustomer && (
            <div className="customer-history">
              <h3>Ventas en cuenta corriente</h3>
              {customerSales.length === 0 ? (
                <p className="empty-state">Este cliente no tiene ventas registradas.</p>
              ) : (
                paginatedCustomerSales.map((sale) => (
                  <article key={sale.id} className="movement-card">
                    <div>
                      <strong>{new Date(sale.saleDate).toLocaleString("es-AR")}</strong>
                      <span>{sale.status}</span>
                    </div>
                    <p>{sale.items.map((item) => `${item.productName} x${item.quantity}`).join(", ")}</p>
                    <b>{formatCurrency(sale.pendingAmount)} pendiente</b>
                  </article>
                ))
              )}
              <CustomPagination page={salesPage} totalPages={salesPageCount} onPageChange={setSalesPage} />

              <h3>Pagos</h3>
              {customerPayments.length === 0 ? (
                <p className="empty-state">Todavía no hay pagos registrados.</p>
              ) : (
                paginatedCustomerPayments.map((payment) => (
                  <article key={payment.id} className="movement-card movement-card--payment">
                    <div>
                      <strong>{new Date(payment.paymentDate).toLocaleString("es-AR")}</strong>
                      <span>{payment.paymentMethod}</span>
                    </div>
                    <p>{payment.note}</p>
                    <b>{formatCurrency(payment.amount)}</b>
                  </article>
                ))
              )}
              <CustomPagination page={paymentsPage} totalPages={paymentsPageCount} onPageChange={setPaymentsPage} />
            </div>
          )}
        </Paper>
      </div>

      <Dialog open={customerDialogOpen} onClose={() => setCustomerDialogOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveCustomer}>
          <DialogTitle>{editingCustomer ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
          <DialogContent className="form-grid form-grid--single">
            <TextField label="Nombre y apellido" value={customerForm.fullName} onChange={(event) => setCustomerForm({ ...customerForm, fullName: event.target.value })} required fullWidth />
            <TextField label="Celular" value={customerForm.phone} onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })} fullWidth />
            <TextField label="DNI" value={customerForm.dni} onChange={(event) => setCustomerForm({ ...customerForm, dni: event.target.value })} fullWidth />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCustomerDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSaving}>Guardar</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={savePayment}>
          <DialogTitle>Registrar pago</DialogTitle>
          <DialogContent className="form-grid form-grid--single">
            <TextField label="Monto abonado" type="number" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} required fullWidth />
            <TextField select label="Método de pago" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)} fullWidth>
              {paymentMethods.map((method) => <MenuItem key={method.value} value={method.value}>{method.label}</MenuItem>)}
            </TextField>
            <TextField label="Nota" value={paymentNote} onChange={(event) => setPaymentNote(event.target.value)} multiline minRows={3} fullWidth />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPaymentDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSaving}>Registrar pago</Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
