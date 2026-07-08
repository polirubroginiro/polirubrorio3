import { isSupabaseConfigured, supabase } from "../supabase/client";
import { mapTransaction, transactionPayload } from "../supabase/mappers";
import type { Transaction, TransactionForm } from "../../types";

export async function listTransactions(): Promise<Transaction[]> {
  if (!isSupabaseConfigured) return [];

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return [];

  const { data, error } = await supabase
    .from("transactions")
    .select("*, customers(full_name)")
    .order("transaction_date", { ascending: false });
  if (error && error.message.toLowerCase().includes("transaction_date")) {
    const fallback = await supabase.from("transactions").select("*").order("date", { ascending: false });
    if (fallback.error) {
      console.error("Supabase transactions error:", fallback.error);
      throw fallback.error;
    }
    return (fallback.data ?? []).map(mapTransaction);
  }

  if (error) {
    console.error("Supabase transactions error:", error);
    throw error;
  }
  return (data ?? []).map(mapTransaction);
}

export async function createTransaction(transaction: TransactionForm): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .insert(transactionPayload(transaction))
    .select("*")
    .single();

  if (error) {
    console.error("Supabase transactions error:", error);
    throw error;
  }
  return mapTransaction(data);
}

export async function updateTransactionById(id: string, transaction: TransactionForm): Promise<Transaction> {
  const { data, error } = await supabase
    .from("transactions")
    .update(transactionPayload(transaction))
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    console.error("Supabase transactions error:", error);
    throw error;
  }
  return mapTransaction(data);
}

export async function deleteTransactionById(id: string): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) {
    console.error("Supabase transactions error:", error);
    throw error;
  }
}
