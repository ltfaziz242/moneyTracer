import { useEffect, useState, type FormEvent } from "react";
import type { Page } from "../components/Layout";
import { urutTerbaru } from "../lib/calc";
import { formatRupiah, formatTanggal, tanggalLokalHariIni } from "../lib/format";
import {
  createTransaction,
  deleteTransaction,
  getTransactions,
  getWallets,
  updateTransaction,
} from "../lib/storage";
import {
  KATEGORI_PEMASUKAN,
  KATEGORI_PENGELUARAN,
  NAMA_BULAN,
  type Transaction,
  type TransactionType,
  type Wallet,
} from "../types";

const BATAS_HALAMAN = 50;

interface FormTransaksi {
  id: string | null; // null = tambah
  type: TransactionType;
  amount: string;
  walletId: string;
  category: string;
  date: string;
  note: string;
}

interface FilterTransaksi {
  bulan: string; // "" = Semua Waktu
  tahun: string;
  tipe: "" | TransactionType;
  walletId: string;
  kategori: string;
}

function kategoriUntuk(tipe: "" | TransactionType): readonly string[] {
  if (tipe === "income") return KATEGORI_PEMASUKAN;
  if (tipe === "expense") return KATEGORI_PENGELUARAN;
  return [...new Set([...KATEGORI_PENGELUARAN, ...KATEGORI_PEMASUKAN])];
}

function formBaru(wallets: Wallet[]): FormTransaksi {
  return {
    id: null,
    type: "expense",
    amount: "",
    walletId: wallets[0]?.id ?? "",
    category: KATEGORI_PENGELUARAN[0],
    date: tanggalLokalHariIni(),
    note: "",
  };
}

function pesanError(error: unknown): string {
  const pesan = error instanceof Error ? error.message : "";
  if (
    pesan.includes("Nominal") ||
    pesan.includes("Tanggal") ||
    pesan.includes("masa depan") ||
    pesan.includes("Catatan") ||
    pesan.includes("Sesi berakhir")
  ) {
    return pesan;
  }
  return "Gagal menyimpan data. Coba lagi.";
}

interface TransaksiProps {
  onNavigate: (page: Page) => void;
}

export function Transaksi({ onNavigate }: TransaksiProps) {
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState<FormTransaksi | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [filter, setFilter] = useState<FilterTransaksi>({
    bulan: "",
    tahun: String(new Date().getFullYear()),
    tipe: "",
    walletId: "",
    kategori: "",
  });
  const [batas, setBatas] = useState(BATAS_HALAMAN);

  async function muatUlang() {
    const [daftarDompet, daftarTransaksi] = await Promise.all([
      getWallets(),
      getTransactions(),
    ]);
    setWallets(daftarDompet);
    setTransactions(daftarTransaksi);
    setForm((sekarang) =>
      sekarang && !daftarDompet.some((w) => w.id === sekarang.walletId)
        ? { ...sekarang, walletId: daftarDompet[0]?.id ?? "" }
        : sekarang,
    );
  }

  useEffect(() => {
    muatUlang()
      .catch(() => setError("Gagal memuat data transaksi."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setBatas(BATAS_HALAMAN);
  }, [filter]);

  function bukaTambah() {
    setError("");
    setFormError("");
    setForm(formBaru(wallets));
  }

  function bukaEdit(transaksi: Transaction) {
    setError("");
    setFormError("");
    setForm({
      id: transaksi.id,
      type: transaksi.type,
      amount: String(transaksi.amount),
      walletId: transaksi.walletId,
      category: transaksi.category,
      date: transaksi.date,
      note: transaksi.note,
    });
  }

  function ubahTipe(type: TransactionType) {
    setForm((sekarang) =>
      sekarang
        ? {
            ...sekarang,
            type,
            category: (type === "income" ? KATEGORI_PEMASUKAN : KATEGORI_PENGELUARAN)[0],
          }
        : sekarang,
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!form) return;

    const nominal = Number(form.amount.trim());
    if (form.amount.trim() === "" || !Number.isInteger(nominal) || nominal <= 0) {
      setFormError("Nominal harus angka bulat lebih dari 0.");
      return;
    }
    if (!form.walletId) {
      setFormError("Pilih dompet terlebih dahulu.");
      return;
    }
    if (!form.category) {
      setFormError("Pilih kategori terlebih dahulu.");
      return;
    }
    if (form.date > tanggalLokalHariIni()) {
      setFormError("Transaksi bertanggal masa depan tidak diperbolehkan.");
      return;
    }
    if (form.note.length > 100) {
      setFormError("Catatan maksimal 100 karakter.");
      return;
    }

    const input = {
      type: form.type,
      amount: nominal,
      walletId: form.walletId,
      category: form.category,
      date: form.date,
      note: form.note.trim(),
    };

    setSaving(true);
    setFormError("");
    try {
      if (form.id) {
        await updateTransaction(form.id, input);
      } else {
        await createTransaction(input);
      }
      await muatUlang();
      setForm(null);
    } catch (err) {
      setFormError(pesanError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleHapus(transaksi: Transaction) {
    const judul = transaksi.note || transaksi.category;
    if (!window.confirm(`Hapus transaksi "${judul}"?`)) return;
    setError("");
    try {
      await deleteTransaction(transaksi.id);
      await muatUlang();
    } catch (err) {
      setError(pesanError(err));
    }
  }

  const namaDompet = new Map(wallets.map((w) => [w.id, w.name]));
  const tahunTersedia = [...new Set([
    String(new Date().getFullYear()),
    ...transactions.map((t) => t.date.slice(0, 4)),
  ])].sort((a, b) => b.localeCompare(a));

  const terfilter = urutTerbaru(transactions).filter((t) => {
    if (filter.bulan && !t.date.startsWith(`${filter.tahun}-${filter.bulan}`)) return false;
    if (filter.tipe && t.type !== filter.tipe) return false;
    if (filter.walletId && t.walletId !== filter.walletId) return false;
    if (filter.kategori && t.category !== filter.kategori) return false;
    return true;
  });
  const ditampilkan = terfilter.slice(0, batas);

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">Transaksi</h2>
        <button
          type="button"
          onClick={bukaTambah}
          disabled={wallets.length === 0}
          title={wallets.length === 0 ? "Tambahkan dompet dulu" : undefined}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Tambah Transaksi
        </button>
      </div>

      {wallets.length === 0 && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span>Belum ada dompet. Tambahkan dulu sebelum mencatat transaksi.</span>
          <button
            type="button"
            onClick={() => onNavigate("dompet")}
            className="font-semibold underline"
          >
            Ke Dompet
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {form && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h3 className="text-base font-semibold">
            {form.id ? "Edit Transaksi" : "Tambah Transaksi"}
          </h3>

          <div>
            <span className="block text-sm font-medium text-slate-700">Tipe</span>
            <div className="mt-1 flex gap-2">
              {(["expense", "income"] as const).map((tipe) => (
                <button
                  key={tipe}
                  type="button"
                  onClick={() => ubahTipe(tipe)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    form.type === tipe
                      ? tipe === "income"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                        : "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-300 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tipe === "income" ? "Uang Masuk" : "Uang Keluar"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nominal" className="block text-sm font-medium text-slate-700">
                Nominal (Rp)
              </label>
              <input
                id="nominal"
                type="number"
                step="1"
                min="1"
                inputMode="numeric"
                required
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="26000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <div>
              <label htmlFor="dompet-transaksi" className="block text-sm font-medium text-slate-700">
                Dompet
              </label>
              <select
                id="dompet-transaksi"
                required
                value={form.walletId}
                onChange={(e) => setForm({ ...form, walletId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                <option value="">Pilih dompet</option>
                {wallets.map((wallet) => (
                  <option key={wallet.id} value={wallet.id}>
                    {wallet.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="kategori-transaksi" className="block text-sm font-medium text-slate-700">
                Kategori
              </label>
              <select
                id="kategori-transaksi"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              >
                {kategoriUntuk(form.type).map((kategori) => (
                  <option key={kategori} value={kategori}>
                    {kategori}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tanggal-transaksi" className="block text-sm font-medium text-slate-700">
                Tanggal
              </label>
              <input
                id="tanggal-transaksi"
                type="date"
                required
                max={tanggalLokalHariIni()}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="catatan" className="block text-sm font-medium text-slate-700">
              Catatan <span className="font-normal text-slate-400">(opsional, maks. 100 karakter)</span>
            </label>
            <input
              id="catatan"
              type="text"
              maxLength={100}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Misal: makan siang"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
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

      {/* Filter */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-700">Filter</p>
          {(filter.bulan || filter.tipe || filter.walletId || filter.kategori) && (
            <button
              type="button"
              onClick={() =>
                setFilter({
                  bulan: "",
                  tahun: String(new Date().getFullYear()),
                  tipe: "",
                  walletId: "",
                  kategori: "",
                })
              }
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Reset Filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-bulan" className="block text-xs font-medium text-slate-500">
              Bulan
            </label>
            <select
              id="filter-bulan"
              value={filter.bulan}
              onChange={(e) => setFilter({ ...filter, bulan: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Semua Waktu</option>
              {NAMA_BULAN.map((nama, indeks) => (
                <option key={nama} value={String(indeks + 1).padStart(2, "0")}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-tahun" className="block text-xs font-medium text-slate-500">
              Tahun
            </label>
            <select
              id="filter-tahun"
              disabled={!filter.bulan}
              value={filter.tahun}
              onChange={(e) => setFilter({ ...filter, tahun: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
            >
              {tahunTersedia.map((tahun) => (
                <option key={tahun} value={tahun}>
                  {tahun}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-tipe" className="block text-xs font-medium text-slate-500">
              Tipe
            </label>
            <select
              id="filter-tipe"
              value={filter.tipe}
              onChange={(e) =>
                setFilter({
                  ...filter,
                  tipe: e.target.value as "" | TransactionType,
                  kategori: "",
                })
              }
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Semua Tipe</option>
              <option value="income">Uang Masuk</option>
              <option value="expense">Uang Keluar</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-dompet" className="block text-xs font-medium text-slate-500">
              Dompet
            </label>
            <select
              id="filter-dompet"
              value={filter.walletId}
              onChange={(e) => setFilter({ ...filter, walletId: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Semua Dompet</option>
              {wallets.map((wallet) => (
                <option key={wallet.id} value={wallet.id}>
                  {wallet.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-kategori" className="block text-xs font-medium text-slate-500">
              Kategori
            </label>
            <select
              id="filter-kategori"
              value={filter.kategori}
              onChange={(e) => setFilter({ ...filter, kategori: e.target.value })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Semua Kategori</option>
              {kategoriUntuk(filter.tipe).map((kategori) => (
                <option key={kategori} value={kategori}>
                  {kategori}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Daftar transaksi */}
      {loading ? (
        <p className="text-sm text-slate-500">Memuat...</p>
      ) : ditampilkan.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          {transactions.length === 0 ? (
            <>
              <p className="font-medium text-slate-700">Belum ada transaksi</p>
              <p className="mt-1 text-sm text-slate-500">
                {wallets.length === 0
                  ? "Tambahkan dompet dulu untuk mulai mencatat."
                  : "Klik \"Tambah Transaksi\" untuk mencatat uang masuk atau keluar."}
              </p>
              {wallets.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("dompet")}
                  className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Tambah Dompet
                </button>
              )}
            </>
          ) : (
            <>
              <p className="font-medium text-slate-700">Tidak ada transaksi</p>
              <p className="mt-1 text-sm text-slate-500">
                Tidak ada yang cocok dengan filter yang dipilih.
              </p>
              <button
                type="button"
                onClick={() =>
                  setFilter({
                    bulan: "",
                    tahun: String(new Date().getFullYear()),
                    tipe: "",
                    walletId: "",
                    kategori: "",
                  })
                }
                className="mt-4 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Reset Filter
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            Menampilkan {ditampilkan.length} dari {terfilter.length} transaksi
          </p>
          <ul className="space-y-2">
            {ditampilkan.map((transaksi) => (
              <li
                key={transaksi.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {transaksi.note || transaksi.category}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatTanggal(transaksi.date)} · {transaksi.category} ·{" "}
                    {namaDompet.get(transaksi.walletId) ?? "Dompet terhapus"}
                  </p>
                </div>

                <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end sm:gap-3">
                  <p
                    className={`font-bold ${
                      transaksi.type === "income" ? "text-emerald-600" : "text-slate-900"
                    }`}
                  >
                    {formatRupiah(
                      transaksi.type === "income" ? transaksi.amount : -transaksi.amount,
                      { signed: true },
                    )}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => bukaEdit(transaksi)}
                      className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleHapus(transaksi)}
                      className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {ditampilkan.length < terfilter.length && (
            <button
              type="button"
              onClick={() => setBatas((sekarang) => sekarang + BATAS_HALAMAN)}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Muat 50 berikutnya
            </button>
          )}
        </div>
      )}
    </section>
  );
}
