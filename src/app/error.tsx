"use client";

export default function Galat({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="text-2xl font-extrabold">Terjadi kesalahan</h1>
      <p className="text-redup">Coba muat ulang. Kalau masih terjadi, hubungi Admin.</p>
      <button type="button" onClick={reset} className="inline-flex h-12 items-center rounded-2xl bg-hijau px-6 text-base font-extrabold text-white">Coba lagi</button>
    </main>
  );
}
