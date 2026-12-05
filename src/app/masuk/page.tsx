import Link from "next/link";
import { redirect } from "next/navigation";
import { ambilProfil } from "@/lib/auth";
import Hakcipta from "@/components/Hakcipta";
import Logo from "@/components/Logo";
import FormMasuk from "./form";

export default async function HalamanMasuk() {
  const profil = await ambilProfil();
  if (profil?.aktif) redirect(profil.wajib_ganti_sandi ? "/ganti-sandi" : "/pengurus");

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-8">
      <div className="flex w-full max-w-sm flex-col items-center gap-4">
        <div className="kaca-blur flex w-full flex-col items-center gap-4 rounded-t-[11rem] rounded-b-[2rem] bg-white px-6 pb-7 pt-10">
          <Logo varian="login" lebar={190} />
          <span className="rounded-full bg-hijau-tua/10 px-3.5 py-1 text-sm font-extrabold text-hijau-tua">Pengurus dan Admin</span>
          <div className="w-full"><FormMasuk /></div>
          <p className="text-center text-sm text-redup">Lupa kata sandi? Hubungi Admin untuk mengatur ulang.</p>
        </div>
        <Link href="/" className="text-center text-sm font-extrabold text-hijau-tua">← Kembali ke halaman absensi</Link>
        <Hakcipta />
      </div>
    </main>
  );
}
