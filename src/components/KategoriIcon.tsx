const IKON: Record<string, { emoji: string; warna: string }> = {
  "Makan & Minum": { emoji: "🍽️", warna: "bg-amber-50 text-amber-700 ring-amber-100" },
  Transportasi: { emoji: "🚗", warna: "bg-sky-50 text-sky-700 ring-sky-100" },
  Belanja: { emoji: "🛍️", warna: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100" },
  Tagihan: { emoji: "🧾", warna: "bg-violet-50 text-violet-700 ring-violet-100" },
  Hiburan: { emoji: "🎬", warna: "bg-indigo-50 text-indigo-700 ring-indigo-100" },
  Kesehatan: { emoji: "💊", warna: "bg-rose-50 text-rose-700 ring-rose-100" },
  Gaji: { emoji: "💰", warna: "bg-emerald-50 text-emerald-700 ring-emerald-100" },
  Bonus: { emoji: "🎁", warna: "bg-teal-50 text-teal-700 ring-teal-100" },
  Lainnya: { emoji: "📦", warna: "bg-slate-100 text-slate-600 ring-slate-200" },
};

export function KategoriIcon({ category }: { category: string }) {
  const data = IKON[category] ?? IKON.Lainnya;
  return (
    <span
      aria-hidden="true"
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ring-1 ${data.warna}`}
    >
      {data.emoji}
    </span>
  );
}
