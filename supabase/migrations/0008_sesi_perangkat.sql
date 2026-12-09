-- Simpan sebagai supabase/migrations/0008_sesi_perangkat.sql
create table if not exists public.sesi_aktif (
  id uuid primary key default gen_random_uuid(),
  pengguna_id uuid not null references auth.users(id) on delete cascade,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_sesi_aktif_pengguna
  on public.sesi_aktif (pengguna_id, dibuat_pada asc);

alter table public.sesi_aktif enable row level security;
grant select, insert, update, delete on public.sesi_aktif to service_role;
