import Link from "next/link";

export default function TidakDitemukan() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <p className="text-6xl font-extrabold text-hijau">404</p>
      <h1 className="text-2xl font-extrabold">Halaman tidak ditemukan</h1>
      <p className="text-redup">Alamatnya mungkin salah atau halamannya sudah dipindah.</p>
      <Link href="/" className="inline-flex h-12 items-center rounded-2xl bg-hijau px-6 text-base font-extrabold text-white">Ke halaman absensi</Link>
    </main>
  );
}
