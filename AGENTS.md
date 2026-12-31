# AGENTS.md

Aplikasi pencatat keuangan pribadi berbasis web. Spesifikasi lengkap ada di `PRD.md`, baca dulu sebelum ngoding.

## Stack
React + Vite + TypeScript + Tailwind CSS. Database dan login: Supabase.

## Perintah
- `npm install` : pasang dependency
- `npm run dev` : jalankan lokal
- `npm run build` : cek error dan build

## Struktur
```
src/
  pages/        Beranda.tsx, Transaksi.tsx, Dompet.tsx
  components/   komponen UI
  lib/          supabase.ts, storage.ts, calc.ts, format.ts
  types.ts
```

## Aturan Kode
- Akses data Supabase hanya lewat `lib/storage.ts`; client dibuat di `lib/supabase.ts`.
- Rahasia ada di `.env` (masuk `.gitignore`). Jangan pakai secret / service_role key.
- Jangan ubah skema atau policy database tanpa tanya.
- Perhitungan saldo dan total hanya di `lib/calc.ts`.
- Uang disimpan sebagai integer Rupiah. Format tampilan di `lib/format.ts`.
- Tanggal transaksi pakai string `YYYY-MM-DD` waktu lokal. Jangan pakai `toISOString()` untuk ini, karena di WIB tanggalnya bisa mundur sehari.
- Teks UI pakai Bahasa Indonesia.

## Cara Kerja
- Kerjakan satu tahap (lihat PRD bagian 8), lalu berhenti dan tunggu konfirmasi.
- Ubah bagian yang perlu saja, jangan rewrite seluruh file.
- Jelaskan perubahan dengan singkat, step by step, pakai Bahasa Indonesia casual.
- Jangan tambah fitur atau library di luar PRD tanpa tanya.
- Jalankan `npm run build` sebelum bilang selesai.
