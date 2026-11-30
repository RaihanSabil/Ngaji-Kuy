// Membuat akun Admin pertama.
// Pemakaian: node --env-file=.env.local scripts/buat-admin.mjs <nama_pengguna> "<Nama Lengkap>" "<kata_sandi>"
import { createClient } from "@supabase/supabase-js";

const DOMAIN_EMAIL = "pengajian.example.com"; // harus sama dengan src/lib/auth.ts
const [, , username, namaLengkap, sandi] = process.argv;

if (!username || !namaLengkap || !sandi) {
  console.error('Pemakaian: node --env-file=.env.local scripts/buat-admin.mjs <nama_pengguna> "<Nama Lengkap>" "<kata_sandi>"');
  process.exit(1);
}
if (!/^[a-z0-9._-]{3,30}$/.test(username.toLowerCase())) {
  console.error("Nama pengguna 3-30 karakter: huruf, angka, titik, garis bawah, atau tanda hubung.");
  process.exit(1);
}
if (sandi.length < 8) {
  console.error("Kata sandi minimal 8 karakter.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const kunci = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !kunci) {
  console.error("NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local.");
  process.exit(1);
}

const db = createClient(url, kunci, { auth: { autoRefreshToken: false, persistSession: false } });

const { data: role, error: errRole } = await db.from("role").select("id").eq("nama", "Admin").single();
if (errRole || !role) {
  console.error("Role Admin tidak ditemukan.");
  console.error("Detail dari Supabase:", errRole ? `${errRole.code ?? ""} ${errRole.message}` : "tabel role terbaca tetapi kosong");
  console.error("Periksa: (1) berkas SQL sudah dijalankan di proyek Supabase yang SAMA dengan URL di .env.local;");
  console.error("(2) SUPABASE_SERVICE_ROLE_KEY berisi kunci RAHASIA (service role / secret), bukan kunci publik (anon / publishable).");
  process.exit(1);
}

const nama = username.toLowerCase();
const { data: baru, error: errAuth } = await db.auth.admin.createUser({
  email: `${nama}@${DOMAIN_EMAIL}`,
  password: sandi,
  email_confirm: true,
});
if (errAuth || !baru?.user) {
  console.error("Gagal membuat akun:", errAuth?.message ?? "tidak diketahui");
  process.exit(1);
}

const { error: errProfil } = await db.from("profil").insert({
  id: baru.user.id,
  nama_pengguna: nama,
  nama_lengkap: namaLengkap,
  role_id: role.id,
  wajib_ganti_sandi: false,
});
if (errProfil) {
  await db.auth.admin.deleteUser(baru.user.id);
  console.error("Gagal menyimpan profil:", errProfil.message);
  process.exit(1);
}

console.log(`Admin dibuat. Masuk di halaman /masuk dengan nama pengguna: ${nama}`);
