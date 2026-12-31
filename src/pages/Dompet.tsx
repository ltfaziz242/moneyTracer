import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { SARAN_DOMPET, WalletIcon } from "../components/WalletIcon";
import { saldoDompet, totalSaldo } from "../lib/calc";
import { formatRupiah, tanggalLokalHariIni } from "../lib/format";
import {
  createWallet,
  deleteWallet,
  exportData,
  getTransactions,
  getWallets,
  importData,
  parseBackup,
  updateWallet,
} from "../lib/storage";
import type { Transaction, Wallet } from "../types";

const KELAS_INPUT =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100";

interface FormDompet {
  id: string | null; // null = tambah dompet baru
  name: string;
  initialBalance: string;
}

function pesanError(error: unknown): string {
  const pesan = error instanceof Error ? error.message : "";
  if (pesan.includes("punya transaksi")) return pesan;
  if (pesan.includes("Sesi berakhir")) return pesan;
  return "Gagal menyimpan data. Coba lagi.";
}

export function Dompet() {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");
  const [form, setForm] = useState<FormDompet | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [sedangImport, setSedangImport] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function muatUlang() {
    const [daftarDompet, daftarTransaksi] = await Promise.all([
      getWallets(),
      getTransactions(),
    ]);
    setWallets(daftarDompet);
    setTransactions(daftarTransaksi);
  }

  useEffect(() => {
    muatUlang()
      .catch(() => setError("Gagal memuat data dompet."))
      .finally(() => setLoading(false));
  }, []);

  function bukaTambah() {
    setError("");
    setPesanSukses("");
    setFormError("");
    setForm({ id: null, name: "", initialBalance: "0" });
  }

  function bukaEdit(wallet: Wallet) {
    setError("");
    setFormError("");
    setForm({
      id: wallet.id,
      name: wallet.name,
      initialBalance: String(wallet.initialBalance),
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;

    const name = form.name.trim();
    const teksSaldo = form.initialBalance.trim();
    const saldoAwal = Number(teksSaldo);

    if (!name) {
      setFormError("Nama dompet wajib diisi.");
      return;
    }
    if (teksSaldo === "" || !Number.isInteger(saldoAwal) || saldoAwal < 0) {
      setFormError("Saldo awal harus angka bulat 0 atau lebih.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (form.id) {
        await updateWallet(form.id, name, saldoAwal);
      } else {
        await createWallet(name, saldoAwal);
      }
      await muatUlang();
      setForm(null);
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(wallet: Wallet) {
    if (!window.confirm(`Hapus dompet "${wallet.name}"?`)) return;
    setError("");
    setPesanSukses("");
    try {
      await deleteWallet(wallet.id);
      await muatUlang();
    } catch (err) {
      setError(pesanError(err));
    }
  }

  async function handleExport() {
    setError("");
    setPesanSukses("");
    try {
      const data = await exportData();
      const berkas = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(berkas);
      const tautan = document.createElement("a");
      tautan.href = url;
      tautan.download = `moneytracer-backup-${tanggalLokalHariIni()}.json`;
      document.body.appendChild(tautan);
      tautan.click();
      tautan.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setPesanSukses("Backup berhasil diunduh.");
    } catch {
      setError("Gagal membuat backup. Coba lagi.");
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const berkas = event.target.files?.[0];
    event.target.value = "";
    if (!berkas) return;

    setError("");
    setPesanSukses("");
    try {
      const data = parseBackup(await berkas.text());
      const lanjut = window.confirm(
        `Import ${data.wallets.length} dompet dan ${data.transactions.length} transaksi akan menimpa semua data saat ini. Lanjutkan?`,
      );
      if (!lanjut) return;

      setSedangImport(true);
      await importData(data);
      await muatUlang();
      setPesanSukses("Data berhasil dipulihkan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengimpor backup.");
    } finally {
      setSedangImport(false);
    }
  }

  const total = totalSaldo(wallets, transactions);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            Sumber dana
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Dompet
          </h2>
        </div>
        <button
          type="button"
          onClick={bukaTambah}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Tambah Dompet
        </button>
      </div>

      <div
        className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-lg sm:p-6 ${
          total < 0
            ? "bg-gradient-to-br from-rose-600 via-rose-700 to-rose-900 shadow-rose-700/20"
            : "bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 shadow-emerald-700/25"
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-8 h-36 w-36 rounded-full bg-white/5" />
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-white/80">Total Saldo</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {formatRupiah(total)}
            </p>
            <p className="mt-1.5 text-xs text-white/70">
              Gabungan dari {wallets.length} dompet
            </p>
          </div>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <rect x="3" y="6" width="18" height="14" rx="2" />
              <path d="M3 9h18M16 14h2" strokeLinecap="round" />
            </svg>
          </span>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 h-4 w-4 shrink-0">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
          </svg>
          {error}
        </p>
      )}
      {pesanSukses && (
        <p className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 h-4 w-4 shrink-0">
            <path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {pesanSukses}
        </p>
      )}

      {form && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm ring-1 ring-emerald-50 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <rect x="3" y="6" width="18" height="14" rx="2" />
                <path d="M3 9h18M16 14h2" strokeLinecap="round" />
              </svg>
            </span>
            <h3 className="text-base font-bold text-slate-900">
              {form.id ? "Edit Dompet" : "Tambah Dompet"}
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nama-dompet" className="block text-sm font-semibold text-slate-700">
                Nama dompet
              </label>
              <input
                id="nama-dompet"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Cash, BCA, Jago..."
                className={KELAS_INPUT}
              />
            </div>

            <div>
              <label htmlFor="saldo-awal" className="block text-sm font-semibold text-slate-700">
                Saldo awal (Rp)
              </label>
              <input
                id="saldo-awal"
                type="number"
                step="1"
                min="0"
                inputMode="numeric"
                required
                value={form.initialBalance}
                onChange={(e) => setForm({ ...form, initialBalance: e.target.value })}
                className={KELAS_INPUT}
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-500">
              Atau pilih cepat (ikon menyesuaikan nama)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {SARAN_DOMPET.map((saran) => (
                <button
                  key={saran}
                  type="button"
                  onClick={() => setForm({ ...form, name: saran })}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    form.name.trim().toLowerCase() === saran.toLowerCase()
                      ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300 hover:bg-white hover:text-slate-700"
                  }`}
                >
                  {saran}
                </button>
              ))}
            </div>
          </div>

          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="mt-0.5 h-4 w-4 shrink-0">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16h.01" strokeLinecap="round" />
              </svg>
              {formError}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:opacity-60 disabled:shadow-none"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500 shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          Memuat...
        </div>
      ) : wallets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <rect x="3" y="6" width="18" height="14" rx="2" />
              <path d="M3 9h18M16 14h2" strokeLinecap="round" />
            </svg>
          </span>
          <p className="mt-3 font-semibold text-slate-800">Belum ada dompet</p>
          <p className="mt-1 text-sm text-slate-500">
            Tambahkan dompet pertama untuk mulai mencatat keuangan.
          </p>
          <button
            type="button"
            onClick={bukaTambah}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700"
          >
            Tambah Dompet
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {wallets.map((wallet, indeks) => {
            const saldo = saldoDompet(wallet, transactions);
            const dipakai = transactions.some((t) => t.walletId === wallet.id);

            return (
              <li
                key={wallet.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-slate-300"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <WalletIcon name={wallet.name} index={indeks} />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{wallet.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Saldo awal {formatRupiah(wallet.initialBalance)}
                    </p>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
                  <p
                    className={`text-lg font-extrabold tabular-nums ${
                      saldo < 0 ? "text-rose-600" : "text-slate-900"
                    }`}
                  >
                    {formatRupiah(saldo)}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => bukaEdit(wallet)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={dipakai}
                      onClick={() => void handleHapus(wallet)}
                      title={dipakai ? "Dompet sudah punya transaksi" : "Hapus dompet"}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path d="M12 3v12M7 10l5 5 5-5M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div>
            <h3 className="text-base font-bold text-slate-900">Backup Data</h3>
            <p className="mt-1 text-sm text-slate-500">
              Simpan atau pulihkan semua dompet dan transaksi dalam satu file JSON.
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 sm:pl-[52px]">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <path d="M12 4v11M8 11l4 4 4-4M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Export
          </button>
          <button
            type="button"
            disabled={sedangImport}
            onClick={() => fileRef.current?.click()}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:flex-none"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <path d="M12 16V5M8 9l4-4 4 4M5 20h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {sedangImport ? "Memulihkan..." : "Import"}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImport(e)}
            className="hidden"
          />
        </div>
      </div>
    </section>
  );
}
