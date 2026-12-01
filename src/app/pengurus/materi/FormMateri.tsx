"use client";

import { useActionState, useState } from "react";
import { simpanMateri, type HasilMateri } from "./actions";
import { JENIS_MATERI, LABEL_BAGIAN, LABEL_MATERI, type BarisMateri, type JenisMateri } from "@/lib/materi";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Props = { sesiId: string; awal: BarisMateri[] };

export default function FormMateri({ sesiId, awal }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilMateri, FormData>(simpanMateri, undefined);
  const [dipilih, setDipilih] = useState<Set<JenisMateri>>(new Set(awal.map((a) => a.jenis)));
  const [penunjang, setPenunjang] = useState<Set<JenisMateri>>(new Set(awal.filter((a) => a.materi_penunjang).map((a) => a.jenis)));
  const nilai = (j: JenisMateri) => awal.find((a) => a.jenis === j);

  const ubah = (j: JenisMateri, set: Set<JenisMateri>, tulis: (s: Set<JenisMateri>) => void) => {
    const baru = new Set(set);
    if (baru.has(j)) baru.delete(j);
    else baru.add(j);
    tulis(baru);
  };

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="sesi_id" value={sesiId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-extrabold">Pilih materi pada sesi ini</legend>
        <div className="flex flex-wrap gap-2">
          {JENIS_MATERI.map((j) => (
            <label key={j} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-extrabold ${dipilih.has(j) ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}>
              <input type="checkbox" name="jenis" value={j} checked={dipilih.has(j)} onChange={() => ubah(j, dipilih, setDipilih)} className="sr-only" />
              {LABEL_MATERI[j]}
            </label>
          ))}
        </div>
        <p className="text-xs text-redup">Hanya materi yang dipilih yang tampil di halaman absensi peserta.</p>
      </fieldset>

      {JENIS_MATERI.filter((j) => dipilih.has(j)).map((j) => (
        <section key={j} className="flex flex-col gap-3 rounded-2xl bg-krem p-4">
          <h2 className="text-base font-extrabold text-hijau-tua">{LABEL_MATERI[j]}</h2>
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <label className="flex flex-col gap-1.5 text-sm font-bold">{LABEL_BAGIAN[j]}<input name={`bagian_${j}`} required defaultValue={nilai(j)?.judul_atau_bagian} className={inputKelas} /></label>
            <label className="flex flex-col gap-1.5 text-sm font-bold">Halaman<input name={`halaman_${j}`} defaultValue={nilai(j)?.halaman ?? ""} className={inputKelas} /></label>
          </div>
          {j !== "Lainnya" && (
            <>
              <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
                <input type="checkbox" name={`ada_penunjang_${j}`} checked={penunjang.has(j)} onChange={() => ubah(j, penunjang, setPenunjang)} className="size-6 accent-hijau" />
                Ada materi penunjang
              </label>
              {penunjang.has(j) && (
                <label className="flex flex-col gap-1.5 text-sm font-bold">Materi penunjang<input name={`penunjang_${j}`} defaultValue={nilai(j)?.materi_penunjang ?? ""} className={inputKelas} /></label>
              )}
            </>
          )}
        </section>
      ))}

      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Materi tersimpan.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan materi"}</button>
    </form>
  );
}
