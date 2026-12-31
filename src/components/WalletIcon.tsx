interface BrandDompet {
  label: string;
  warna: string;
  cocok: string[];
  kecuali?: string[];
}

// Ikon berupa monogram berwarna khas bank/dompet digital.
// Bukan logo resmi, hanya penanda visual supaya dompet gampang dibedakan.
const BRANDS: BrandDompet[] = [
  // Tunai
  { label: "CASH", warna: "bg-emerald-600 text-white", cocok: ["cash", "tunai", "uang tunai"] },

  // Bank konvensional
  { label: "BCA", warna: "bg-[#0060af] text-white", cocok: ["bca"] },
  { label: "BRI", warna: "bg-[#00529c] text-white", cocok: ["bri"] },
  { label: "BNI", warna: "bg-[#f37021] text-white", cocok: ["bni"] },
  {
    label: "MDR",
    warna: "bg-[#003d79] text-amber-300",
    cocok: ["mandiri"],
  },
  {
    label: "BSI",
    warna: "bg-[#00a39d] text-white",
    cocok: ["bsi", "bank syariah indonesia"],
  },
  { label: "CIMB", warna: "bg-[#a6192e] text-white", cocok: ["cimb", "cimb niaga"] },
  { label: "PRMT", warna: "bg-[#00a651] text-white", cocok: ["permata"] },
  { label: "DMN", warna: "bg-[#f58220] text-white", cocok: ["danamon"] },
  { label: "BTN", warna: "bg-[#005b9f] text-white", cocok: ["btn", "tabungan negara"] },
  { label: "OCBC", warna: "bg-[#e2231a] text-white", cocok: ["ocbc"] },
  { label: "MEGA", warna: "bg-[#0055a5] text-white", cocok: ["mega"] },
  { label: "PNN", warna: "bg-[#005dab] text-white", cocok: ["panin"] },
  { label: "BJB", warna: "bg-[#f7941d] text-white", cocok: ["bjb", "bank bjb"] },
  { label: "MBB", warna: "bg-[#ffc72c] text-slate-900", cocok: ["maybank"] },
  { label: "DBS", warna: "bg-[#e60028] text-white", cocok: ["dbs"] },
  { label: "UOB", warna: "bg-[#e31837] text-white", cocok: ["uob"] },
  { label: "HSBC", warna: "bg-[#db0011] text-white", cocok: ["hsbc"] },
  { label: "CITI", warna: "bg-[#056dae] text-white", cocok: ["citi", "citibank"] },
  { label: "MNC", warna: "bg-[#0054a6] text-white", cocok: ["mnc"] },
  { label: "KB", warna: "bg-[#fdb913] text-slate-900", cocok: ["bukopin", "kb bank"] },

  // Bank digital
  { label: "JAGO", warna: "bg-[#ffce00] text-slate-900", cocok: ["jago"] },
  { label: "SEA", warna: "bg-[#ff5f00] text-white", cocok: ["seabank", "sea bank"] },
  { label: "JNS", warna: "bg-[#0067b1] text-white", cocok: ["jenius"] },
  { label: "blu", warna: "bg-[#0072ce] text-white", cocok: ["blu"] },
  { label: "NEO", warna: "bg-[#5b2c83] text-white", cocok: ["neo", "neo bank"] },
  { label: "ALLO", warna: "bg-[#0d9488] text-white", cocok: ["allo"] },
  { label: "SUPER", warna: "bg-slate-900 text-white", cocok: ["superbank", "super bank"] },
  { label: "RAYA", warna: "bg-[#0072bc] text-white", cocok: ["raya"] },
  { label: "TMRW", warna: "bg-[#e60028] text-white", cocok: ["tmrw"] },
  { label: "SAQU", warna: "bg-violet-600 text-white", cocok: ["saqu"] },
  { label: "HBNK", warna: "bg-rose-600 text-white", cocok: ["hibank", "hi bank"] },

  // E-wallet populer
  { label: "GoPay", warna: "bg-[#00aed6] text-white", cocok: ["gopay", "go pay", "gojek"] },
  { label: "OVO", warna: "bg-[#4c3494] text-white", cocok: ["ovo"] },
  {
    label: "DANA",
    warna: "bg-[#118eea] text-white",
    cocok: ["dana"],
    kecuali: ["darurat", "pendidikan", "investasi", "tabungan", "simpanan", "emas"],
  },
  { label: "SPay", warna: "bg-[#ee4d2d] text-white", cocok: ["shopeepay", "shopee pay", "shopee"] },
  { label: "Link", warna: "bg-[#e82529] text-white", cocok: ["linkaja", "link aja"] },
  { label: "iSaku", warna: "bg-[#e31e24] text-white", cocok: ["isaku", "i saku"] },
];

const WARNA_UMUM = [
  "bg-emerald-50 text-emerald-600 ring-emerald-100",
  "bg-sky-50 text-sky-600 ring-sky-100",
  "bg-violet-50 text-violet-600 ring-violet-100",
  "bg-amber-50 text-amber-600 ring-amber-100",
  "bg-rose-50 text-rose-600 ring-rose-100",
];

export const SARAN_DOMPET = [
  "Cash",
  "BCA",
  "BRI",
  "BNI",
  "Mandiri",
  "BSI",
  "Jago",
  "SeaBank",
  "Jenius",
  "GoPay",
  "OVO",
  "DANA",
];

function normalisasi(teks: string): string {
  return teks.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function cariBrand(nama: string): BrandDompet | null {
  const teks = normalisasi(nama);
  if (!teks) return null;
  const kata = teks.split(" ");

  for (const brand of BRANDS) {
    if (brand.kecuali?.some((k) => kata.includes(k))) continue;
    const cocok = brand.cocok.some((k) =>
      k.includes(" ") ? teks.includes(k) : kata.includes(k),
    );
    if (cocok) return brand;
  }
  return null;
}

interface WalletIconProps {
  name: string;
  index?: number;
}

export function WalletIcon({ name, index = 0 }: WalletIconProps) {
  const brand = cariBrand(name);

  if (brand) {
    const ukuran =
      brand.label.length <= 3
        ? "text-[11px]"
        : brand.label.length === 4
          ? "text-[10px]"
          : "text-[9px]";
    return (
      <span
        aria-hidden="true"
        title={brand.label}
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-black tracking-tight shadow-sm ring-1 ring-black/5 ${brand.warna} ${ukuran}`}
      >
        {brand.label}
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${
        WARNA_UMUM[index % WARNA_UMUM.length]
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
        <rect x="3" y="6" width="18" height="14" rx="2" />
        <path d="M3 9h18M16 14h2" strokeLinecap="round" />
      </svg>
    </span>
  );
}
