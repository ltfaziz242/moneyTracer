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
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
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
