import type { BusinessSettings, Category, Product, Transaction } from "../types";

const now = new Date().toISOString();

export const defaultCategories: Category[] = [
  { id: "cat-hogar", name: "Hogar", slug: "hogar", createdAt: now },
  { id: "cat-bazar", name: "Bazar", slug: "bazar", createdAt: now },
  { id: "cat-juguetes", name: "Juguetes", slug: "juguetes", createdAt: now },
  { id: "cat-blanqueria", name: "Blanquería", slug: "blanqueria", createdAt: now },
  { id: "cat-limpieza", name: "Limpieza", slug: "limpieza", createdAt: now },
  { id: "cat-ofertas", name: "Ofertas", slug: "ofertas", createdAt: now }
];

export const defaultSettings: BusinessSettings = {
  id: "00000000-0000-0000-0000-000000000001",
  businessName: "Polirubro Rocío",
  slogan: "Variedad, buenos precios y atención personalizada",
  whatsapp: "3571638022",
  instagram: "polirubrorio3",
  address: "Río Tercero, Córdoba",
  openingHours: "Lunes a sábado de 9:00 a 20:00",
  heroTitle: "Todo lo que necesitás, en un solo lugar",
  heroSubtitle:
    "Artículos para el hogar, bazar, juguetes, blanquería y productos de limpieza con atención personalizada y buenos precios.",
  aboutText:
    "Somos un polirubro de cercanía con productos para la casa, regalos, limpieza, bazar y novedades. Te asesoramos por WhatsApp para que encuentres justo lo que necesitás.",
  createdAt: now,
  updatedAt: now
};

export const defaultProducts: Product[] = [
  {
    id: "p-1",
    name: "Set de repasadores premium",
    categoryId: "cat-blanqueria",
    categoryName: "Blanquería",
    price: 4200,
    stock: 8,
    imageUrl: "https://images.unsplash.com/photo-1604335399105-a0c585fd81a1?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Repasadores suaves, absorbentes y listos para uso diario.",
    stockStatus: "in_stock",
    isFeatured: true,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-2",
    name: "Organizador multiuso",
    categoryId: "cat-hogar",
    categoryName: "Hogar",
    price: 6900,
    stock: 5,
    imageUrl: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Ideal para ordenar baño, cocina, lavadero o dormitorio.",
    stockStatus: "in_stock",
    isFeatured: true,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-3",
    name: "Botella deportiva infantil",
    categoryId: "cat-juguetes",
    categoryName: "Juguetes",
    price: 5500,
    stock: 6,
    imageUrl: "https://images.unsplash.com/photo-1596464716127-f2a82984de30?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Diseño colorido, práctico y cómodo para llevar a todos lados.",
    stockStatus: "in_stock",
    isFeatured: false,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-4",
    name: "Vaso térmico con tapa",
    categoryId: "cat-bazar",
    categoryName: "Bazar",
    price: 7600,
    stock: 2,
    imageUrl: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Conserva bebidas frías o calientes por más tiempo.",
    stockStatus: "low_stock",
    isFeatured: true,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-5",
    name: "Kit limpieza hogar",
    categoryId: "cat-limpieza",
    categoryName: "Limpieza",
    price: 9800,
    stock: 4,
    imageUrl: "https://images.unsplash.com/photo-1585421514738-01798e348b17?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Productos seleccionados para una limpieza completa.",
    stockStatus: "in_stock",
    isFeatured: false,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  },
  {
    id: "p-6",
    name: "Manta soft queen",
    categoryId: "cat-blanqueria",
    categoryName: "Blanquería",
    price: 18900,
    stock: 1,
    imageUrl: "https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=80",
    images: [],
    description: "Suave, calentita y con colores delicados para el hogar.",
    stockStatus: "low_stock",
    isFeatured: true,
    isVisible: true,
    createdAt: now,
    updatedAt: now
  }
];

export const defaultFinanceEntries: Transaction[] = [
  {
    id: "f-1",
    type: "income",
    title: "Ventas del día",
    amount: 34500,
    category: "Ventas mostrador",
    description: "Ventas del día",
    date: new Date().toISOString().slice(0, 10),
    createdAt: now
  },
  {
    id: "f-2",
    type: "expense",
    title: "Reposición de mercadería",
    amount: 12200,
    category: "Reposición",
    description: "Compra de productos de limpieza",
    date: new Date().toISOString().slice(0, 10),
    createdAt: now
  },
  {
    id: "f-3",
    type: "expense",
    title: "Packaging",
    amount: 4500,
    category: "Servicios",
    description: "Gasto de packaging y bolsas",
    date: new Date().toISOString().slice(0, 10),
    createdAt: now
  }
];
