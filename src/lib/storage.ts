import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { Transaction, TransactionType, Wallet } from "../types";
import { tanggalLokalHariIni, tanggalValid } from "./format";

const BATAS_HALAMAN = 1000;

interface WalletRow {
  id: string;
  user_id: string;
  name: string;
  initial_balance: number;
  created_at: string;
}

interface TransactionRow {
  id: string;
  user_id: string;
  wallet_id: string;
  type: TransactionType;
  amount: number;
  category: string;
  note: string;
  date: string;
  created_at: string;
}

function keWallet(row: WalletRow): Wallet {
  return {
    id: row.id,
    name: row.name,
    initialBalance: row.initial_balance,
    createdAt: row.created_at,
  };
}

function keTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    walletId: row.wallet_id,
    type: row.type,
    amount: row.amount,
    category: row.category,
    note: row.note,
    date: row.date,
    createdAt: row.created_at,
  };
}

async function ambilSemua<T>(
  tabel: "wallets" | "transactions",
  kolom: string,
): Promise<T[]> {
  const hasil: T[] = [];
  let mulai = 0;

  while (true) {
    const { data, error } = await supabase
      .from(tabel)
      .select(kolom)
      .order("created_at", { ascending: false })
      .range(mulai, mulai + BATAS_HALAMAN - 1);
    if (error) throw error;

    const baris = (data ?? []) as T[];
    hasil.push(...baris);
    if (baris.length < BATAS_HALAMAN) break;
    mulai += BATAS_HALAMAN;
  }

  return hasil;
}

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function onAuthChange(callback: (user: User | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session?.user ?? null);
  });
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<User> {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getWallets(): Promise<Wallet[]> {
  const rows = await ambilSemua<WalletRow>(
    "wallets",
    "id, user_id, name, initial_balance, created_at",
  );
  return rows.map(keWallet);
}

export async function getTransactions(): Promise<Transaction[]> {
  const rows = await ambilSemua<TransactionRow>(
    "transactions",
    "id, user_id, wallet_id, type, amount, category, note, date, created_at",
  );
  return rows.map(keTransaction);
}

async function userIdSaatIni(): Promise<string> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) throw error;
  if (!user) throw new Error("Sesi berakhir. Silakan masuk lagi.");
  return user.id;
}

export async function createWallet(name: string, initialBalance: number): Promise<Wallet> {
  const user_id = await userIdSaatIni();
  const { data, error } = await supabase
    .from("wallets")
    .insert({ user_id, name, initial_balance: initialBalance })
    .select("id, user_id, name, initial_balance, created_at")
    .single();
  if (error) throw error;
  return keWallet(data as WalletRow);
}

export async function updateWallet(
  id: string,
  name: string,
  initialBalance: number,
): Promise<void> {
  const { error } = await supabase
    .from("wallets")
    .update({ name, initial_balance: initialBalance })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteWallet(id: string): Promise<void> {
  const transaksi = await getTransactions();
  if (transaksi.some((t) => t.walletId === id)) {
    throw new Error("Dompet tidak bisa dihapus karena masih punya transaksi.");
  }
  const { error } = await supabase.from("wallets").delete().eq("id", id);
  if (error) throw error;
}

export type InputTransaksi = Omit<Transaction, "id" | "createdAt">;

function validasiTransaksi(input: InputTransaksi): void {
  if (!Number.isInteger(input.amount) || input.amount <= 0) {
    throw new Error("Nominal harus angka bulat lebih dari 0.");
  }
  if (!tanggalValid(input.date)) {
    throw new Error("Tanggal tidak valid.");
  }
  if (input.date > tanggalLokalHariIni()) {
    throw new Error("Transaksi bertanggal masa depan tidak diperbolehkan.");
  }
  if (input.note.length > 100) {
    throw new Error("Catatan maksimal 100 karakter.");
  }
}

export async function createTransaction(input: InputTransaksi): Promise<Transaction> {
  validasiTransaksi(input);
  const user_id = await userIdSaatIni();
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id,
      wallet_id: input.walletId,
      type: input.type,
      amount: input.amount,
      category: input.category,
      note: input.note,
      date: input.date,
    })
    .select("id, user_id, wallet_id, type, amount, category, note, date, created_at")
    .single();
  if (error) throw error;
  return keTransaction(data as TransactionRow);
}

export async function updateTransaction(id: string, input: InputTransaksi): Promise<void> {
  validasiTransaksi(input);
  const { error } = await supabase
    .from("transactions")
    .update({
      wallet_id: input.walletId,
      type: input.type,
      amount: input.amount,
      category: input.category,
      note: input.note,
      date: input.date,
    })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteTransaction(id: string): Promise<void> {
  const { error } = await supabase.from("transactions").delete().eq("id", id);
  if (error) throw error;
}
