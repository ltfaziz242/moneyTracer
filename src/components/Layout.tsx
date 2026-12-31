import type { ReactNode } from "react";

export type Page = "beranda" | "transaksi" | "dompet";

const NAV: { id: Page; label: string; icon: ReactNode }[] = [
  {
    id: "beranda",
    label: "Beranda",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: "transaksi",
    label: "Transaksi",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
        <path d="M4 6h16M4 12h16M4 18h10" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: "dompet",
    label: "Dompet",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
        <rect x="3" y="6" width="18" height="14" rx="2" />
        <path d="M3 9h18M16 14h2" strokeLinecap="round" />
      </svg>
    ),
  },
];

function BrandMark({ besar = false }: { besar?: boolean }) {
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/30 ${
        besar ? "h-12 w-12 rounded-2xl" : "h-9 w-9"
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        className={besar ? "h-6 w-6" : "h-5 w-5"}
      >
        <path d="M4 17.5 9 11l4 3.5L20 6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 6h5v5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

interface LayoutProps {
  page: Page;
  onNavigate: (page: Page) => void;
  email: string;
  onLogout: () => void;
  children: ReactNode;
}

export function Layout({ page, onNavigate, email, onLogout, children }: LayoutProps) {
  const inisial = (email.trim()[0] ?? "U").toUpperCase();

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 md:flex">
      {/* Latar dekoratif lembut */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-40 right-[-10%] h-96 w-96 rounded-full bg-emerald-100/70 blur-3xl" />
        <div className="absolute bottom-[-15%] left-[5%] h-80 w-80 rounded-full bg-teal-100/60 blur-3xl" />
      </div>

      {/* Sidebar desktop */}
      <aside className="sticky top-0 z-20 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/90 p-5 backdrop-blur md:flex">
        <div className="flex items-center gap-3 px-1">
          <BrandMark />
          <div className="min-w-0">
            <h1 className="text-base font-extrabold tracking-tight text-slate-900">moneyTracer</h1>
            <p className="text-[11px] font-medium text-slate-400">Catatan keuangan</p>
          </div>
        </div>

        <nav className="mt-8 flex flex-col gap-1.5">
          {NAV.map((item) => {
            const aktif = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={aktif ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                  aktif
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span className={aktif ? "text-white" : "text-slate-400"}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
              {inisial}
            </span>
            <p className="truncate text-xs font-medium text-slate-600" title={email}>
              {email}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 17l-5-5 5-5M5 12h11" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      {/* Konten */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 py-3 backdrop-blur md:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="text-base font-extrabold tracking-tight text-slate-900">moneyTracer</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700" title={email}>
              {inisial}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 pb-32 sm:px-6 md:px-8 md:py-8 md:pb-10">
          {children}
        </main>
      </div>

      {/* Menu bawah layar kecil */}
      <nav
        style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4 md:hidden"
      >
        <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-1 rounded-2xl border border-slate-200/80 bg-white/95 p-1.5 shadow-lg shadow-slate-900/10 backdrop-blur">
          {NAV.map((item) => {
            const aktif = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={aktif ? "page" : undefined}
                className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition ${
                  aktif
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
