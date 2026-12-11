-- Modul Keuangan (Migrasi 0009): Buku Kas Umum, Iuran Kas Mingguan Peserta, & Tabungan Qurban Bersama
-- Aman dijalankan baik pada database baru maupun database yang sudah menjalankan 0009 versi lama (idempotent).

-- 1. Tabel Transaksi Buku Kas Umum (Pemasukan & Pengeluaran)
create table if not exists public.kas_transaksi (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  tahun integer not null,
  tipe text not null check (tipe in ('masuk', 'keluar')),
  sumber text not null default 'umum' check (sumber in ('umum', 'iuran')),
  kategori_transaksi text not null,
  keterangan text not null,
  nominal integer not null check (nominal > 0),
  peserta_id uuid references public.peserta(id) on delete set null,
  jumlah_minggu integer not null default 0,
  dicatat_oleh uuid references auth.users(id) on delete set null,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_kas_transaksi_tahun_tanggal
  on public.kas_transaksi (tahun desc, tanggal desc, dibuat_pada desc);

create index if not exists idx_kas_transaksi_peserta
  on public.kas_transaksi (peserta_id);

-- 2. Tabel Rekap Iuran Mingguan Peserta per Tahun (Kalender Selasa: maksimal 52–53 minggu/tahun)
create table if not exists public.kas_iuran_peserta (
  id uuid primary key default gen_random_uuid(),
  peserta_id uuid not null references public.peserta(id) on delete cascade,
  tahun integer not null,
  minggu_terbayar integer not null default 0 check (minggu_terbayar >= 0 and minggu_terbayar <= 54),
  total_nominal integer not null default 0 check (total_nominal >= 0),
  diubah_pada timestamptz not null default now(),
  unique (peserta_id, tahun)
);

-- Pastikan constraint minggu_terbayar (0..54) tetap sesuai jika tabel sudah pernah dibuat sebelumnya
alter table public.kas_iuran_peserta
  drop constraint if exists kas_iuran_peserta_minggu_terbayar_check;

alter table public.kas_iuran_peserta
  add constraint kas_iuran_peserta_minggu_terbayar_check
  check (minggu_terbayar >= 0 and minggu_terbayar <= 54);

create index if not exists idx_kas_iuran_peserta_tahun
  on public.kas_iuran_peserta (tahun, peserta_id);

-- 3. Tabel Transaksi Tabungan Qurban Bersama
create table if not exists public.tabungan_qurban_transaksi (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  tahun integer not null,
  tipe text not null check (tipe in ('setor', 'keluar')),
  peserta_id uuid references public.peserta(id) on delete set null,
  nama_penyetor text,
  keterangan text not null,
  nominal integer not null check (nominal > 0),
  dicatat_oleh uuid references auth.users(id) on delete set null,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_tabungan_qurban_tanggal
  on public.tabungan_qurban_transaksi (tanggal desc, dibuat_pada desc);

-- 4. Keamanan Row Level Security & Hak Akses Server (service_role)
alter table public.kas_transaksi enable row level security;
alter table public.kas_iuran_peserta enable row level security;
alter table public.tabungan_qurban_transaksi enable row level security;

grant select, insert, update, delete on public.kas_transaksi to service_role;
grant select, insert, update, delete on public.kas_iuran_peserta to service_role;
grant select, insert, update, delete on public.tabungan_qurban_transaksi to service_role;

-- 5. Migrasi otomatis data rekening lama dari `kas_rekening` (dari migrasi 0006)
--    ke kunci terpadu `keuangan_rekening` di tabel `pengaturan` sebelum tabel lama dihapus.
do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public' and table_name = 'kas_rekening'
  ) then
    if not exists (
      select 1 from public.pengaturan where kunci = 'keuangan_rekening'
    ) then
      insert into public.pengaturan (kunci, nilai)
      select
        'keuangan_rekening',
        coalesce(
          jsonb_agg(
            jsonb_build_object(
              'id', id::text,
              'bank', nama,
              'nomor', nomor,
              'atasNama', atas_nama
            )
            order by urutan asc, nama asc
          ),
          '[]'::jsonb
        )
      from public.kas_rekening
      where aktif = true;
    end if;
  end if;
end $$;

-- 6. Bersihkan tabel lama `kas_rekening` dan kunci pengaturan kas lama (dari migrasi 0006)
drop table if exists public.kas_rekening cascade;

delete from public.pengaturan
where kunci in ('kas_AR', 'kas_GPN', 'kas_ar', 'kas_gpn', 'kas_qris', 'kas_rekening', 'kas_nominal');
