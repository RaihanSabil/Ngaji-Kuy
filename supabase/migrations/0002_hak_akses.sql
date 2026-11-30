-- Modul 1 (lanjutan): hak akses tabel.
-- Proyek Supabase baru tidak lagi memberi hak akses otomatis pada tabel baru di schema public,
-- jadi hak yang dibutuhkan harus diberikan secara eksplisit.

grant usage on schema public to anon, authenticated, service_role;

-- Server aplikasi (service role) boleh membaca dan mengubah semua tabel.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Pengguna yang sudah login hanya boleh membaca profil dan role (dibatasi lagi oleh aturan RLS).
grant select on public.profil, public.role to authenticated;
grant execute on function public.peran_saya() to authenticated;

-- Tabel yang dibuat pada modul berikutnya otomatis dapat hak untuk server aplikasi.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges for role postgres in schema public
  grant usage, select on sequences to service_role;
