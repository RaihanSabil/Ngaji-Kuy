"use client";

import { useActionState } from "react";
import { simpanTarget, type HasilMateri } from "../actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Props = { kelompokId: number; kelompokNama: string; periode: string; quran: string; hadist: string };

export default function FormTarget({ kelompokId, kelompokNama, periode, quran, hadist }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilMateri, FormData>(simpanTarget, undefined);
  const area = "min-h-28 w-full rounded-2xl border-[1.5px] border-garis bg-white px-4 py-3 text-base outline-none focus-visible:border-hijau";

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="kelompok_id" value={kelompokId} />
      <p className="text-sm text-redup">Target untuk kelompok <b>{kelompokNama}</b>. Hanya terlihat oleh pengurus dan di laporan, tidak tampil di halaman peserta.</p>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Periode
        <input name="periode" required defaultValue={periode} placeholder="Semester 1 2026/2027" className={inputKelas} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Target Qur’an
        <textarea name="target_Quran" defaultValue={quran} className={area} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Target Hadist
        <textarea name="target_Hadist" defaultValue={hadist} className={area} />
      </label>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Target tersimpan.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan target"}</button>
    </form>
  );
}
