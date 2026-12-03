"use client";

import { useActionState } from "react";
import { simpanNominal, unggahQris, type HasilKas } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

const Pesan = ({ h }: { h: HasilKas }) => (
  <>
    {h?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{h.error}</p>}
    {h?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Tersimpan.</p>}
  </>
);

export function FormNominal({ ar, gpn }: { ar: number; gpn: number }) {
  const [hasil, aksi, proses] = useActionState<HasilKas, FormData>(simpanNominal, undefined);
  return (
    <form action={aksi} className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">AR (Rp)<input name="kas_AR" type="number" min={0} defaultValue={ar} className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">GPN (Rp)<input name="kas_GPN" type="number" min={0} defaultValue={gpn} className={inputKelas} /></label>
      </div>
      <Pesan h={hasil} />
      <button type="submit" disabled={proses} className={`${tombolUtama} sm:w-48`}>{proses ? "Menyimpan..." : "Simpan nominal"}</button>
    </form>
  );
}

export function FormQris() {
  const [hasil, aksi, proses] = useActionState<HasilKas, FormData>(unggahQris, undefined);
  return (
    <form action={aksi} className="flex flex-col gap-3">
      <input type="file" name="berkas" accept="image/png,image/jpeg,image/webp" required className="block w-full rounded-2xl border-2 border-dashed border-garis bg-krem p-4 text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-hijau file:px-4 file:py-2 file:font-extrabold file:text-white" />
      <Pesan h={hasil} />
      <button type="submit" disabled={proses} className={`${tombolUtama} sm:w-48`}>{proses ? "Mengunggah..." : "Ganti gambar QRIS"}</button>
    </form>
  );
}
