import type { Transaction, TransactionType, Wallet } from "../types";

export function totalTipe(transactions: Transaction[], type: TransactionType): number {
  let total = 0;
  for (const t of transactions) {
    if (t.type === type) total += t.amount;
  }
  return total;
}

export function saldoDompet(wallet: Wallet, transactions: Transaction[]): number {
  const milikDompet = transactions.filter((t) => t.walletId === wallet.id);
  return (
    wallet.initialBalance +
    totalTipe(milikDompet, "income") -
    totalTipe(milikDompet, "expense")
  );
}

export function totalSaldo(wallets: Wallet[], transactions: Transaction[]): number {
  return wallets.reduce((total, wallet) => total + saldoDompet(wallet, transactions), 0);
}

export function urutTerbaru(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export interface TotalHarian {
  masuk: number;
  keluar: number;
}

export function totalHarian(transactions: Transaction[]): Map<string, TotalHarian> {
  const hasil = new Map<string, TotalHarian>();
  for (const t of transactions) {
    const acc = hasil.get(t.date) ?? { masuk: 0, keluar: 0 };
    if (t.type === "income") acc.masuk += t.amount;
    else acc.keluar += t.amount;
    hasil.set(t.date, acc);
  }
  return hasil;
}

export function transaksiBulan(
  transactions: Transaction[],
  tahun: number,
  bulan: number,
): Transaction[] {
  const awal = `${tahun}-${String(bulan).padStart(2, "0")}`;
  return transactions.filter((t) => t.date.startsWith(awal));
}
