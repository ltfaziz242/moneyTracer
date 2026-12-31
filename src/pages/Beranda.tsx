import { useEffect, useState } from "react";
import { KategoriIcon } from "../components/KategoriIcon";
import type { Page } from "../components/Layout";
import {
  totalHarian,
  totalSaldo,
  totalTipe,
  transaksiBulan,
  urutTerbaru,
} from "../lib/calc";
import {
  formatRingkas,
  formatRupiah,
  formatTanggal,
  tanggalLokalHariIni,
} from "../lib/format";
import { getTransactions, getWallets } from "../lib/storage";
import { NAMA_BULAN, type Transaction, type Wallet } from "../types";

const HARI = ["SN", "SL", "RB", "KM", "JM", "SB", "MG"];

function BarisTransaksi({ transaksi }: { transaksi: Transaction }) {
  return (
    <li className="flex items-center gap-3 px-3.5 py-3 transition hover:bg-slate-50/80 sm:px-4">
      <KategoriIcon category={transaksi.category} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {transaksi.note || transaksi.category}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {formatTanggal(transaksi.date)} · {transaksi.category}
        </p>
      </div>
      <p
        className={`shrink-0 text-sm font-bold tabular-nums ${
          transaksi.type === "income" ? "text-emerald-600" : "text-slate-900"
        }`}
      >
        {formatRupiah(
          transaksi.type === "income" ? transaksi.amount : -transaksi.amount,
          { signed: true },
        )}
      </p>
    </li>
  );
}

interface BerandaProps {
  onNavigate: (page: Page) => void;
}

export function Beranda({ onNavigate }: BerandaProps) {
  const hariIni = tanggalLokalHariIni();
  const [tahunHariIni, bulanHariIni] = hariIni.split("-").map(Number);
  const [bulan, setBulan] = useState(bulanHariIni);
  const [tahun, setTahun] = useState(tahunHariIni);
  const [tanggalDipilih, setTanggalDipilih] = useState<string | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getWallets(), getTransactions()])
      .then(([daftarDompet, daftarTransaksi]) => {
        setWallets(daftarDompet);
        setTransactions(daftarTransaksi);
      })
      .catch(() => setError("Gagal memuat data beranda."))
      .finally(() => setLoading(false));
  }, []);

  function geserBulan(delta: number) {
    const tanggalBaru = new Date(tahun, bulan - 1 + delta, 1);
    setBulan(tanggalBaru.getMonth() + 1);
    setTahun(tanggalBaru.getFullYear());
    setTanggalDipilih(null);
  }

  function keHariIni() {
    setBulan(bulanHariIni);
    setTahun(tahunHariIni);
    setTanggalDipilih(null);
  }

  const saldoTotal = totalSaldo(wallets, transactions);
  const transaksiBulanIni = transaksiBulan(transactions, tahun, bulan);
  const pemasukan = totalTipe(transaksiBulanIni, "income");
  const pengeluaran = totalTipe(transaksiBulanIni, "expense");

  const harian = totalHarian(transactions);
  const hariPertama = new Date(tahun, bulan - 1, 1);
  const offsetSenin = (hariPertama.getDay() + 6) % 7;
  const jumlahHari = new Date(tahun, bulan, 0).getDate();
  const sel: (string | null)[] = [
    ...Array.from({ length: offsetSenin }, () => null),
    ...Array.from(
      { length: jumlahHari },
      (_, i) =>
        `${tahun}-${String(bulan).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`,
    ),
  ];
  while (sel.length % 7 !== 0) sel.push(null);

  let maxKeluar = 0;
  for (const tanggal of sel) {
    if (!tanggal) continue;
    const keluar = harian.get(tanggal)?.keluar ?? 0;
    if (keluar > maxKeluar) maxKeluar = keluar;
  }

  const transaksiHariDipilih = tanggalDipilih
    ? urutTerbaru(transactions).filter((t) => t.date === tanggalDipilih)
    : [];

  const terbaru = urutTerbaru(transactions).slice(0, 10);
  const tahunTersedia = [
    ...new Set([
      tahunHariIni - 2,
      tahunHariIni - 1,
      tahunHariIni,
      tahunHariIni + 1,
      tahun,
      ...transactions.map((t) => Number(t.date.slice(0, 4))),
    ]),
  ].sort((a, b) => b - a);

  return (
    <section className="space-y-6 sm:space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
            Ringkasan keuangan
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Beranda
          </h2>
        </div>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 shadow-sm">
          {formatTanggal(hariIni)}
        </span>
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

      {/* Ringkasan */}
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <div
          className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-lg sm:col-span-1 ${
            saldoTotal < 0
              ? "bg-gradient-to-br from-rose-600 via-rose-700 to-rose-900 shadow-rose-700/20"
              : "bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 shadow-emerald-700/25"
          }`}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-36 w-36 rounded-full bg-white/10" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-8 h-32 w-32 rounded-full bg-white/5" />
          <div className="relative flex items-center justify-between">
            <p className="text-sm font-medium text-white/80">Total Saldo</p>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                <rect x="3" y="6" width="18" height="14" rx="2" />
                <path d="M3 9h18M16 14h2" strokeLinecap="round" />
              </svg>
            </span>
          </div>
          <p className="relative mt-3 text-2xl font-extrabold tracking-tight sm:text-[26px]">
            {formatRupiah(saldoTotal)}
          </p>
          <p className="relative mt-1 text-xs text-white/70">
            {wallets.length} dompet terdaftar
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-500">
              Pemasukan
              <span className="block text-xs font-normal text-slate-400">
                {NAMA_BULAN[bulan - 1]} {tahun}
              </span>
            </p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M12 5v14M6 13l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-emerald-600 sm:text-2xl">
            {formatRupiah(pemasukan)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-slate-500">
              Pengeluaran
              <span className="block text-xs font-normal text-slate-400">
                {NAMA_BULAN[bulan - 1]} {tahun}
              </span>
            </p>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-100">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-5 w-5">
                <path d="M12 19V5M6 11l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            {formatRupiah(pengeluaran)}
          </p>
        </div>
      </div>

      {/* Kalender */}
      <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Aktivitas Bulan Ini
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => geserBulan(-1)}
                aria-label="Bulan sebelumnya"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-lg leading-none text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                ‹
              </button>
              <h3 className="min-w-32 text-center text-base font-bold text-slate-900 sm:min-w-40 sm:text-lg">
                {NAMA_BULAN[bulan - 1]} {tahun}
              </h3>
              <button
                type="button"
                onClick={() => geserBulan(1)}
                aria-label="Bulan berikutnya"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-lg leading-none text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
              >
                ›
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih bulan"
              value={bulan}
              onChange={(e) => {
                setBulan(Number(e.target.value));
                setTanggalDipilih(null);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            >
              {NAMA_BULAN.map((nama, indeks) => (
                <option key={nama} value={indeks + 1}>
                  {nama}
                </option>
              ))}
            </select>
            <select
              aria-label="Pilih tahun"
              value={tahun}
              onChange={(e) => {
                setTahun(Number(e.target.value));
                setTanggalDipilih(null);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
            >
              {tahunTersedia.map((tahunOpsi) => (
                <option key={tahunOpsi} value={tahunOpsi}>
                  {tahunOpsi}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={keHariIni}
              className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100"
            >
              Hari Ini
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wide text-slate-400 sm:gap-2">
          {HARI.map((nama) => (
            <div key={nama} className="py-1">
              {nama}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {sel.map((tanggal, indeks) => {
            if (!tanggal) return <div key={`kosong-${indeks}`} className="min-h-16 sm:min-h-20" />;

            const total = harian.get(tanggal) ?? { masuk: 0, keluar: 0 };
            const masaDepan = tanggal > hariIni;
            const intensitas =
              !masaDepan && maxKeluar > 0 && total.keluar > 0
                ? 0.08 + 0.42 * (total.keluar / maxKeluar)
                : 0;
            const hariIniAktif = tanggal === hariIni;
            const dipilih = tanggal === tanggalDipilih;

            return (
              <button
                key={tanggal}
                type="button"
                onClick={() =>
                  setTanggalDipilih(tanggal === tanggalDipilih ? null : tanggal)
                }
                style={
                  intensitas > 0
                    ? { backgroundColor: `rgba(244, 63, 94, ${intensitas.toFixed(3)})` }
                    : undefined
                }
                className={`flex min-h-16 flex-col items-start rounded-xl border p-1.5 text-left transition sm:min-h-20 sm:p-2 ${
                  masaDepan
                    ? "border-slate-100 bg-slate-50/80 text-slate-300"
                    : "border-slate-200/80 hover:border-emerald-300"
                } ${hariIniAktif ? "border-2 border-emerald-600" : ""} ${
                  dipilih ? "ring-2 ring-inset ring-slate-900/70" : ""
                }`}
              >
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold sm:h-6 sm:w-6 sm:text-xs ${
                    hariIniAktif
                      ? "bg-emerald-600 text-white"
                      : masaDepan
                        ? "text-slate-300"
                        : "text-slate-600"
                  }`}
                >
                  {Number(tanggal.slice(8, 10))}
                </span>
                <span className="mt-auto w-full space-y-0.5 text-[9px] leading-tight sm:text-[10px]">
                  {total.keluar > 0 && (
                    <span className="block truncate font-bold text-rose-700">
                      {formatRingkas(-total.keluar)}
                    </span>
                  )}
                  {total.masuk > 0 && (
                    <span className="block truncate font-bold text-emerald-700">
                      {formatRingkas(total.masuk)}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-400">
          Latar merah makin pekat menandakan pengeluaran hari itu makin besar. Klik tanggal untuk lihat detail.
        </p>

        {tanggalDipilih && (
          <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50 p-3 sm:p-4">
            <p className="text-sm font-bold text-slate-900">
              Transaksi {formatTanggal(tanggalDipilih)}
            </p>
            {transaksiHariDipilih.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada transaksi pada hari ini.</p>
            ) : (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200/80 bg-white">
                {transaksiHariDipilih.map((transaksi) => (
                  <BarisTransaksi key={transaksi.id} transaksi={transaksi} />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* 10 Transaksi Terbaru */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-slate-900">10 Transaksi Terbaru</h3>
          <button
            type="button"
            onClick={() => onNavigate("transaksi")}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50"
          >
            Lihat Semua
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
              <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-500 shadow-sm">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-200 border-t-emerald-600" />
            Memuat...
          </div>
        ) : terbaru.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
              </svg>
            </span>
            {wallets.length === 0 ? (
              <>
                <p className="mt-3 font-semibold text-slate-800">Belum ada dompet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Tambahkan dompet dulu sebelum mencatat transaksi.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("dompet")}
                  className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700"
                >
                  Tambah Dompet
                </button>
              </>
            ) : (
              <>
                <p className="mt-3 font-semibold text-slate-800">Belum ada transaksi</p>
                <p className="mt-1 text-sm text-slate-500">
                  Catat uang masuk atau keluar pertama kamu.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("transaksi")}
                  className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/25 transition hover:bg-emerald-700"
                >
                  Tambah Transaksi
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            {terbaru.map((transaksi) => (
              <BarisTransaksi key={transaksi.id} transaksi={transaksi} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
