-- Modul 2: peserta dan riwayat kategori

create table public.peserta (
  id uuid primary key default gen_random_uuid(),
  nama_lengkap text not null,
  jenis_kelamin char(1) not null check (jenis_kelamin in ('L', 'P')),
  tanggal_lahir date,
  nama_orang_tua text,
  kategori_id smallint not null references public.kategori (id),
  status text not null default 'aktif' check (status in ('aktif', 'nonaktif')),
  tanggal_nonaktif date,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  dihapus_pada timestamptz
);
create unique index peserta_nama_unik on public.peserta (lower(nama_lengkap)) where dihapus_pada is null;
create index peserta_kategori_idx on public.peserta (kategori_id) where dihapus_pada is null;

create table public.riwayat_kategori (
  id bigint generated always as identity primary key,
  peserta_id uuid not null references public.peserta (id) on delete cascade,
  kategori_id smallint not null references public.kategori (id),
  tanggal_berlaku date not null,
  catatan text,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dibuat_pada timestamptz not null default now()
);
create index riwayat_kategori_peserta_idx on public.riwayat_kategori (peserta_id, tanggal_berlaku desc);

-- Dikunci: hanya server aplikasi (service role) yang membaca dan mengubah.
alter table public.peserta enable row level security;
alter table public.riwayat_kategori enable row level security;

grant select, insert, update, delete on public.peserta, public.riwayat_kategori to service_role;
grant usage, select on all sequences in schema public to service_role;
