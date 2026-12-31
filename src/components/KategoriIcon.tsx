const IKON: Record<string, string> = {
  "Makan & Minum": "🍽️",
  Transportasi: "🚗",
  Belanja: "🛍️",
  Tagihan: "🧾",
  Hiburan: "🎬",
  Kesehatan: "💊",
  Gaji: "💰",
  Bonus: "🎁",
  Lainnya: "📦",
};

export function KategoriIcon({ category }: { category: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-base"
    >
      {IKON[category] ?? "📦"}
    </span>
  );
}
