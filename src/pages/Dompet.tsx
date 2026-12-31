import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Dompet</h2>
        <button
          type="button"
          onClick={bukaTambah}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
        >
          Tambah Dompet
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-500">Total Saldo</p>
        <p
          className={`mt-1 text-3xl font-bold ${total < 0 ? "text-red-600" : "text-slate-900"}`}
        >
          {formatRupiah(total)}
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {pesanSukses && (
        <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesanSukses}
        </p>
      )}

      {form && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h3 className="text-base font-semibold">
            {form.id ? "Edit Dompet" : "Tambah Dompet"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nama-dompet" className="block text-sm font-medium text-slate-700">
                Nama dompet
              </label>
              <input
                id="nama-dompet"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Cash, BCA, Jago..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="saldo-awal" className="block text-sm font-medium text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? "Menyimpan..." : "Simpan"}
            </button>
            <button
              type="button"
              onClick={() => setForm(null)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Memuat...</p>
      ) : wallets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-medium text-slate-700">Belum ada dompet</p>
          <p className="mt-1 text-sm text-slate-500">
            Tambahkan dompet pertama untuk mulai mencatat keuangan.
          </p>
          <button
            type="button"
            onClick={bukaTambah}
            className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Tambah Dompet
          </button>
        </div>
      ) : (
        <ul className="space-y-3">
          {wallets.map((wallet) => {
            const saldo = saldoDompet(wallet, transactions);
            const dipakai = transactions.some((t) => t.walletId === wallet.id);

            return (
              <li
                key={wallet.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{wallet.name}</p>
                  <p className="text-xs text-slate-500">
                    Saldo awal {formatRupiah(wallet.initialBalance)}
                  </p>
                </div>

                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
                  <p
                    className={`text-lg font-bold ${saldo < 0 ? "text-red-600" : "text-slate-900"}`}
                  >
                    {formatRupiah(saldo)}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => bukaEdit(wallet)}
                      className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={dipakai}
                      onClick={() => void handleHapus(wallet)}
                      title={dipakai ? "Dompet sudah punya transaksi" : "Hapus dompet"}
                      className="rounded-lg px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-slate-300 disabled:hover:bg-transparent"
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

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-semibold">Backup Data</h3>
        <p className="mt-1 text-sm text-slate-500">
          Simpan atau pulihkan semua dompet dan transaksi dalam satu file JSON.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleExport()}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
          >
            Export
          </button>
          <button
            type="button"
            disabled={sedangImport}
            onClick={() => fileRef.current?.click()}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 sm:flex-none"
          >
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
