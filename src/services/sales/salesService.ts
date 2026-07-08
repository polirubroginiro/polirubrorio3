import { isSupabaseConfigured, supabase } from "../supabase/client";
import type {
  AccountPayment,
  CartSaleItem,
  Customer,
  CustomerForm,
  PaymentMethod,
  Sale,
  SaleItem,
  SaleStatus
} from "../../types";

type CustomerRow = {
  id: string;
  full_name: string;
  phone: string | null;
  dni: string | null;
  pending_balance?: number | null;
  created_at: string;
};

type SaleItemRow = {
  id: string;
  sale_id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
};

type SaleRow = {
  id: string;
  customer_id: string | null;
  total: number;
  paid_amount: number;
  pending_amount: number;
  payment_method: PaymentMethod;
  status: SaleStatus;
  sale_date: string;
  created_at: string;
  customers?: Pick<CustomerRow, "full_name"> | null;
  sale_items?: SaleItemRow[];
};

type PaymentRow = {
  id: string;
  customer_id: string;
  sale_id: string | null;
  amount: number;
  payment_method: PaymentMethod;
  payment_date: string;
  note: string | null;
  created_at: string;
};

const mapCustomer = (row: CustomerRow): Customer => ({
  id: row.id,
  fullName: row.full_name,
  phone: row.phone ?? "",
  dni: row.dni ?? "",
  pendingBalance: Number(row.pending_balance ?? 0),
  createdAt: row.created_at
});

const mapSaleItem = (row: SaleItemRow): SaleItem => ({
  id: row.id,
  saleId: row.sale_id,
  productId: row.product_id,
  productName: row.product_name,
  quantity: Number(row.quantity),
  unitPrice: Number(row.unit_price),
  subtotal: Number(row.subtotal),
  createdAt: row.created_at
});

const mapSale = (row: SaleRow): Sale => ({
  id: row.id,
  customerId: row.customer_id,
  customerName: row.customers?.full_name ?? "",
  total: Number(row.total),
  paidAmount: Number(row.paid_amount),
  pendingAmount: Number(row.pending_amount),
  paymentMethod: row.payment_method,
  status: row.status,
  saleDate: row.sale_date,
  createdAt: row.created_at,
  items: (row.sale_items ?? []).map(mapSaleItem)
});

const mapPayment = (row: PaymentRow): AccountPayment => ({
  id: row.id,
  customerId: row.customer_id,
  saleId: row.sale_id,
  amount: Number(row.amount),
  paymentMethod: row.payment_method,
  paymentDate: row.payment_date,
  note: row.note ?? "",
  createdAt: row.created_at
});

export async function listCustomers(): Promise<Customer[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("customers_with_balance")
    .select("*")
    .order("full_name");

  if (error) throw error;
  return (data ?? []).map(mapCustomer);
}

export async function createCustomer(customer: CustomerForm): Promise<Customer> {
  const { data, error } = await supabase
    .from("customers")
    .insert({
      full_name: customer.fullName.trim(),
      phone: customer.phone.trim() || null,
      dni: customer.dni.trim() || null
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapCustomer({ ...data, pending_balance: 0 });
}

export async function updateCustomer(id: string, customer: CustomerForm): Promise<Customer> {
  const { data, error } = await supabase
    .from("customers")
    .update({
      full_name: customer.fullName.trim(),
      phone: customer.phone.trim() || null,
      dni: customer.dni.trim() || null
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw error;
  return mapCustomer({ ...data, pending_balance: 0 });
}

export async function deleteCustomerById(id: string): Promise<void> {
  const { error } = await supabase
    .from("customers")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function listSales(): Promise<Sale[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("sales")
    .select("*, customers(full_name), sale_items(*)")
    .order("sale_date", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapSale);
}

export async function listAccountPayments(): Promise<AccountPayment[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from("account_payments")
    .select("*")
    .order("payment_date", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapPayment);
}

export async function registerSale(input: {
  customerId: string | null;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  items: CartSaleItem[];
}): Promise<string> {
  const { data, error } = await supabase.rpc("register_sale", {
    p_customer_id: input.customerId,
    p_payment_method: input.paymentMethod,
    p_paid_amount: input.paidAmount,
    p_items: input.items.map((item) => ({
      product_id: item.productId,
      product_name: item.productName,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      subtotal: item.subtotal
    }))
  });

  if (error) throw error;
  return data as string;
}

export async function recordAccountPayment(input: {
  customerId: string;
  saleId: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  note: string;
}): Promise<string> {
  const { data, error } = await supabase.rpc("record_account_payment", {
    p_customer_id: input.customerId,
    p_sale_id: input.saleId,
    p_amount: input.amount,
    p_payment_method: input.paymentMethod,
    p_note: input.note.trim() || null
  });

  if (error) throw error;
  return data as string;
}

export async function deleteSaleMovement(id: string): Promise<void> {
  const { error } = await supabase.rpc("delete_sale_movement", {
    p_sale_id: id
  });

  if (error) throw error;
}

export async function deleteAccountPaymentMovement(id: string): Promise<void> {
  const { error } = await supabase.rpc("delete_account_payment_movement", {
    p_payment_id: id
  });

  if (error) throw error;
}
