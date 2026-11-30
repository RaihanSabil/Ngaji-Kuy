import Link from "next/link";
import { redirect } from "next/navigation";
import { ambilProfil } from "@/lib/auth";
import Hakcipta from "@/components/Hakcipta";
import FormMasuk from "./form";

export default async function HalamanMasuk() {
  const profil = await ambilProfil();
  if (profil?.aktif) redirect(profil.wajib_ganti_sandi ? "/ganti-sandi" : "/pengurus");

  return (
    <main className="min-h-dvh lg:grid lg:grid-cols-[5fr_7fr]">
      <section className="hidden flex-col justify-center gap-2 bg-hijau px-14 text-white lg:flex">
        <span className="text-base font-bold">Sistem Absensi</span>
        <span className="text-5xl font-extrabold leading-tight">Pengajian Remaja</span>
      </section>
      <section className="flex min-h-dvh items-center justify-center px-5 py-8">
        <div className="flex w-full max-w-sm flex-col gap-4">
          <div className="flex flex-col gap-4 rounded-3xl bg-white p-6 shadow-sm">
            <div className="flex flex-col gap-1">
              <span className="self-start rounded-full bg-hijau-muda px-3 py-1 text-sm font-bold text-hijau-tua">
                Pengurus dan Admin
              </span>
              <h1 className="mt-1 text-3xl font-extrabold">Masuk</h1>
              <p className="text-sm text-redup">Pengajian Remaja</p>
            </div>
            <FormMasuk />
            <p className="text-center text-sm text-redup">
              Lupa kata sandi? Hubungi Admin untuk mengatur ulang.
            </p>
          </div>
          <Link href="/" className="text-center text-sm font-extrabold text-hijau-tua">
            ← Kembali ke halaman absensi
          </Link>
          <Hakcipta />
        </div>
      </section>
    </main>
  );
}
