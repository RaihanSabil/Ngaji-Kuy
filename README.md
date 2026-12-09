# Ngaji Kuy! — Sistem Informasi Absensi & Pembinaan Generus

<p align="center"> <strong>Aplikasi Web Manajemen Kehadiran, Capaian Materi, dan Evaluasi Bulanan Pengajian Remaja & Muda-Mudi</strong> </p>

<p align="center"> <img src="https://img.shields.io/badge/Next.js-App_Router-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" /> <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /> <img src="https://img.shields.io/badge/Tailwind_CSS-Modern_UI-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" /> <img src="https://img.shields.io/badge/Supabase-PostgreSQL\_&\_Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" /> <img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" /> </p>

---

## Tentang Proyek

**Ngaji Kuy!** adalah sistem aplikasi web full-stack berbasis *mobile-first* yang dirancang untuk mendigitalisasi administrasi pengajian remaja dan muda-mudi. Sistem ini menggantikan pencatatan kehadiran manual menjadi alur terintegrasi mulai dari *check-in* mandiri peserta lewat ponsel, pemantauan real-time oleh pengurus, penutupan sesi otomatis berbasis *cron job*, rekapitulasi laporan bulanan maupun tahunan, hingga mode presentasi proyektor `16:9` untuk musyawarah evaluasi rutin.

---

## Fitur Utama

### 1. Portal Check-In Peserta (Mobile-First)

* **Pencarian Nama Instan (*Searchable Autocomplete*):** Peserta cukup mengetik beberapa huruf namanya untuk memilih dari daftar aktif, mencegah kesalahan ketik (*typo*) maupun duplikasi data.
* **Validasi Waktu & Sesi Otomatis:** Tanggal, hari, dan jam kehadiran tercatat otomatis sesuai waktu server saat sesi pengajian berstatus aktif.
* **Pilihan Status Kehadiran & Izin:** Mendukung pencatatan status **Hadir** maupun **Izin** (dilengkapi kolom keterangan alasan berhalangan hadir).

### 2. Manajemen Sesi & Otomatisasi "Alpha"

* **Jadwal & Kontrol Sesi Pengurus:** Pengurus dapat membuka, memantau, atau menutup sesi pengajian sesuai kelompok binaan (*Pengajian Remaja* dan *Pengajian Muda-Mudi*).
* **Penutupan Sesi Otomatis (*Cron Job*):** Endpoint terproteksi (`/api/cron/tutup-sesi`) yang berjalan terjadwal untuk menutup sesi yang melewati batas waktu secara otomatis.
* **Kalkulasi Alpha Dinamis:** Peserta aktif yang tidak mengirimkan konfirmasi kehadiran hingga sesi ditutup otomatis diklasifikasikan sebagai **Alpha** dalam rekapitulasi.

### 3. Laporan Interaktif, Ekspor & Cetak

* **Dashboard Analitik Bulanan & Tahunan:** Visualisasi grafik interaktif (diagram donat komposisi kehadiran, tren kehadiran per sesi, sebaran kategori APR/AR/GPN, serta perbandingan metrik dengan bulan sebelumnya).
* **Penilaian Kriteria Keaktifan:** Klasifikasi otomatis status keaktifan peserta (*Baik*, *Cukup*, *Kurang*, *Sangat kurang*) berdasarkan ambang persentase kehadiran.
* **Ekspor Excel (`.xlsx`) & Mode Cetak:** Unduh rekapitulasi bulanan dan tahunan ke berkas Excel terstruktur maupun cetak laporan bersih ramah kertas (`@media print`).

### 4. Mode Presentasi Proyektor (`16:9`)

* **Kanvas Slide Adaptif:** Dirancang khusus dengan rasio `16:9` menggunakan unit responsif `cqw` agar proporsional baik di layar proyektor maupun ponsel mode lanskap (*fullscreen*).
* **Generasi Slide Otomatis:** Menyusun seluruh materi musyawarah secara otomatis dari database—mulai dari *Slide Pembuka* (ringkasan peserta aktif, rata-rata kehadiran, dan jumlah sesi), *Data Sensus*, *Ringkasan & Grafik Kehadiran*, *Daftar Peserta*, *Capaian Materi (Al-Qur'an, Hadist, Penunjang)*, *Notulensi Mustin PH*, *Galeri Dokumentasi*, hingga *Slide Penutup*.

### 5. Administrasi Pengurus, Materi & Keamanan Akun

* **Manajemen Materi, Mustin PH & Dokumentasi:** Pencatatan kurikulum pengajian, target triwulan, notulensi musyawarah pengurus harian, dokumentasi foto kegiatan, serta kas pengajian.
* **Keamanan Autentikasi Berlapis:**
  * *Brute-force Protection:* Penguncian sementara otomatis selama 15 menit setelah 5 kali percobaan gagal per akun atau 20 kali per alamat IP.
  * *Pembatasan Multi-Device (Maks. 3 Perangkat — FIFO):* Setiap akun dibatasi maksimal 3 sesi perangkat aktif bersamaan; login di perangkat ke-4 otomatis mengeluarkan sesi perangkat paling lama.
  * *Aktivasi Sandi Baru & Auto-Logout:* Pengguna baru maupun akun yang diatur ulang sandinya wajib membuat kata sandi baru (minimal 8 karakter kombinasi huruf dan angka) saat login pertama kali, serta dilengkapi *auto-logout* setelah 1 jam tidak aktif.
  * *Audit Trail (Activity Log):* Mencatat riwayat aktivitas penting pengurus dan admin untuk transparansi pengelolaan data.

---

## Arsitektur & Tumpukan Teknologi

| Lapisan | Teknologi | Peran dalam Sistem |
| :--- | :--- | :--- |
| **Framework & Routing** | Next.js (App Router) & TypeScript | Server Components, Server Actions, API Routes, dan Middleware proteksi rute. |
| **Antarmuka & Styling** | Tailwind CSS | Desain responsif *mobile-first*, tata letak proyektor `16:9`, dan gaya cetak khusus. |
| **Database & Auth** | Supabase (PostgreSQL + Auth + Storage) | Penyimpanan relasional, Row Level Security (RLS), manajemen sesi, dan penyimpanan foto dokumentasi. |
| **Visualisasi & Ekspor** | Custom SVG Charts & SheetJS (`xlsx`) | Grafik donat & batang bertumpuk tanpa beban bundle besar serta generator berkas Excel. |
| **Deployment & Otomasi** | Vercel & Cron-Job.org | Continuous Deployment dari GitHub dan eksekusi penjadwalan penutup sesi otomatis. |

---

## Struktur Direktori Utama

```text
├── src/
│   ├── app/
│   │   ├── admin/               # Manajemen akun, pengaturan ambang, log aktivitas & cadangan
│   │   ├── api/cron/tutup-sesi/ # Endpoint otomatisasi penutupan sesi pengajian
│   │   ├── cetak/laporan/       # Tampilan laporan siap cetak (Print / PDF)
│   │   ├── ganti-sandi/         # Alur pembaruan kata sandi wajib saat aktivasi/reset akun
│   │   ├── keluar/              # Route handler logout lokal per perangkat
│   │   ├── masuk/               # Autentikasi pengurus dengan rate-limiting & sesi FIFO
│   │   ├── pengurus/            # Dashboard, peserta, jadwal sesi, materi, mustin, dokumentasi & laporan
│   │   ├── presentasi/          # Mode presentasi proyektor 16:9 interaktif
│   │   └── page.tsx             # Halaman check-in mandiri peserta
│   ├── components/              # Komponen UI (Shell, Grafik SVG, KriteriaChip, FormAbsen)
│   ├── lib/                     # Utilitas auth, laporan, batas login, logging & klien Supabase
│   └── middleware.ts            # Validasi klaim sesi, batas diam 1 jam & pengecekan perangkat aktif
└── supabase/
    └── migrations/              # Skema tabel, relasi, indeks, dan kebijakan keamanan database
```

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat

* **Node.js** versi 18.18 atau lebih baru
* Akun dan proyek **Supabase** aktif

### Langkah-langkah

1. **Kloning repositori ini:**

   ```bash
   git clone https://github.com/RaihanSabil/Ngaji-Kuy.git
   cd nama-repositori-anda
   ```

2. **Instal dependensi proyek:**

   ```bash
   npm install
   ```

3. **Siapkan database Supabase:**

   * Buka menu **SQL Editor** pada dashboard proyek Supabase Anda.
   * Jalankan seluruh berkas skrip SQL di dalam folder `supabase/migrations/` secara berurutan dari nomor awal hingga akhir.

4. **Konfigurasi Environment Variables:** Salin berkas `.env.example` menjadi `.env.local`, lalu isi kredensial proyek Anda:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
   CRON_SECRET=kata_kunci_acak_minimal_24_karakter
   ```

5. **Jalankan server pengembangan:**

   ```bash
   npm run dev
   ```

   Akses aplikasi melalui browser di `http://localhost:3000` (halaman peserta) atau `http://localhost:3000/masuk` (portal pengurus/admin).

---

## Kontribusi & Pengembangan

Proyek ini dikembangkan sebagai solusi digitalisasi administrasi kegiatan pembinaan generasi muda sekaligus bagian dari portofolio pengembangan aplikasi web full-stack modern. Masukan dan pengembangan lanjutan selalu terbuka.