import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Login } from "./components/Login";
import { Layout, type Page } from "./components/Layout";
import { Beranda } from "./pages/Beranda";
import { Transaksi } from "./pages/Transaksi";
import { Dompet } from "./pages/Dompet";
import { getSession, onAuthChange, signOut } from "./lib/storage";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>("beranda");

  useEffect(() => {
    let aktif = true;
    const unsubscribe = onAuthChange((currentUser) => {
      if (aktif) {
        setUser(currentUser);
        setLoading(false);
      }
    });

    getSession()
      .then((session) => {
        if (aktif) {
          setUser(session?.user ?? null);
          setLoading(false);
        }
      })
      .catch(() => {
        if (aktif) setLoading(false);
      });

    return () => {
      aktif = false;
      unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 text-sm font-medium text-slate-500">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-6 w-6 animate-pulse">
            <path d="M4 17.5 9 11l4 3.5L20 6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 6h5v5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        Memuat...
      </div>
    );
  }

  if (!user) return <Login />;

  return (
    <Layout
      page={page}
      onNavigate={setPage}
      email={user.email ?? ""}
      onLogout={() => void signOut()}
    >
      {page === "beranda" && <Beranda onNavigate={setPage} />}
      {page === "transaksi" && <Transaksi onNavigate={setPage} />}
      {page === "dompet" && <Dompet />}
    </Layout>
  );
}
