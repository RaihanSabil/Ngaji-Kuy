-- Modul 7: pembatasan percobaan login berulang

create table public.percobaan_login (
  kunci text primary key,                 -- "u:namapengguna" atau "ip:alamat"
  gagal integer not null default 0,
  terkunci_sampai timestamptz,
  diubah_pada timestamptz not null default now()
);

alter table public.percobaan_login enable row level security;
grant select, insert, update, delete on public.percobaan_login to service_role;
