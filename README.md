# Sistem Absensi Pengajian Remaja

Modul 1 (fondasi): login nama pengguna, role Admin dan Pengurus, kerangka navigasi responsif, dan menu Akun untuk Admin.
Modul 2: peserta (daftar, tambah, ubah, nonaktifkan, pindah kategori) dan impor Excel dengan template.
Modul berikutnya (peserta, absensi, materi, laporan, dll.) ditambahkan bertahap.

## Yang dipakai
Next.js (App Router) + TypeScript + Tailwind CSS, Supabase (database, login), Vercel (hosting).

## Pemasangan, langkah demi langkah

### 1. Siapkan proyek di komputer
1. Pasang Node.js versi 20 atau lebih baru.
2. Buka folder proyek ini di terminal, lalu jalankan: `npm install`

### 2. Buat proyek Supabase
1. Di supabase.com, buat proyek baru. Pilih wilayah terdekat (Singapore) dan simpan kata sandi database.
2. Buka **SQL Editor**. Tempel seluruh isi `supabase/migrations/0001_fondasi.sql`, lalu **Run**. Lalu tempel isi `supabase/migrations/0002_hak_akses.sql`, **Run** (memberi hak akses tabel, wajib untuk proyek Supabase baru). Terakhir tempel isi `supabase/migrations/0003_peserta.sql`, **Run** (Modul 2: peserta).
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
