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
  categoryId: string;
  categoryName: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FinanceType = "income" | "expense";

export type Transaction = {
  id: string;
  type: FinanceType;
  title: string;
  description: string;
  amount: number;
  date: string;
  category: string;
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
  categoryId: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
};

export type CategoryForm = Pick<Category, "name" | "slug">;
export type TransactionForm = Omit<Transaction, "id" | "createdAt">;
export type BusinessSettingsForm = Omit<BusinessSettings, "createdAt" | "updatedAt">;

export type FinanceEntry = Transaction;
export type FinanceForm = TransactionForm;
export type StoreSettings = BusinessSettings;
