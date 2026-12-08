import { redirect } from "next/navigation";
import { ambilProfil } from "@/lib/auth";
import FormGantiSandi from "./form";

export default async function HalamanGantiSandi() {
  const profil = await ambilProfil();
  if (!profil || !profil.aktif) redirect("/masuk");
  if (!profil.wajib_ganti_sandi) redirect("/pengurus");

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-8">
      <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-hijau-tua">Aktivasi Akun</p>
          <h1 className="mt-1 text-2xl font-extrabold">Buat kata sandi baru</h1>
        </div>
        <p className="rounded-xl bg-kuning-muda px-3 py-2 text-sm text-kuning-tua">
          Halo <b>{profil.nama_lengkap}</b>, silakan buat kata sandi baru sebelum mulai menggunakan sistem.
        </p>
        <FormGantiSandi />
      </div>
    </main>
  );
}