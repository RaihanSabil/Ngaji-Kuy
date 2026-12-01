-- Modul 4: materi per sesi, target pencapaian, dan catatan tambahan bulanan

create table public.materi_sesi (
  id uuid primary key default gen_random_uuid(),
  sesi_id uuid not null references public.sesi (id) on delete cascade,
  jenis text not null check (jenis in ('Quran', 'Hadist', 'Lainnya')),
  judul_atau_bagian text not null,        -- surah/bab/bagian, atau judul untuk materi lainnya
  halaman text,
  materi_penunjang text,                  -- hanya untuk Quran dan Hadist
  diisi_oleh uuid references auth.users (id) on delete set null,
  diubah_pada timestamptz not null default now(),
  unique (sesi_id, jenis)
);

create table public.target_materi (
  id uuid primary key default gen_random_uuid(),
  kelompok_id smallint not null references public.kelompok (id),
  periode text not null,                  -- misalnya "Semester 1 2026/2027"
  jenis text not null check (jenis in ('Quran', 'Hadist')),
  isi_target text not null,
  diubah_oleh uuid references auth.users (id) on delete set null,
  diubah_pada timestamptz not null default now(),
  unique (kelompok_id, periode, jenis)
);

create table public.catatan_materi (
  id uuid primary key default gen_random_uuid(),
  kelompok_id smallint not null references public.kelompok (id),
  bulan date not null,                    -- tanggal 1 pada bulan catatan
  isi_catatan text not null,
  diubah_oleh uuid references auth.users (id) on delete set null,
  diubah_pada timestamptz not null default now(),
  unique (kelompok_id, bulan)
);

alter table public.materi_sesi enable row level security;
alter table public.target_materi enable row level security;
alter table public.catatan_materi enable row level security;

grant select, insert, update, delete on public.materi_sesi, public.target_materi, public.catatan_materi to service_role;
