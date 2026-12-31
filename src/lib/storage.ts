import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import type { Transaction, TransactionType, Wallet } from "../types";
import { tanggalLokalHariIni, tanggalValid } from "./format";
import { KATEGORI_PEMASUKAN, KATEGORI_PENGELUARAN } from "../types";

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

export interface BackupData {
  wallets: Wallet[];
  transactions: Transaction[];
}

export function parseBackup(teks: string): BackupData {
  let mentah: unknown;
  try {
    mentah = JSON.parse(teks);
  } catch {
    throw new Error("File bukan JSON yang valid.");
  }

  if (!mentah || typeof mentah !== "object") {
    throw new Error("Format file backup tidak dikenali.");
  }
  const obj = mentah as Record<string, unknown>;
  if (!Array.isArray(obj.wallets) || !Array.isArray(obj.transactions)) {
    throw new Error("File backup harus berisi daftar wallets dan transactions.");
  }

  const idsDompet = new Set<string>();
  const wallets: Wallet[] = obj.wallets.map((item, indeks) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Data dompet ke-${indeks + 1} tidak valid.`);
    }
    const w = item as Record<string, unknown>;
    if (
      typeof w.id !== "string" ||
      !w.id ||
      typeof w.name !== "string" ||
      !w.name.trim() ||
      typeof w.initialBalance !== "number" ||
      !Number.isInteger(w.initialBalance) ||
      typeof w.createdAt !== "string"
    ) {
      throw new Error(`Data dompet ke-${indeks + 1} tidak lengkap atau tidak valid.`);
    }
    if (idsDompet.has(w.id)) throw new Error("Ada ID dompet yang duplikat.");
    idsDompet.add(w.id);
    return {
      id: w.id,
      name: w.name,
      initialBalance: w.initialBalance,
      createdAt: w.createdAt,
    };
  });

  const idsTransaksi = new Set<string>();
  const kategoriSah = new Set<string>([
    ...KATEGORI_PENGELUARAN,
    ...KATEGORI_PEMASUKAN,
  ]);
  const transactions: Transaction[] = obj.transactions.map((item, indeks) => {
    if (!item || typeof item !== "object") {
      throw new Error(`Data transaksi ke-${indeks + 1} tidak valid.`);
    }
    const t = item as Record<string, unknown>;
    if (
      typeof t.id !== "string" ||
      !t.id ||
      typeof t.walletId !== "string" ||
      !idsDompet.has(t.walletId) ||
      (t.type !== "income" && t.type !== "expense") ||
      typeof t.amount !== "number" ||
      !Number.isInteger(t.amount) ||
      t.amount <= 0 ||
      typeof t.category !== "string" ||
      !kategoriSah.has(t.category) ||
      typeof t.note !== "string" ||
      t.note.length > 100 ||
      typeof t.date !== "string" ||
      !tanggalValid(t.date) ||
      t.date > tanggalLokalHariIni() ||
      typeof t.createdAt !== "string"
    ) {
      throw new Error(`Data transaksi ke-${indeks + 1} tidak lengkap atau tidak valid.`);
    }
    if (idsTransaksi.has(t.id)) throw new Error("Ada ID transaksi yang duplikat.");
    idsTransaksi.add(t.id);
    return {
      id: t.id,
      walletId: t.walletId,
      type: t.type,
      amount: t.amount,
      category: t.category,
      note: t.note,
      date: t.date,
      createdAt: t.createdAt,
    };
  });

  return { wallets, transactions };
}

export async function exportData(): Promise<BackupData> {
  const [wallets, transactions] = await Promise.all([getWallets(), getTransactions()]);
  return { wallets, transactions };
}

export async function importData(data: BackupData): Promise<void> {
  const user_id = await userIdSaatIni();
  const UKURAN = 500;

  // Validasi ulang sebelum menghapus data lama
  parseBackup(JSON.stringify(data));

  const { error: hapusTransaksiError } = await supabase
    .from("transactions")
    .delete()
    .eq("user_id", user_id);
  if (hapusTransaksiError) throw hapusTransaksiError;

  const { error: hapusDompetError } = await supabase
    .from("wallets")
    .delete()
    .eq("user_id", user_id);
  if (hapusDompetError) throw hapusDompetError;

  const barisDompet: WalletRow[] = data.wallets.map((w) => ({
    id: w.id,
    user_id,
    name: w.name,
    initial_balance: w.initialBalance,
    created_at: w.createdAt,
  }));
  for (let i = 0; i < barisDompet.length; i += UKURAN) {
    const { error } = await supabase
      .from("wallets")
      .insert(barisDompet.slice(i, i + UKURAN));
    if (error) throw error;
  }

  const barisTransaksi: TransactionRow[] = data.transactions.map((t) => ({
    id: t.id,
    user_id,
    wallet_id: t.walletId,
    type: t.type,
    amount: t.amount,
    category: t.category,
    note: t.note,
    date: t.date,
    created_at: t.createdAt,
  }));
  for (let i = 0; i < barisTransaksi.length; i += UKURAN) {
    const { error } = await supabase
      .from("transactions")
      .insert(barisTransaksi.slice(i, i + UKURAN));
    if (error) throw error;
  }
}
