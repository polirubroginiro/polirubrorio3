import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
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
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import type { CartSaleItem, Customer, CustomerForm, PaymentMethod, Product } from "../../types";
import { useStore } from "../../context/StoreContext";
import { createCustomer, listCustomers, registerSale } from "../../services/sales/salesService";
import { formatCurrency } from "../../utils/format";
import CustomPagination, { getPageCount, getPageItems } from "../../components/CustomPagination";
import "../../styles/AdminPages.scss";

const paymentOptions: Array<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Efectivo" },
  { value: "card", label: "Tarjeta" },
  { value: "transfer", label: "Transferencia" },
  { value: "account", label: "Cuenta corriente / Anotado" }
];

const emptyCustomer: CustomerForm = { fullName: "", phone: "", dni: "" };

const toCartItem = (product: Product): CartSaleItem => ({
  productId: product.id,
  productName: product.name,
  quantity: 1,
  unitPrice: product.price,
  subtotal: product.price
});

export default function AdminSales() {
  const { products, refreshStore } = useStore();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartSaleItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [customerId, setCustomerId] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [customerDialogOpen, setCustomerDialogOpen] = useState(false);
  const [customerForm, setCustomerForm] = useState<CustomerForm>(emptyCustomer);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [productPage, setProductPage] = useState(1);
  const [cartPage, setCartPage] = useState(1);

  useEffect(() => {
    void listCustomers().then(setCustomers).catch(() => setError("No se pudieron cargar los clientes."));
  }, []);

  const availableProducts = useMemo(() => {
    const text = search.trim().toLowerCase();
    return products
      .filter((product) => product.isVisible)
      .filter((product) => !text || `${product.name} ${product.categoryName}`.toLowerCase().includes(text));
  }, [products, search]);
  const productPageCount = getPageCount(availableProducts.length);
  const paginatedProducts = getPageItems(availableProducts, productPage);

  useEffect(() => {
    setProductPage(1);
  }, [search]);

  useEffect(() => {
    if (productPage > productPageCount) setProductPage(productPageCount);
  }, [productPage, productPageCount]);

  const total = cart.reduce((sum, item) => sum + item.subtotal, 0);
  const cartPageCount = getPageCount(cart.length);
  const paginatedCart = getPageItems(cart, cartPage);
  const normalizedPaid = paymentMethod === "account" ? Number(paidAmount || 0) : total;
  const pendingAmount = Math.max(total - normalizedPaid, 0);

  useEffect(() => {
    if (cartPage > cartPageCount) setCartPage(cartPageCount);
  }, [cartPage, cartPageCount]);

  const addProduct = (product: Product) => {
    setError("");
    if (product.stock <= 0) {
      setError("Stock insuficiente.");
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.productId === product.id);
      if (!existing) return [...current, toCartItem(product)];
      if (existing.quantity >= product.stock) {
        setError("Stock insuficiente.");
        return current;
      }
      return current.map((item) =>
        item.productId === product.id
          ? { ...item, quantity: item.quantity + 1, subtotal: (item.quantity + 1) * item.unitPrice }
          : item
      );
    });
  };

  const updateQuantity = (item: CartSaleItem, quantity: number) => {
    const product = products.find((current) => current.id === item.productId);
    const nextQuantity = Math.max(1, Math.floor(quantity || 1));

    if (product && nextQuantity > product.stock) {
      setError("Stock insuficiente.");
      return;
    }

    setError("");
    setCart((current) =>
      current.map((cartItem) =>
        cartItem.productId === item.productId
          ? { ...cartItem, quantity: nextQuantity, subtotal: nextQuantity * cartItem.unitPrice }
          : cartItem
      )
    );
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
      const created = await createCustomer({ ...customerForm, fullName });
      setCustomers((current) => [...current, created].sort((a, b) => a.fullName.localeCompare(b.fullName)));
      setCustomerId(created.id);
      setCustomerDialogOpen(false);
      setCustomerForm(emptyCustomer);
      setMessage("Cliente creado correctamente.");
    } catch {
      setError("No se pudo crear el cliente.");
    } finally {
      setIsSaving(false);
    }
  };

  const confirmSale = async () => {
    setError("");
    setMessage("");

    if (cart.length === 0) {
      setError("Agregá al menos un producto a la venta.");
      return;
    }

    for (const item of cart) {
      const product = products.find((current) => current.id === item.productId);
      if (!product || item.quantity > product.stock) {
        setError("Stock insuficiente.");
        return;
      }
    }

    if (paymentMethod === "account" && !customerId) {
      setError("Seleccioná o creá un cliente para cuenta corriente.");
      return;
    }

    if (paymentMethod === "account" && (Number.isNaN(normalizedPaid) || normalizedPaid < 0 || normalizedPaid > total)) {
      setError("El importe entregado debe estar entre cero y el total.");
      return;
    }

    if (!window.confirm(`Finalizar venta por ${formatCurrency(total)}?`)) return;

    try {
      setIsSaving(true);
      await registerSale({
        customerId: paymentMethod === "account" ? customerId : null,
        paymentMethod,
        paidAmount: normalizedPaid,
        items: cart
      });
      await refreshStore(true);
      setCart([]);
      setPaidAmount("");
      setCustomerId("");
      setPaymentMethod("cash");
      setMessage("Venta registrada correctamente.");
    } catch (currentError) {
      const messageText = currentError instanceof Error ? currentError.message : "";
      setError(messageText.toLowerCase().includes("stock") ? "Stock insuficiente." : "No se pudo registrar la venta.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-page__toolbar">
        <div>
          <span>Ventas</span>
          <h1>Nueva venta</h1>
          <p>Armá un carrito interno, elegí forma de pago y descontá stock automáticamente.</p>
        </div>
      </div>

      {message && <Alert severity="success">{message}</Alert>}
      {error && <Alert severity="error">{error}</Alert>}

      <Box className="sales-layout">
        <Paper className="admin-panel-card sales-products">
          <h2>Productos</h2>
          <TextField
            label="Buscar producto"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            fullWidth
            className="admin-search"
          />
          <div className="sales-product-grid">
            {paginatedProducts.map((product) => (
              <article key={product.id} className="sales-product-card">
                <div>
                  <strong>{product.name}</strong>
                  <span>{product.categoryName}</span>
                </div>
                <Chip size="small" label={product.stock > 0 ? `Stock ${product.stock}` : "Sin stock"} />
                <b>{formatCurrency(product.price)}</b>
                <Button
                  variant="outlined"
                  startIcon={<AddShoppingCartIcon />}
                  onClick={() => addProduct(product)}
                  disabled={product.stock <= 0 || isSaving}
                >
                  Agregar
                </Button>
              </article>
            ))}
          </div>
          <CustomPagination page={productPage} totalPages={productPageCount} onPageChange={setProductPage} />
        </Paper>

        <Paper className="admin-panel-card sales-cart">
          <h2>Carrito</h2>
          {cart.length === 0 ? (
            <Typography className="empty-state">Todavía no agregaste productos.</Typography>
          ) : (
            <Stack className="sales-cart-list">
              {paginatedCart.map((item) => (
                <article key={item.productId} className="sales-cart-item">
                  <div>
                    <strong>{item.productName}</strong>
                    <span>{formatCurrency(item.unitPrice)} c/u</span>
                  </div>
                  <TextField
                    label="Cantidad"
                    type="number"
                    value={item.quantity}
                    onChange={(event) => updateQuantity(item, Number(event.target.value))}
                    size="small"
                    slotProps={{ htmlInput: { min: 1, step: 1 } }}
                  />
                  <b>{formatCurrency(item.subtotal)}</b>
                  <Button color="error" startIcon={<DeleteIcon />} onClick={() => setCart((current) => current.filter((cartItem) => cartItem.productId !== item.productId))}>
                    Quitar
                  </Button>
                </article>
              ))}
            </Stack>
          )}
          <CustomPagination page={cartPage} totalPages={cartPageCount} onPageChange={setCartPage} />

          <div className="sales-total">
            <span>Total</span>
            <strong>{formatCurrency(total)}</strong>
          </div>

          <Stack className="sales-payment">
            <TextField
              select
              label="Método de pago"
              value={paymentMethod}
              onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
              fullWidth
            >
              {paymentOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            {paymentMethod === "account" && (
              <>
                <Stack direction="row" className="sales-customer-row">
                  <TextField
                    select
                    label="Cliente"
                    value={customerId}
                    onChange={(event) => setCustomerId(event.target.value)}
                    fullWidth
                  >
                    {customers.map((customer) => (
                      <MenuItem key={customer.id} value={customer.id}>
                        {customer.fullName}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button variant="outlined" startIcon={<PersonAddIcon />} onClick={() => setCustomerDialogOpen(true)}>
                    Crear
                  </Button>
                </Stack>
                <TextField
                  label="Entrega / paga ahora"
                  type="number"
                  value={paidAmount}
                  onChange={(event) => setPaidAmount(event.target.value)}
                  fullWidth
                  slotProps={{ htmlInput: { min: 0, max: total, step: "0.01" } }}
                />
                <div className="sales-total sales-total--pending">
                  <span>Pendiente</span>
                  <strong>{formatCurrency(pendingAmount)}</strong>
                </div>
              </>
            )}

            <Button
              variant="contained"
              size="large"
              startIcon={<PointOfSaleIcon />}
              onClick={confirmSale}
              disabled={isSaving || cart.length === 0}
            >
              {isSaving ? "Registrando..." : "Finalizar venta"}
            </Button>
          </Stack>
        </Paper>
      </Box>

      <Dialog open={customerDialogOpen} onClose={() => setCustomerDialogOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={saveCustomer}>
          <DialogTitle>Nuevo cliente</DialogTitle>
          <DialogContent className="form-grid form-grid--single">
            <TextField
              label="Nombre y apellido"
              value={customerForm.fullName}
              onChange={(event) => setCustomerForm({ ...customerForm, fullName: event.target.value })}
              required
              fullWidth
            />
            <TextField
              label="Celular"
              value={customerForm.phone}
              onChange={(event) => setCustomerForm({ ...customerForm, phone: event.target.value })}
              fullWidth
            />
            <TextField
              label="DNI"
              value={customerForm.dni}
              onChange={(event) => setCustomerForm({ ...customerForm, dni: event.target.value })}
              fullWidth
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCustomerDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={isSaving}>Crear cliente</Button>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
}
