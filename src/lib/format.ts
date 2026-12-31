const formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(amount: number, options?: { signed?: boolean }): string {
  const nilai = Math.round(amount);
  const teks = `Rp ${formatter.format(Math.abs(nilai))}`;
  if (options?.signed) return `${nilai < 0 ? "-" : "+"}${teks}`;
  return `${nilai < 0 ? "-" : ""}${teks}`;
}

export function tanggalLokalHariIni(): string {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const hari = String(sekarang.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${hari}`;
}

export function tanggalValid(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [tahun, bulan, hari] = date.split("-").map(Number);
  const cek = new Date(tahun, bulan - 1, hari);
  return (
    cek.getFullYear() === tahun &&
    cek.getMonth() === bulan - 1 &&
    cek.getDate() === hari
  );
}

export function formatTanggal(date: string): string {
  const [tahun, bulan, hari] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(tahun, bulan - 1, hari));
}
