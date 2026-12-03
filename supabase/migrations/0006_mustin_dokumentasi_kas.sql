-- Modul 6: Mustin PH, dokumentasi (foto), dan uang kas

create table public.mustin (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create index mustin_tanggal_idx on public.mustin (tanggal desc);

create table public.mustin_poin (
  id uuid primary key default gen_random_uuid(),
  mustin_id uuid not null references public.mustin (id) on delete cascade,
  urutan smallint not null default 0,
  pokok_masalah text not null,
  penyelesaian text,
  status text not null check (status in ('Selesai', 'Belum selesai', 'Diskusi lanjut')),
  tindak_lanjut text check (tindak_lanjut in ('Forum besar', 'Mustin bulan depan')),
  dibawa_dari_poin_id uuid references public.mustin_poin (id) on delete set null
);
create index mustin_poin_mustin_idx on public.mustin_poin (mustin_id);
create index mustin_poin_dibawa_idx on public.mustin_poin (dibawa_dari_poin_id);

create table public.dokumentasi (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  tanggal_kegiatan date,
  tampilkan_tanggal boolean not null default false,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dibuat_pada timestamptz not null default now()
);

create table public.dokumentasi_foto (
  id uuid primary key default gen_random_uuid(),
  dokumentasi_id uuid not null references public.dokumentasi (id) on delete cascade,
  berkas text not null,                    -- jalur file di bucket dokumentasi
  ukuran integer,
  diunggah_pada timestamptz not null default now(),
  dihapus_pada timestamptz
);
create index dokumentasi_foto_dok_idx on public.dokumentasi_foto (dokumentasi_id);

create table public.kas_rekening (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('Bank', 'E-wallet')),
  nama text not null,
  nomor text not null,
  atas_nama text not null,
  urutan smallint not null default 0,
  aktif boolean not null default true
);

alter table public.mustin enable row level security;
alter table public.mustin_poin enable row level security;
alter table public.dokumentasi enable row level security;
alter table public.dokumentasi_foto enable row level security;
alter table public.kas_rekening enable row level security;

grant select, insert, update, delete on
  public.mustin, public.mustin_poin, public.dokumentasi, public.dokumentasi_foto, public.kas_rekening
  to service_role;

insert into public.pengaturan (kunci, nilai) values ('kas_AR', '2000'), ('kas_GPN', '3000')
on conflict (kunci) do nothing;

-- Penyimpanan file (privat). Akses lewat tautan bertanda tangan yang dibuat server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('dokumentasi', 'dokumentasi', false, 2097152, array['image/jpeg']),
  ('kas', 'kas', false, 4194304, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;
