-- Modul 1: fondasi (kelompok, kategori, role, izin, profil, pengaturan, activity log)

create table public.kelompok (
  id smallint generated always as identity primary key,
  nama text not null unique
);

create table public.kategori (
  id smallint generated always as identity primary key,
  nama text not null unique,
  kelompok_id smallint not null references public.kelompok (id),
  urutan smallint not null default 0
);

create table public.role (
  id smallint generated always as identity primary key,
  nama text not null unique
);

create table public.izin_role (
  role_id smallint not null references public.role (id) on delete cascade,
  kode_izin text not null,
  primary key (role_id, kode_izin)
);

create table public.profil (
  id uuid primary key references auth.users (id) on delete cascade,
  nama_pengguna text not null unique,
  nama_lengkap text not null,
  role_id smallint not null references public.role (id),
  aktif boolean not null default true,
  wajib_ganti_sandi boolean not null default true,
  login_terakhir timestamptz,
  dibuat_pada timestamptz not null default now()
);

create table public.pengaturan (
  kunci text primary key,
  nilai jsonb not null
);

create table public.activity_log (
  id bigint generated always as identity primary key,
  pengguna_id uuid references auth.users (id) on delete set null,
  aksi text not null,
  objek text,
  objek_id text,
  data_sebelum jsonb,
  data_sesudah jsonb,
  waktu timestamptz not null default now()
);
create index activity_log_waktu_idx on public.activity_log (waktu desc);

-- Data awal
insert into public.kelompok (nama) values ('AR-GPN'), ('APR');

insert into public.kategori (nama, kelompok_id, urutan)
select 'APR', id, 1 from public.kelompok where nama = 'APR';
insert into public.kategori (nama, kelompok_id, urutan)
select k.nama, g.id, k.urutan
from public.kelompok g,
     (values ('AR', 2), ('GPN-A', 3), ('GPN-B', 4)) as k (nama, urutan)
where g.nama = 'AR-GPN';

insert into public.role (nama) values ('Admin'), ('Pengurus');

insert into public.izin_role (role_id, kode_izin)
select r.id, i
from public.role r,
     unnest(array['peserta.kelola', 'sesi.kelola', 'absensi.kelola', 'materi.kelola',
                  'mustin.kelola', 'dokumentasi.kelola', 'laporan.lihat']) as i;

insert into public.izin_role (role_id, kode_izin)
select r.id, i
from public.role r,
     unnest(array['akun.kelola', 'pengaturan.kelola', 'kas.kelola', 'log.lihat',
                  'data.hapus_permanen']) as i
where r.nama = 'Admin';

insert into public.pengaturan (kunci, nilai) values
  ('jam_buka', '"20:00"'),
  ('jam_tutup', '"21:30"'),
  ('tutup_otomatis', '"24:00"'),
  ('ambang_baik', '3');

-- Keamanan: semua tabel dikunci. Perubahan data lewat server (service role).
alter table public.kelompok enable row level security;
alter table public.kategori enable row level security;
alter table public.role enable row level security;
alter table public.izin_role enable row level security;
alter table public.profil enable row level security;
alter table public.pengaturan enable row level security;
alter table public.activity_log enable row level security;

create function public.peran_saya()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select r.nama
  from public.profil p
  join public.role r on r.id = p.role_id
  where p.id = auth.uid() and p.aktif
$$;

create policy "baca kelompok" on public.kelompok for select to authenticated using (true);
create policy "baca kategori" on public.kategori for select to authenticated using (true);
create policy "baca role" on public.role for select to authenticated using (true);
create policy "baca izin role" on public.izin_role for select to authenticated using (true);
create policy "baca pengaturan" on public.pengaturan for select to authenticated using (true);
create policy "baca profil sendiri" on public.profil for select to authenticated using (id = auth.uid());
create policy "admin baca semua profil" on public.profil for select to authenticated using (public.peran_saya() = 'Admin');
create policy "admin baca log" on public.activity_log for select to authenticated using (public.peran_saya() = 'Admin');
