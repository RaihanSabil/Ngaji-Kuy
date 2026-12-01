"use client";

import { useActionState } from "react";
import { simpanCatatan, type HasilMateri } from "../actions";
import { tombolUtama } from "@/components/gaya";

type Props = { kelompokId: number; bulan: string; isi: string };

export default function FormCatatan({ kelompokId, bulan, isi }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilMateri, FormData>(simpanCatatan, undefined);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="kelompok_id" value={kelompokId} />
      <input type="hidden" name="bulan" value={bulan} />
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Catatan tambahan materi
        <textarea
          name="isi_catatan"
          defaultValue={isi}
          placeholder="Materi lain di luar target yang akan disampaikan di laporan bulanan, misalnya yang sudah terlaksana bulan ini"
          className="min-h-72 w-full rounded-2xl border-[1.5px] border-garis bg-white px-4 py-3 text-base outline-none focus-visible:border-hijau"
        />
      </label>
      <p className="text-sm text-redup">Tampil di slide Laporan Materi, pada kolom Catatan tambahan. Kosongkan lalu simpan untuk menghapus.</p>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Catatan tersimpan.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan catatan"}</button>
    </form>
  );
}
