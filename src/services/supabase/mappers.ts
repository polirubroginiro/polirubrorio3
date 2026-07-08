import type { BusinessSettings, Category, Product, ProductImage, StockStatus, Transaction } from "../../types";
import { normalizeProductImageUrl } from "./storageService";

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
  image_url?: string | null;
  image?: string | null;
  photo_url?: string | null;
  thumbnail?: string | null;
  category_id: string;
  stock_status: StockStatus;
  is_featured: boolean;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
  categories?: Pick<CategoryRow, "name"> | null;
  product_images?: ProductImageRow[];
};

export type ProductImageRow = {
  id: string;
  product_id: string;
  image_url: string;
  sort_order: number | null;
  created_at: string;
};

type TransactionRow = {
  id: string;
  type: "income" | "expense";
  title?: string | null;
  concept?: string | null;
  description: string | null;
  note?: string | null;
  amount: number;
  date?: string | null;
  transaction_date?: string | null;
  category?: string | null;
  payment_method?: "cash" | "card" | "transfer" | "account" | null;
  customer_id?: string | null;
  sale_id?: string | null;
  created_at: string;
  customers?: { full_name: string } | null;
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

export const mapProductImage = (row: ProductImageRow): ProductImage => ({
  id: row.id,
  productId: row.product_id,
  imageUrl: normalizeProductImageUrl(row.image_url),
  sortOrder: Number(row.sort_order ?? 0),
  createdAt: row.created_at
});

export const mapProduct = (row: ProductRow): Product => ({
  ...(() => {
    const primaryImageUrl = normalizeProductImageUrl(row.image_url ?? row.image ?? row.photo_url ?? row.thumbnail);
    const gallery = (row.product_images ?? [])
      .map(mapProductImage)
      .filter((image) => image.imageUrl)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const images = gallery.length > 0 ? gallery : primaryImageUrl ? [{
      id: `${row.id}-primary-image`,
      productId: row.id,
      imageUrl: primaryImageUrl,
      sortOrder: 0,
      createdAt: row.created_at
    }] : [];

    return {
      id: row.id,
      name: row.name,
      description: row.description ?? "",
      price: Number(row.price),
      stock: Number(row.stock ?? 0),
      imageUrl: primaryImageUrl || images[0]?.imageUrl || "",
      images,
      categoryId: row.category_id,
      categoryName: row.categories?.name ?? "Sin categoría",
      stockStatus: row.stock_status,
      isFeatured: row.is_featured,
      isVisible: row.is_visible,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  })()
});

export const mapTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  type: row.type,
  title: row.title ?? row.concept ?? "",
  concept: row.concept ?? row.title ?? "",
  description: row.description ?? row.note ?? "",
  note: row.note ?? row.description ?? "",
  amount: Number(row.amount),
  date: (row.transaction_date ?? row.date ?? "").slice(0, 10),
  transactionDate: row.transaction_date ?? row.date ?? row.created_at,
  category: row.category ?? "General",
  paymentMethod: row.payment_method ?? "cash",
  customerId: row.customer_id ?? null,
  customerName: row.customers?.full_name ?? "",
  saleId: row.sale_id ?? null,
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
  imageUrls?: string[];
  categoryId: string;
  stockStatus: StockStatus;
  isFeatured: boolean;
  isVisible: boolean;
}) => ({
  name: product.name.trim(),
  description: product.description.trim(),
  price: product.price,
  stock: product.stock,
  image_url: normalizeProductImageUrl(product.imageUrl),
  category_id: product.categoryId,
  stock_status: product.stockStatus,
  is_featured: product.isFeatured,
  is_visible: product.isVisible
});

export const transactionPayload = (transaction: {
  type: "income" | "expense";
  title: string;
  concept?: string;
  description: string;
  note?: string;
  amount: number;
  date: string;
  transactionDate?: string;
  category: string;
  paymentMethod?: "cash" | "card" | "transfer" | "account";
  customerId?: string | null;
  saleId?: string | null;
}) => ({
  type: transaction.type,
  title: transaction.title.trim(),
  concept: (transaction.concept ?? transaction.title).trim(),
  description: transaction.description.trim(),
  note: (transaction.note ?? transaction.description).trim(),
  amount: transaction.amount,
  date: transaction.date,
  transaction_date: transaction.transactionDate ?? transaction.date,
  category: transaction.category.trim(),
  payment_method: transaction.paymentMethod ?? "cash",
  customer_id: transaction.customerId ?? null,
  sale_id: transaction.saleId ?? null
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
