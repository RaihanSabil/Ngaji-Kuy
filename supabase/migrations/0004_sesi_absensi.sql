-- Modul 3: sesi, peserta sasaran event, absensi, dan fungsi penutupan sesi

create table public.sesi (
  id uuid primary key default gen_random_uuid(),
  kelompok_id smallint references public.kelompok (id),      -- kosong untuk event lintas kelompok
  jenis text not null default 'rutin' check (jenis in ('rutin', 'event')),
  judul text,                                                 -- judul untuk event
  tanggal date not null,
  jam_buka time not null default '20:00',
  jam_tutup time not null default '21:30',
  batas_dispensasi time not null default '23:59:59',          -- 24.00
  status text not null default 'terjadwal' check (status in ('terjadwal', 'dibuka', 'selesai', 'dibatalkan')),
  ditutup_pada timestamptz,
  ditutup_otomatis boolean not null default false,
  dibuat_oleh uuid references auth.users (id) on delete set null,
  dibuat_pada timestamptz not null default now(),
  check (jenis = 'event' or kelompok_id is not null)
);
create unique index sesi_rutin_unik on public.sesi (kelompok_id, tanggal) where jenis = 'rutin';
create index sesi_tanggal_idx on public.sesi (tanggal);
create index sesi_status_idx on public.sesi (status) where status in ('terjadwal', 'dibuka');

create table public.peserta_sesi (
  sesi_id uuid not null references public.sesi (id) on delete cascade,
  peserta_id uuid not null references public.peserta (id) on delete cascade,
  primary key (sesi_id, peserta_id)
);

create table public.absensi (
  id uuid primary key default gen_random_uuid(),
  sesi_id uuid not null references public.sesi (id) on delete cascade,
  peserta_id uuid not null references public.peserta (id) on delete cascade,
  status text not null check (status in ('Hadir', 'Izin', 'Sakit', 'Alfa')),
  catatan text,
  dicatat_oleh uuid references auth.users (id) on delete set null,   -- kosong jika peserta absen sendiri
  dicatat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  unique (sesi_id, peserta_id)
);
create index absensi_peserta_idx on public.absensi (peserta_id);

alter table public.sesi enable row level security;
alter table public.peserta_sesi enable row level security;
alter table public.absensi enable row level security;

-- Peserta sasaran sesi rutin pada suatu tanggal: kategori pada tanggal itu termasuk kelompok
-- sesi, dan peserta masih aktif pada tanggal tersebut.
create or replace function public.peserta_sasaran_rutin(p_kelompok smallint, p_tanggal date)
returns table (id uuid, nama_lengkap text, jenis_kelamin char, kategori text)
language sql
stable
as $$
  select p.id, p.nama_lengkap, p.jenis_kelamin, k.nama
  from public.peserta p
  join lateral (
    select r.kategori_id
    from public.riwayat_kategori r
    where r.peserta_id = p.id and r.tanggal_berlaku <= p_tanggal
    order by r.tanggal_berlaku desc, r.id desc
    limit 1
  ) rk on true
  join public.kategori k on k.id = rk.kategori_id and k.kelompok_id = p_kelompok
  where p.dihapus_pada is null
    and (p.status = 'aktif' or p.tanggal_nonaktif > p_tanggal)
$$;

-- Menutup sesi: peserta sasaran yang belum absen otomatis dicatat Alfa. Mengembalikan jumlah Alfa.
create or replace function public.tutup_sesi(p_sesi uuid, p_otomatis boolean, p_oleh uuid)
returns integer
language plpgsql
as $$
declare
  s public.sesi%rowtype;
  n integer := 0;
begin
  select * into s from public.sesi where id = p_sesi for update;
  if not found or s.status in ('selesai', 'dibatalkan') then
    return 0;
  end if;

  if s.jenis = 'rutin' then
    insert into public.absensi (sesi_id, peserta_id, status, dicatat_oleh)
    select s.id, x.id, 'Alfa', p_oleh
    from public.peserta_sasaran_rutin(s.kelompok_id, s.tanggal) x
    on conflict (sesi_id, peserta_id) do nothing;
  else
    insert into public.absensi (sesi_id, peserta_id, status, dicatat_oleh)
    select s.id, ps.peserta_id, 'Alfa', p_oleh
    from public.peserta_sesi ps
    where ps.sesi_id = s.id
    on conflict (sesi_id, peserta_id) do nothing;
  end if;
  get diagnostics n = row_count;

  update public.sesi
  set status = 'selesai', ditutup_pada = now(), ditutup_otomatis = p_otomatis
  where id = s.id;
  return n;
end
$$;

grant select, insert, update, delete on public.sesi, public.peserta_sesi, public.absensi to service_role;
grant execute on function public.peserta_sasaran_rutin(smallint, date) to service_role;
grant execute on function public.tutup_sesi(uuid, boolean, uuid) to service_role;
