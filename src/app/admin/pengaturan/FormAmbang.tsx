"use client";

import { useActionState } from "react";
import { simpanAmbang, type HasilAtur } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

export default function FormAmbang({ nilai }: { nilai: number }) {
  const [hasil, aksi, proses] = useActionState<HasilAtur, FormData>(simpanAmbang, undefined);
  return (
    <form action={aksi} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-bold">Jumlah hadir per bulan untuk kriteria Baik<input name="ambang_baik" type="number" min={1} max={10} defaultValue={nilai} className={`${inputKelas} sm:w-40`} /></label>
      <p className="text-xs text-redup">Cukup, Kurang, dan Sangat kurang mengikuti aturan yang disepakati. Untuk bulan dengan sesi lebih sedikit, batasnya menyesuaikan.</p>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Tersimpan.</p>}
      <button type="submit" disabled={proses} className={`${tombolUtama} sm:w-48`}>{proses ? "Menyimpan..." : "Simpan"}</button>
    </form>
  );
}
