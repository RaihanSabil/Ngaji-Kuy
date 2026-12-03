# Sistem Absensi Pengajian Remaja

Modul 1 (fondasi): login nama pengguna, role Admin dan Pengurus, kerangka navigasi responsif, dan menu Akun untuk Admin.
Modul 2: peserta (daftar, tambah, ubah, nonaktifkan, hapus oleh Admin, pindah kategori) dan impor Excel dengan template.
Modul 3: jadwal sesi rutin dan event, halaman absensi peserta, absensi massal, buka/tutup absensi, dan penutupan otomatis.
Modul berikutnya (peserta, absensi, materi, laporan, dll.) ditambahkan bertahap.

## Yang dipakai
Next.js (App Router) + TypeScript + Tailwind CSS, Supabase (database, login), Vercel (hosting).

## Pemasangan, langkah demi langkah

### 1. Siapkan proyek di komputer
1. Pasang Node.js versi 20 atau lebih baru.
2. Buka folder proyek ini di terminal, lalu jalankan: `npm install`

### 2. Buat proyek Supabase
1. Di supabase.com, buat proyek baru. Pilih wilayah terdekat (Singapore) dan simpan kata sandi database.
2. Buka **SQL Editor**. Tempel seluruh isi `supabase/migrations/0001_fondasi.sql`, lalu **Run**. Lalu tempel isi `supabase/migrations/0002_hak_akses.sql`, **Run** (memberi hak akses tabel, wajib untuk proyek Supabase baru). Lalu tempel isi `supabase/migrations/0003_peserta.sql`, **Run** (Modul 2: peserta). Terakhir tempel isi `supabase/migrations/0004_sesi_absensi.sql`, **Run** (Modul 3: sesi dan absensi).
3. Buka **Authentication > Sign In / Providers**, lalu **matikan** pilihan yang mengizinkan pendaftaran pengguna baru (Allow new users to sign up). Akun hanya boleh dibuat Admin.
4. Buka **Project Settings > API**. Catat tiga nilai: Project URL, kunci publik (anon atau publishable), dan kunci rahasia (service role atau secret).

### 3. Isi pengaturan lokal
1. Salin `.env.example` menjadi `.env.local`.
2. Isi tiga nilai dari langkah 2. Kunci rahasia jangan dibagikan dan jangan diunggah ke GitHub (`.env.local` sudah diabaikan oleh git).

### 4. Buat akun Admin pertama
```
node --env-file=.env.local scripts/buat-admin.mjs namaadmin "Nama Lengkap" "KataSandiKuat123"
```
Kata sandi minimal 8 karakter.

### 5. Jalankan dan coba
```
npm run dev
```
Buka http://localhost:3000, klik **Pengurus? Masuk**, lalu masuk dengan akun Admin. Buka menu **Lainnya > Akun** (di layar lebar: menu samping **Akun**) untuk membuat akun Pengurus.

### 6. Pasang di Vercel
1. Unggah proyek ke repositori GitHub.
2. Di vercel.com, **Add New > Project**, pilih repositori itu.
3. Pada **Environment Variables**, isi tiga nilai yang sama seperti `.env.local`.
4. **Deploy**.

## Catatan
- Nama pengguna dipetakan ke email internal (`nama@pengajian.example.com`) hanya agar cocok dengan Supabase. Email tidak pernah dikirim.
- Pembatasan percobaan login berulang dan batas sesi tidak aktif ditambahkan di modul pemolesan akhir.

## Kecepatan di Vercel
- `vercel.json` mengatur fungsi server di wilayah **Singapura (sin1)**. Pilih wilayah database Supabase yang sama (Singapore). Kalau database kamu di wilayah lain, ubah nilai `regions` di `vercel.json` ke wilayah terdekat dengannya.
- Setelah deploy, cek di Vercel: **Settings > Functions > Function Region** harus sama dengan wilayah Supabase.

## Penutupan sesi otomatis (cron-job.org)
1. Buat kata kunci acak yang panjang, isi sebagai `CRON_SECRET` di `.env.local` dan di Environment Variables Vercel, lalu deploy ulang.
2. Di cron-job.org, buat pekerjaan baru:
   - URL: `https://ALAMAT-WEBSITEMU.vercel.app/api/cron/tutup-sesi`
   - Jadwal: setiap 10 menit
   - Di bagian **Advanced > Headers**, tambahkan `Authorization` dengan nilai `Bearer KATA_KUNCI_RAHASIA`
3. Cron harian bawaan Vercel (00.05 WIB) ikut berjalan sebagai cadangan lewat `vercel.json`.

## Daftar periksa akhir sebelum dipakai
1. SQL sudah dijalankan berurutan: 0001 sampai 0007.
2. Penyimpanan Supabase punya dua bucket privat: `dokumentasi` dan `kas`.
3. Environment Variables di Vercel terisi: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`.
4. Pendaftaran pengguna baru di Supabase dimatikan (Authentication).
5. cron-job.org memanggil `/api/cron/tutup-sesi` setiap 10 menit (sekaligus menutup sesi, menghapus foto lewat 3 bulan, dan menjaga database tetap aktif).
6. Unduh **Cadangan** (menu Admin) setiap awal bulan dan simpan di Google Drive.

## Keamanan
- Percobaan login salah 5 kali untuk satu nama pengguna (atau 20 kali dari satu alamat) mengunci login 15 menit.
- Sesi otomatis berakhir jika 12 jam tidak ada aktivitas (ubah `BATAS_DIAM_MS` di `src/middleware.ts`).
