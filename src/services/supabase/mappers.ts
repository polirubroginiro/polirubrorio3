import type { BusinessSettings, Category, Product, StockStatus, Transaction } from "../../types";

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
};

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock?: number | null;
  image_url: string | null;
  category_id: string;
  stock_status: StockStatus;
  is_featured: boolean;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  categories?: Pick<CategoryRow, "name"> | null;
};

type TransactionRow = {
  id: string;
  type: "income" | "expense";
  title: string;
  description: string | null;
  amount: number;
  date: string;
  category: string;
  created_at: string;
};

type SettingsRow = {
  id: string;
  business_name: string;
  slogan: string | null;
  whatsapp: string;
  instagram: string | null;
  address: string | null;
  opening_hours: string | null;
  hero_title: string;
  hero_subtitle: string | null;
  about_text: string | null;
  created_at: string;
  updated_at: string;
};

export const mapCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  createdAt: row.created_at
});

export const mapProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name,
  description: row.description ?? "",
  price: Number(row.price),
  stock: Number(row.stock ?? 0),
  imageUrl: row.image_url ?? "",
  categoryId: row.category_id,
  categoryName: row.categories?.name ?? "Sin categoría",
  stockStatus: row.stock_status,
  isFeatured: row.is_featured,
  isVisible: row.is_visible,
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

export const mapTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  type: row.type,
  title: row.title,
  description: row.description ?? "",
  amount: Number(row.amount),
  date: row.date,
  category: row.category,
  createdAt: row.created_at
});

export const mapSettings = (row: SettingsRow): BusinessSettings => ({
  id: row.id,
  businessName: row.business_name,
  slogan: row.slogan ?? "",
  whatsapp: row.whatsapp,
  instagram: row.instagram ?? "",
  address: row.address ?? "",
  openingHours: row.opening_hours ?? "",
  heroTitle: row.hero_title,
  heroSubtitle: row.hero_subtitle ?? "",
  aboutText: row.about_text ?? "",
  createdAt: row.created_at,
  updatedAt: row.updated_at
});

export const productPayload = (product: {
  name: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
  categoryId: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
}) => ({
  name: product.name.trim(),
  description: product.description.trim(),
  price: product.price,
  stock: product.stock,
  image_url: product.imageUrl.trim(),
  category_id: product.categoryId,
  stock_status: product.stockStatus,
  is_featured: product.isFeatured,
  is_visible: product.isVisible
});

export const transactionPayload = (transaction: {
  type: "income" | "expense";
  title: string;
  description: string;
  amount: number;
  date: string;
  category: string;
}) => ({
  type: transaction.type,
  title: transaction.title.trim(),
  description: transaction.description.trim(),
  amount: transaction.amount,
  date: transaction.date,
  category: transaction.category.trim()
});

export const settingsPayload = (settings: BusinessSettings) => ({
  id: settings.id,
  business_name: settings.businessName.trim(),
  slogan: settings.slogan.trim(),
  whatsapp: settings.whatsapp.trim(),
  instagram: settings.instagram.trim(),
  address: settings.address.trim(),
  opening_hours: settings.openingHours.trim(),
  hero_title: settings.heroTitle.trim(),
  hero_subtitle: settings.heroSubtitle.trim(),
  about_text: settings.aboutText.trim()
});
