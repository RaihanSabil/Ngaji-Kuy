"use client";

import { useActionState } from "react";
import { buatDokumentasi, ubahDokumentasi, type HasilDok } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Props = { awal?: { id: string; judul: string; tanggal: string | null; tampilkan: boolean } };

export default function FormDokumentasi({ awal }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilDok, FormData>(awal ? ubahDokumentasi : buatDokumentasi, undefined);
  return (
    <form action={aksi} className="flex flex-col gap-4">
      {awal && <input type="hidden" name="id" value={awal.id} />}
      <label className="flex flex-col gap-1.5 text-sm font-bold">Judul kegiatan<input name="judul" required defaultValue={awal?.judul} className={inputKelas} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">Tanggal kegiatan (boleh kosong)<input name="tanggal_kegiatan" type="date" defaultValue={awal?.tanggal ?? ""} className={inputKelas} /></label>
      <label className="flex min-h-11 items-center gap-3 text-sm font-bold">
        <input type="checkbox" name="tampilkan_tanggal" defaultChecked={awal?.tampilkan} className="size-6 accent-hijau" />
        Tampilkan tanggal di laporan
      </label>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">Perubahan tersimpan.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : awal ? "Simpan perubahan" : "Simpan dan lanjut unggah foto"}</button>
    </form>
  );
}
