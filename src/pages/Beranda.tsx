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
    <li className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <KategoriIcon category={transaksi.category} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {transaksi.note || transaksi.category}
        </p>
        <p className="text-xs text-slate-500">
          {formatTanggal(transaksi.date)} · {transaksi.category}
        </p>
      </div>
      <p
        className={`shrink-0 text-sm font-bold ${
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
    <section className="space-y-8">
      <h2 className="text-2xl font-bold">Beranda</h2>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Ringkasan */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Saldo</p>
          <p
            className={`mt-1 text-2xl font-bold ${saldoTotal < 0 ? "text-red-600" : "text-slate-900"}`}
          >
            {formatRupiah(saldoTotal)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Pemasukan {NAMA_BULAN[bulan - 1]} {tahun}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {formatRupiah(pemasukan)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Pengeluaran {NAMA_BULAN[bulan - 1]} {tahun}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatRupiah(pengeluaran)}
          </p>
        </div>
      </div>

      {/* Kalender */}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => geserBulan(-1)}
              aria-label="Bulan sebelumnya"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-lg leading-none text-slate-600 hover:bg-slate-50"
            >
              ‹
            </button>
            <h3 className="min-w-32 text-center text-base font-bold sm:min-w-44">
              {NAMA_BULAN[bulan - 1]} {tahun}
            </h3>
            <button
              type="button"
              onClick={() => geserBulan(1)}
              aria-label="Bulan berikutnya"
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-lg leading-none text-slate-600 hover:bg-slate-50"
            >
              ›
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Pilih bulan"
              value={bulan}
              onChange={(e) => {
                setBulan(Number(e.target.value));
                setTanggalDipilih(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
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
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm"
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
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Hari Ini
            </button>
          </div>
        </div>

        <p className="text-sm font-semibold text-slate-700">Aktivitas Bulan Ini</p>

        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-slate-500">
          {HARI.map((nama) => (
            <div key={nama} className="py-1">
              {nama}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {sel.map((tanggal, indeks) => {
            if (!tanggal) return <div key={`kosong-${indeks}`} className="min-h-20" />;

            const total = harian.get(tanggal) ?? { masuk: 0, keluar: 0 };
            const masaDepan = tanggal > hariIni;
            const intensitas =
              !masaDepan && maxKeluar > 0 && total.keluar > 0
                ? 0.08 + 0.42 * (total.keluar / maxKeluar)
                : 0;

            return (
              <button
                key={tanggal}
                type="button"
                onClick={() =>
                  setTanggalDipilih(tanggal === tanggalDipilih ? null : tanggal)
                }
                style={
                  intensitas > 0
                    ? { backgroundColor: `rgba(239, 68, 68, ${intensitas.toFixed(3)})` }
                    : undefined
                }
                className={`flex min-h-16 flex-col items-start rounded-lg border p-1 text-left transition sm:min-h-20 sm:p-2 ${
                  masaDepan
                    ? "border-slate-100 bg-slate-50 text-slate-400"
                    : "border-slate-200 hover:border-slate-400"
                } ${tanggal === hariIni ? "border-2 border-emerald-600" : ""} ${
                  tanggal === tanggalDipilih ? "ring-2 ring-inset ring-slate-800" : ""
                }`}
              >
                <span className="text-xs font-semibold">
                  {Number(tanggal.slice(8, 10))}
                </span>
                <span className="mt-auto w-full space-y-0.5 text-[9px] leading-tight sm:text-[10px]">
                  {total.keluar > 0 && (
                    <span className="block truncate font-semibold text-red-700">
                      {formatRingkas(-total.keluar)}
                    </span>
                  )}
                  {total.masuk > 0 && (
                    <span className="block truncate font-semibold text-emerald-700">
                      {formatRingkas(total.masuk)}
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        {tanggalDipilih && (
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <p className="text-sm font-semibold">
              Transaksi {formatTanggal(tanggalDipilih)}
            </p>
            {transaksiHariDipilih.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada transaksi pada hari ini.</p>
            ) : (
              <ul className="space-y-2">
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
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">10 Transaksi Terbaru</h3>
          <button
            type="button"
            onClick={() => onNavigate("transaksi")}
            className="text-sm font-semibold text-emerald-700 hover:underline"
          >
            Lihat Semua
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Memuat...</p>
        ) : terbaru.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
            {wallets.length === 0 ? (
              <>
                <p className="font-medium text-slate-700">Belum ada dompet</p>
                <p className="mt-1 text-sm text-slate-500">
                  Tambahkan dompet dulu sebelum mencatat transaksi.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("dompet")}
                  className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Tambah Dompet
                </button>
              </>
            ) : (
              <>
                <p className="font-medium text-slate-700">Belum ada transaksi</p>
                <p className="mt-1 text-sm text-slate-500">
                  Catat uang masuk atau keluar pertama kamu.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate("transaksi")}
                  className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                >
                  Tambah Transaksi
                </button>
              </>
            )}
          </div>
        ) : (
          <ul className="space-y-2">
            {terbaru.map((transaksi) => (
              <BarisTransaksi key={transaksi.id} transaksi={transaksi} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
