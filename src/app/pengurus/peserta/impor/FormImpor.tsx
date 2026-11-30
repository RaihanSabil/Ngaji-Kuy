"use client";

import { useActionState } from "react";
import Link from "next/link";
import { pratinjauImpor, simpanImpor, type HasilPratinjau, type HasilSimpan } from "./actions";
import { tombolSekunder, tombolUtama } from "@/components/gaya";

export default function FormImpor() {
  const [pratinjau, aksiPratinjau, memeriksa] = useActionState<HasilPratinjau, FormData>(pratinjauImpor, undefined);
  const [simpan, aksiSimpan, menyimpan] = useActionState<HasilSimpan, FormData>(simpanImpor, undefined);

  const baris = pratinjau?.baris ?? [];
  const siap = baris.filter((b) => b.galat.length === 0);
  const bermasalah = baris.length - siap.length;

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-hijau-tua">1. Unduh template</h2>
        <p className="text-sm text-redup">Kolom: nama lengkap, jenis kelamin (L/P), tanggal lahir, kategori, nama orang tua.</p>
        <a href="/pengurus/peserta/template" className={`${tombolSekunder} self-start`}>Unduh template</a>
      </section>

      <form action={aksiPratinjau} className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-extrabold text-hijau-tua">2. Unggah berkas</h2>
        <input
          type="file"
          name="berkas"
          accept=".xlsx"
          required
          className="block w-full rounded-2xl border-2 border-dashed border-garis bg-krem p-4 text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-hijau file:px-4 file:py-2 file:font-extrabold file:text-white"
        />
        <button type="submit" disabled={memeriksa} className={`${tombolSekunder} self-start`}>{memeriksa ? "Memeriksa..." : "Periksa berkas"}</button>
        {pratinjau?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{pratinjau.error}</p>}
      </form>

      {baris.length > 0 && (
        <section className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold text-hijau-tua">3. Pratinjau</h2>
            <div className="flex gap-2 text-xs font-extrabold">
              <span className="rounded-full bg-hijau-muda px-3 py-1 text-hijau-tua">{siap.length} siap</span>
              <span className="rounded-full bg-red-100 px-3 py-1 text-red-800">{bermasalah} perlu diperbaiki</span>
            </div>
          </div>
          <ul className="flex max-h-96 flex-col gap-1.5 overflow-y-auto">
            {baris.map((b) => (
              <li key={b.nomor} className={`flex flex-col rounded-xl px-3 py-2 text-sm ${b.galat.length ? "bg-red-50 text-red-900" : "bg-hijau-muda text-hijau-tua"}`}>
                <span className="font-extrabold">Baris {b.nomor} · {b.nama || "(tanpa nama)"} · {b.kategori || "-"}</span>
                <span>{b.galat.length ? b.galat.join(", ") : "Siap disimpan"}</span>
              </li>
            ))}
          </ul>
          {bermasalah > 0 && <p className="text-sm text-redup">Perbaiki baris merah di Excel lalu unggah lagi, atau simpan yang siap saja dan lewati sisanya.</p>}
          <form action={aksiSimpan} className="flex flex-col gap-2">
            <input type="hidden" name="data" value={JSON.stringify(siap)} />
            <button type="submit" disabled={menyimpan || siap.length === 0 || simpan?.sukses === true} className={tombolUtama}>
              {menyimpan ? "Menyimpan..." : `Simpan ${siap.length} peserta yang siap`}
            </button>
            <p className="text-xs text-redup">Tidak ada data yang tersimpan sebelum kamu menekan tombol ini.</p>
            {simpan?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{simpan.error}</p>}
            {simpan?.sukses && (
              <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">
                {simpan.jumlah} peserta tersimpan{simpan.dilewati ? `, ${simpan.dilewati} dilewati` : ""}.{" "}
                <Link href="/pengurus/peserta" className="underline">Lihat daftar peserta</Link>
              </p>
            )}
          </form>
        </section>
      )}
    </div>
  );
}
