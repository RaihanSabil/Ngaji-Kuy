import Link from "next/link";
import Hakcipta from "@/components/Hakcipta";

// Sementara. Halaman absensi peserta dibuat di Modul 3.
export default function Beranda() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-5 py-8">
      <div className="rounded-3xl bg-white p-6 shadow-sm">
        <h1 className="text-3xl font-extrabold">Pengajian Remaja</h1>
        <p className="mt-2 text-redup">Halaman absensi peserta akan hadir di Modul 3.</p>
      </div>
      <Link href="/masuk" className="text-center text-sm font-extrabold text-hijau-tua">
        Pengurus? Masuk
      </Link>
      <Hakcipta />
    </main>
  );
}
