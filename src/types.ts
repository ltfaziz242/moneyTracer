export type TransactionType = "income" | "expense";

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
