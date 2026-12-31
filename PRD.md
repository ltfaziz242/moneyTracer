# PRD: Aplikasi Pencatat Keuangan (v1, Web)

## 1. Tujuan
Mencatat uang masuk dan keluar, lalu melihat saldo dan aktivitas harian. Dipakai terus-menerus lintas bulan dan tahun; kalender menampilkannya per bulan.
Pemakai: 1 orang (pribadi).

## 2. Scope v1

**Masuk:** Login, Beranda, Transaksi, Dompet.

**Tidak masuk:** pendaftaran akun, budget, goals, aset, utang, investasi, automasi, AI advisor, transfer antar dompet, aplikasi mobile.

## 3. Navigasi
Sidebar kiri: Beranda, Transaksi, Dompet. Di layar kecil pindah jadi menu bawah.

## 4. Fitur

### 4.0 Login
- Email + password lewat Supabase Auth, plus tombol Logout.
- Akun dibuat manual di dashboard Supabase; pendaftaran dimatikan.
- Halaman lain hanya bisa dibuka setelah login.

### 4.1 Beranda
**Ringkasan**
- Total saldo semua dompet.
- Total pemasukan dan pengeluaran pada bulan yang dipilih.

**Kalender "Aktivitas Bulan Ini"**
- Grid 7 kolom, mulai Senin: SN SL RB KM JM SB MG.
- Judul bulan + tahun, tombol bulan sebelumnya dan berikutnya.
- Pilihan bulan dan tahun untuk lompat langsung, plus tombol "Hari Ini".
- Default membuka bulan berjalan. Pergantian bulan dan tahun otomatis, tanpa reset data.
- Tiap kotak tanggal menampilkan total keluar (mis. `-365 rb`) dan total masuk (hijau, mis. `+1,5 jt`).
- Warna latar kotak makin pekat kalau pengeluaran hari itu makin besar (relatif terhadap hari terboros di bulan tersebut).
- Hari ini diberi border.
- Tanggal yang belum lewat berwarna abu-abu.
- Klik tanggal: tampil daftar transaksi hari itu.

**10 Transaksi Terbaru**
- Urut dari tanggal terbaru, lalu waktu input terbaru.
- Isi baris: ikon kategori, judul, tanggal, nominal (`-Rp 26.000` / `+Rp 125.000`).
- Link "Lihat Semua" ke halaman Transaksi.

### 4.2 Transaksi
**Form tambah**

| Field | Aturan |
|---|---|
| Tipe | Uang Masuk / Uang Keluar, wajib |
| Nominal | Angka bulat > 0, wajib |
| Dompet | Pilih dari daftar, wajib |
| Kategori | Sesuai tipe, wajib |
| Tanggal | Default hari ini, wajib |
| Catatan | Opsional, maks. 100 karakter |

**Kategori pengeluaran:** Makan & Minum, Transportasi, Belanja, Tagihan, Hiburan, Kesehatan, Lainnya.

**Kategori pemasukan:** Gaji, Bonus, Lainnya.

**Daftar transaksi**
- Semua transaksi, terbaru di atas.
- Filter: bulan + tahun (atau Semua Waktu), tipe, dompet, kategori.
- Daftar dimuat bertahap (50 per halaman) supaya tetap ringan.
- Edit dan hapus (hapus wajib konfirmasi).

Judul baris = catatan. Kalau kosong, pakai nama kategori.

### 4.3 Dompet
- Daftar dompet (contoh: Cash, BCA, Jago) beserta saldonya.
- Total saldo di atas.
- Tambah dompet: nama + saldo awal (boleh 0).
- Edit nama dan saldo awal.
- Hapus hanya kalau belum punya transaksi.

### 4.4 Backup Data
- Tombol Export: unduh semua dompet dan transaksi sebagai file JSON.
- Tombol Import: pulihkan dari file tersebut (konfirmasi dulu, karena menimpa data).
- Letaknya di halaman Dompet.

## 5. Aturan Hitung
- `saldo dompet = saldo awal + total masuk - total keluar`
- Saldo **dihitung** dari transaksi, tidak disimpan, supaya tidak selisih saat transaksi diedit atau dihapus.
- Saldo awal tidak dihitung sebagai pemasukan.
- Saldo dihitung dari seluruh transaksi sejak awal, jadi terbawa ke bulan dan tahun berikutnya.
- Transaksi bertanggal masa depan ditolak.
- Saldo boleh minus, tapi ditampilkan merah.

## 6. Model Data

```ts
type TransactionType = "income" | "expense";

interface Wallet {
  id: string;
  name: string;
  initialBalance: number; // Rupiah, bilangan bulat
  createdAt: string;      // ISO datetime
}

interface Transaction {
  id: string;
  walletId: string;
  type: TransactionType;
  amount: number;         // selalu positif
  category: string;
  note: string;
  date: string;           // YYYY-MM-DD, waktu lokal
  createdAt: string;      // ISO datetime
}
```

## 7. Teknis
- React + Vite + TypeScript + Tailwind CSS.
- Database dan login: Supabase (Postgres, region Singapore), lewat `@supabase/supabase-js`. Tanpa backend sendiri.
- Tabel `wallets` dan `transactions` pakai Row Level Security; tiap user hanya melihat datanya sendiri.
- Kolom database pakai snake_case (`wallet_id`, `initial_balance`, `created_at`) dan punya `user_id`.
- `.env`: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Secret key tidak boleh ada di frontend.
- Supabase membatasi jumlah baris per request, jadi ambil data bertahap supaya hitungan saldo tidak terpotong.
- Akses data lewat satu file (`src/lib/storage.ts`) supaya nanti gampang diganti ke database.
- Keterbatasan paket gratis: project di-pause kalau lama tidak aktif, database 500 MB, tanpa backup otomatis (mitigasi: bagian 4.4).

## 8. Tahapan
1. Setup project, koneksi Supabase, login, layout + navigasi.
2. Dompet (CRUD).
3. Transaksi (form, daftar, edit, hapus).
4. Beranda (ringkasan, kalender, 10 terbaru).
5. Backup (export/import).
6. Rapikan tampilan mobile dan empty state.

## 9. Kriteria Selesai
- [ ] Data tetap ada setelah halaman di-refresh dan sama di perangkat lain.
- [ ] Tanpa login, data tidak bisa dibaca.
- [ ] Transaksi Desember 2026 tetap ada dan saldonya terbawa ke Januari 2027.
- [ ] Hasil export bisa di-import dan datanya sama persis.
- [ ] Dompet saldo awal 100.000, masuk 50.000, keluar 30.000: saldo 120.000.
- [ ] Edit atau hapus transaksi langsung mengubah saldo dan kalender.
- [ ] Kalender cocok dengan hari yang benar (1 Desember 2026 = Selasa).
- [ ] Beranda menampilkan maksimal 10 transaksi terbaru.
- [ ] Form menolak nominal kosong, 0, atau negatif.
