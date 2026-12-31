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

interface LayoutProps {
  page: Page;
  onNavigate: (page: Page) => void;
  email: string;
  onLogout: () => void;
  children: ReactNode;
}

export function Layout({ page, onNavigate, email, onLogout, children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex">
      {/* Sidebar desktop */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white p-5 md:flex">
        <h1 className="px-2 text-xl font-bold text-emerald-700">moneyTracer</h1>

        <nav className="mt-8 flex flex-col gap-1">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                page === item.id
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="mt-auto border-t border-slate-200 pt-4">
          <p className="truncate px-2 text-xs text-slate-500" title={email}>
            {email}
          </p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 transition hover:bg-slate-100"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Konten */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <span className="text-lg font-bold text-emerald-700">moneyTracer</span>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Logout
          </button>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 p-4 pb-28 md:p-8 md:pb-8">
          {children}
        </main>
      </div>

      {/* Menu bawah layar kecil */}
      <nav
        style={{ paddingBottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-slate-200 bg-white pt-2 md:hidden"
      >
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`flex flex-1 flex-col items-center gap-1 py-2 text-xs font-medium transition ${
              page === item.id ? "text-emerald-700" : "text-slate-500"
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
