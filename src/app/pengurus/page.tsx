import { wajibLogin } from "@/lib/auth";
import { kartuKelas } from "@/components/gaya";

// Sementara. Beranda berisi sesi hari ini dibuat di Modul 3.
export default async function BerandaPengurus() {
  const profil = await wajibLogin();
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold">Beranda</h1>
      <div className={kartuKelas}>
        <p className="text-lg font-extrabold">Halo, {profil.nama_lengkap}</p>
        <p className="mt-1 text-redup">
          Login berhasil. Sesi hari ini, absensi massal, dan pengingat akan muncul di sini pada modul berikutnya.
        </p>
      </div>
    </div>
  );
}
