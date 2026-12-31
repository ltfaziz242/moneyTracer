export type TransactionType = "income" | "expense";

export const KATEGORI_PENGELUARAN = [
  "Makan & Minum",
  "Transportasi",
  "Belanja",
  "Tagihan",
  "Hiburan",
  "Kesehatan",
  "Lainnya",
] as const;

export const KATEGORI_PEMASUKAN = ["Gaji", "Bonus", "Lainnya"] as const;

export const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export interface Wallet {
  id: string;
  name: string;
  initialBalance: number; // Rupiah, bilangan bulat
  createdAt: string; // ISO datetime
}

export interface Transaction {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number; // selalu positif
  category: string;
  note: string;
  date: string; // YYYY-MM-DD, waktu lokal
  createdAt: string; // ISO datetime
}
