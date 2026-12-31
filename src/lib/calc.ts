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
