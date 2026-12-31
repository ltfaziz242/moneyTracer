import { useEffect, useState, type FormEvent } from "react";
import { KategoriIcon } from "../components/KategoriIcon";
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

const KELAS_INPUT =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-100 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400";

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

  function resetFilter() {
    setFilter({
      bulan: "",
      tahun: String(new Date().getFullYear()),
      tipe: "",
      walletId: "",
      kategori: "",
    });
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
  const tahunTersedia = [
    ...new Set([
      String(new Date().getFullYear()),
      ...transactions.map((t) => t.date.slice(0, 4)),
    ]),
  ].sort((a, b) => b.localeCompare(a));

  const terfilter = urutTerbaru(transactions).filter((t) => {
    if (filter.bulan && !t.date.startsWith(`${filter.tahun}-${filter.bulan}`)) return false;
    if (filter.tipe && t.type !== filter.tipe) return false;
    if (filter.walletId && t.walletId !== filter.walletId) return false;
    if (filter.kategori && t.category !== filter.kategori) return false;
    return true;
  });
  const ditampilkan = terfilter.slice(0, batas);
  const filterAktif = Boolean(
    filter.bulan || filter.tipe || filter.walletId || filter.kategori,
  );

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            Catatan arus uang
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Transaksi
          </h2>
        </div>
        <button
          type="button"
          onClick={bukaTambah}
          disabled={wallets.length === 0}
          title={wallets.length === 0 ? "Tambahkan dompet dulu" : undefined}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
          </svg>
          Tambah Transaksi
        </button>
      </div>

      {wallets.length === 0 && !loading && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/70 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
          <span>Belum ada dompet. Tambahkan dulu sebelum mencatat transaksi.</span>
          <button
            type="button"
            onClick={() => onNavigate("dompet")}
            className="rounded-lg bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-200"
          >
            Ke Dompet
          </button>
        </div>
      )}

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

      {form && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm ring-1 ring-emerald-50 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </span>
            <h3 className="text-base font-bold text-slate-900">
              {form.id ? "Edit Transaksi" : "Tambah Transaksi"}
            </h3>
          </div>

          <div>
            <span className="block text-sm font-semibold text-slate-700">Tipe</span>
            <div className="mt-2 grid max-w-sm grid-cols-2 gap-2">
              {(["expense", "income"] as const).map((tipe) => {
                const aktif = form.type === tipe;
                return (
                  <button
                    key={tipe}
                    type="button"
                    onClick={() => ubahTipe(tipe)}
                    className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                      aktif
                        ? tipe === "income"
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-100"
                          : "border-rose-500 bg-rose-50 text-rose-700 ring-2 ring-rose-100"
                        : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                      {tipe === "income" ? (
                        <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                      ) : (
                        <path d="M12 19V5M6 11l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                      )}
                    </svg>
                    {tipe === "income" ? "Uang Masuk" : "Uang Keluar"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nominal" className="block text-sm font-semibold text-slate-700">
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
                className={KELAS_INPUT}
              />
            </div>

            <div>
              <label htmlFor="dompet-transaksi" className="block text-sm font-semibold text-slate-700">
                Dompet
              </label>
              <select
                id="dompet-transaksi"
                required
                value={form.walletId}
                onChange={(e) => setForm({ ...form, walletId: e.target.value })}
                className={KELAS_INPUT}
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
              <label htmlFor="kategori-transaksi" className="block text-sm font-semibold text-slate-700">
                Kategori
              </label>
              <select
                id="kategori-transaksi"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={KELAS_INPUT}
              >
                {kategoriUntuk(form.type).map((kategori) => (
                  <option key={kategori} value={kategori}>
                    {kategori}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="tanggal-transaksi" className="block text-sm font-semibold text-slate-700">
                Tanggal
              </label>
              <input
                id="tanggal-transaksi"
                type="date"
                required
                max={tanggalLokalHariIni()}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className={KELAS_INPUT}
              />
            </div>
          </div>

          <div>
            <label htmlFor="catatan" className="block text-sm font-semibold text-slate-700">
              Catatan{" "}
              <span className="font-normal text-slate-400">(opsional, maks. 100 karakter)</span>
            </label>
            <input
              id="catatan"
              type="text"
              maxLength={100}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Misal: makan siang"
              className={KELAS_INPUT}
            />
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

      {/* Filter */}
      <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
              </svg>
            </span>
            <p className="text-sm font-bold text-slate-800">Filter</p>
          </div>
          {filterAktif && (
            <button
              type="button"
              onClick={resetFilter}
              className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
            >
              Reset Filter
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-bulan" className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Bulan
            </label>
            <select
              id="filter-bulan"
              value={filter.bulan}
              onChange={(e) => setFilter({ ...filter, bulan: e.target.value })}
              className={KELAS_INPUT}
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
            <label htmlFor="filter-tahun" className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Tahun
            </label>
            <select
              id="filter-tahun"
              disabled={!filter.bulan}
              value={filter.tahun}
              onChange={(e) => setFilter({ ...filter, tahun: e.target.value })}
              className={KELAS_INPUT}
            >
              {tahunTersedia.map((tahun) => (
                <option key={tahun} value={tahun}>
                  {tahun}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-tipe" className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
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
              className={KELAS_INPUT}
            >
              <option value="">Semua Tipe</option>
              <option value="income">Uang Masuk</option>
              <option value="expense">Uang Keluar</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-dompet" className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Dompet
            </label>
            <select
              id="filter-dompet"
              value={filter.walletId}
              onChange={(e) => setFilter({ ...filter, walletId: e.target.value })}
              className={KELAS_INPUT}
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
            <label htmlFor="filter-kategori" className="block text-[11px] font-bold uppercase tracking-wide text-slate-400">
              Kategori
            </label>
            <select
              id="filter-kategori"
              value={filter.kategori}
              onChange={(e) => setFilter({ ...filter, kategori: e.target.value })}
              className={KELAS_INPUT}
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
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500 shadow-sm">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
          Memuat...
        </div>
      ) : ditampilkan.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
              <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
            </svg>
          </span>
          {transactions.length === 0 ? (
            <>
              <p className="mt-3 font-semibold text-slate-800">Belum ada transaksi</p>
              <p className="mt-1 text-sm text-slate-500">
                {wallets.length === 0
                  ? "Tambahkan dompet dulu untuk mulai mencatat."
                  : "Klik \"Tambah Transaksi\" untuk mencatat uang masuk atau keluar."}
              </p>
              {wallets.length === 0 && (
                <button
                  type="button"
                  onClick={() => onNavigate("dompet")}
                  className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700"
                >
                  Tambah Dompet
                </button>
              )}
            </>
          ) : (
            <>
              <p className="mt-3 font-semibold text-slate-800">Tidak ada transaksi</p>
              <p className="mt-1 text-sm text-slate-500">
                Tidak ada yang cocok dengan filter yang dipilih.
              </p>
              <button
                type="button"
                onClick={resetFilter}
                className="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Reset Filter
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <p className="px-1 text-xs font-medium text-slate-500">
            Menampilkan <span className="font-bold text-slate-700">{ditampilkan.length}</span> dari{" "}
            <span className="font-bold text-slate-700">{terfilter.length}</span> transaksi
          </p>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {ditampilkan.map((transaksi) => (
              <li
                key={transaksi.id}
                className="flex flex-wrap items-center gap-3 px-4 py-3.5 transition hover:bg-slate-50/70"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <KategoriIcon category={transaksi.category} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {transaksi.note || transaksi.category}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {formatTanggal(transaksi.date)} · {transaksi.category} ·{" "}
                      {namaDompet.get(transaksi.walletId) ?? "Dompet terhapus"}
                    </p>
                  </div>
                </div>

                <div className="flex w-full items-center justify-between gap-2 pl-[52px] sm:w-auto sm:justify-end sm:gap-3 sm:pl-0">
                  <p
                    className={`text-sm font-bold tabular-nums ${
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
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleHapus(transaksi)}
                      className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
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
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Muat 50 berikutnya
            </button>
          )}
        </div>
      )}
    </section>
  );
}
