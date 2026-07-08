import type { User } from "@supabase/supabase-js";

export type StockStatus = "in_stock" | "low_stock" | "out_of_stock";

export type Category = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  images: ProductImage[];
  categoryId: string;
  categoryName: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProductImage = {
  id: string;
  productId: string;
  imageUrl: string;
  sortOrder: number;
  createdAt: string;
};

export type FinanceType = "income" | "expense";
export type PaymentMethod = "cash" | "card" | "transfer" | "account";
export type SaleStatus = "pagado" | "parcial" | "pendiente" | "cancelado";

export type Transaction = {
  id: string;
  type: FinanceType;
  title: string;
  concept?: string;
  description: string;
  note?: string;
  amount: number;
  date: string;
  transactionDate?: string;
  category: string;
  paymentMethod?: PaymentMethod;
  customerId?: string | null;
  customerName?: string;
  saleId?: string | null;
  createdAt: string;
};

export type BusinessSettings = {
  id: string;
  businessName: string;
  slogan: string;
  whatsapp: string;
  instagram: string;
  address: string;
  openingHours: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminUser = User;

export type ProductForm = {
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  imageUrls: string[];
  categoryId: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
};

export type CategoryForm = Pick<Category, "name" | "slug">;
export type TransactionForm = Omit<Transaction, "id" | "createdAt">;
export type BusinessSettingsForm = Omit<BusinessSettings, "createdAt" | "updatedAt">;

export type Customer = {
  id: string;
  fullName: string;
  phone: string;
  dni: string;
  pendingBalance: number;
  createdAt: string;
};

export type CustomerForm = {
  fullName: string;
  phone: string;
  dni: string;
};

export type SaleItem = {
  id: string;
  saleId: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  createdAt: string;
};

export type Sale = {
  id: string;
  customerId: string | null;
  customerName: string;
  total: number;
  paidAmount: number;
  pendingAmount: number;
  paymentMethod: PaymentMethod;
  status: SaleStatus;
  saleDate: string;
  createdAt: string;
  items: SaleItem[];
};

export type AccountPayment = {
  id: string;
  customerId: string;
  saleId: string | null;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  note: string;
  createdAt: string;
};

export type CartSaleItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type FinanceEntry = Transaction;
export type FinanceForm = TransactionForm;
export type StoreSettings = BusinessSettings;
