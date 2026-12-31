const formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export function formatRupiah(amount: number, options?: { signed?: boolean }): string {
  const nilai = Math.round(amount);
  const teks = `Rp ${formatter.format(Math.abs(nilai))}`;
  if (options?.signed) return `${nilai < 0 ? "-" : "+"}${teks}`;
  return `${nilai < 0 ? "-" : ""}${teks}`;
}
