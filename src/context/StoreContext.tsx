import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { defaultCategories, defaultFinanceEntries, defaultProducts, defaultSettings } from "../data/defaultData";
import type {
  BusinessSettings,
  Category,
  CategoryForm,
  Product,
  ProductForm,
  Transaction,
  TransactionForm
} from "../types";
import {
  createCategory,
  deleteCategoryById,
  listCategories,
  updateCategoryById
} from "../services/categories/categoriesService";
import {
  createProduct,
  deleteProductById,
  listProducts,
  updateProductById
} from "../services/products/productsService";
import {
  createTransaction,
  deleteTransactionById,
  listTransactions,
  updateTransactionById
} from "../services/transactions/transactionsService";
import { getBusinessSettings, upsertBusinessSettings } from "../services/settings/settingsService";
import { isSupabaseConfigured, supabaseConfigError } from "../services/supabase/client";

export type StoreContextValue = {
  products: Product[];
  visibleProducts: Product[];
  categories: Category[];
  financeEntries: Transaction[];
  settings: BusinessSettings;
  isLoading: boolean;
  error: string | null;
  isReadOnlyDemo: boolean;
  refreshStore: (includePrivateData?: boolean) => Promise<void>;
  addProduct: (product: ProductForm) => Promise<void>;
  updateProduct: (id: string, product: ProductForm) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  addCategory: (category: CategoryForm) => Promise<void>;
  updateCategory: (id: string, category: CategoryForm) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  addFinanceEntry: (entry: TransactionForm) => Promise<void>;
  updateFinanceEntry: (id: string, entry: TransactionForm) => Promise<void>;
  deleteFinanceEntry: (id: string) => Promise<void>;
  updateSettings: (settings: BusinessSettings) => Promise<void>;
};

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const friendlyError = () => "Ocurrió un error inesperado. Contactate con soporte.";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(defaultProducts);
  const [categories, setCategories] = useState<Category[]>(defaultCategories);
  const [financeEntries, setFinanceEntries] = useState<Transaction[]>(defaultFinanceEntries);
  const [settings, setSettings] = useState<BusinessSettings>(defaultSettings);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshStore = useCallback(async (includePrivateData = false) => {
    setIsLoading(true);
    setError(null);

    if (!isSupabaseConfigured) {
      setProducts(defaultProducts);
      setCategories(defaultCategories);
      setFinanceEntries(defaultFinanceEntries);
      setSettings(defaultSettings);
      setError(`${supabaseConfigError} Se estan mostrando datos de ejemplo.`);
      setIsLoading(false);
      return;
    }

    try {
      const [productsData, categoriesData, transactionsData, settingsData] = await Promise.all([
        listProducts(),
        listCategories(),
        includePrivateData ? listTransactions() : Promise.resolve(defaultFinanceEntries),
        getBusinessSettings()
      ]);

      setProducts(productsData);
      setCategories(categoriesData);
      setFinanceEntries(transactionsData);
      setSettings(settingsData ?? defaultSettings);
    } catch {
      setError(friendlyError());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshStore();
  }, [refreshStore]);

  const runMutation = useCallback(
    async (mutation: () => Promise<void>) => {
      setError(null);

      if (!isSupabaseConfigured) {
        setError(supabaseConfigError ?? "Configura Supabase antes de guardar cambios.");
        return;
      }

      try {
        await mutation();
      } catch (currentError) {
        setError(friendlyError());
        throw currentError;
      }
    },
    []
  );

  const value = useMemo<StoreContextValue>(() => {
    const visibleProducts = products.filter((product) => product.isVisible);

    return {
      products,
      visibleProducts,
      categories,
      financeEntries,
      settings,
      isLoading,
      error,
      isReadOnlyDemo: !isSupabaseConfigured,
      refreshStore,
      addProduct: (product) =>
        runMutation(async () => {
          const created = await createProduct(product);
          setProducts((current) => [created, ...current]);
        }),
      updateProduct: (id, product) =>
        runMutation(async () => {
          const updated = await updateProductById(id, product);
          setProducts((current) => current.map((item) => (item.id === id ? updated : item)));
        }),
      deleteProduct: (id) =>
        runMutation(async () => {
          await deleteProductById(id);
          setProducts((current) => current.filter((item) => item.id !== id));
        }),
      addCategory: (category) =>
        runMutation(async () => {
          const created = await createCategory(category);
          setCategories((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name)));
        }),
      updateCategory: (id, category) =>
        runMutation(async () => {
          const updated = await updateCategoryById(id, category);
          setCategories((current) => current.map((item) => (item.id === id ? updated : item)));
          setProducts((current) =>
            current.map((product) =>
              product.categoryId === id ? { ...product, categoryName: updated.name } : product
            )
          );
        }),
      deleteCategory: (id) =>
        runMutation(async () => {
          await deleteCategoryById(id);
          setCategories((current) => current.filter((item) => item.id !== id));
        }),
      addFinanceEntry: (entry) =>
        runMutation(async () => {
          const created = await createTransaction(entry);
          setFinanceEntries((current) => [created, ...current]);
        }),
      updateFinanceEntry: (id, entry) =>
        runMutation(async () => {
          const updated = await updateTransactionById(id, entry);
          setFinanceEntries((current) => current.map((item) => (item.id === id ? updated : item)));
        }),
      deleteFinanceEntry: (id) =>
        runMutation(async () => {
          await deleteTransactionById(id);
          setFinanceEntries((current) => current.filter((item) => item.id !== id));
        }),
      updateSettings: (nextSettings) =>
        runMutation(async () => {
          const updated = await upsertBusinessSettings(nextSettings);
          setSettings(updated);
        })
    };
  }, [categories, error, financeEntries, isLoading, products, refreshStore, runMutation, settings]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore debe usarse dentro de StoreProvider");
  }
  return context;
}
