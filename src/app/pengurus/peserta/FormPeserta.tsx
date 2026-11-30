"use client";

import Link from "next/link";
import { useActionState } from "react";
import { tambahPeserta, ubahPeserta, type HasilPeserta } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

export type PesertaAwal = {
  id: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  tanggal_lahir: string | null;
  nama_orang_tua: string | null;
  kategori_nama: string;
};

type Props = {
  mode: "baru" | "ubah";
  kategori: { id: number; nama: string }[];
  awal?: PesertaAwal;
};

export default function FormPeserta({ mode, kategori, awal }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilPeserta, FormData>(
    mode === "baru" ? tambahPeserta : ubahPeserta,
    undefined,
  );

  return (
    <form action={aksi} className="flex flex-col gap-4">
      {awal && <input type="hidden" name="id" value={awal.id} />}
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama lengkap
        <input name="nama_lengkap" required defaultValue={awal?.nama_lengkap} className={inputKelas} />
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Jenis kelamin</legend>
        <div className="flex gap-3">
          {[["L", "Laki-laki"], ["P", "Perempuan"]].map(([nilai, label]) => (
            <label key={nilai} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-bold">
              <input type="radio" name="jenis_kelamin" value={nilai} required defaultChecked={awal?.jenis_kelamin === nilai} className="size-5 accent-hijau" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Tanggal lahir (boleh kosong)
        <input name="tanggal_lahir" type="date" defaultValue={awal?.tanggal_lahir ?? ""} className={inputKelas} />
      </label>

      {mode === "baru" ? (
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold">Kategori</legend>
          <div className="flex flex-wrap gap-3">
            {kategori.map((k) => (
              <label key={k.id} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-bold">
                <input type="radio" name="kategori_id" value={k.id} required className="size-5 accent-hijau" />
                {k.nama}
              </label>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="flex flex-col gap-1.5 text-sm font-bold">
          Kategori
          <div className="flex items-center justify-between rounded-2xl bg-hijau-muda px-4 py-3">
            <span>{awal?.kategori_nama}</span>
            <Link href={`/pengurus/peserta/pindah?id=${awal?.id}`} className="text-hijau-tua underline">Pindah kategori</Link>
          </div>
        </div>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama orang tua (salah satu, utamanya ayah)
        <input name="nama_orang_tua" defaultValue={awal?.nama_orang_tua ?? ""} className={inputKelas} />
      </label>

      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>
      )}
      <button type="submit" disabled={proses} className={tombolUtama}>
        {proses ? "Menyimpan..." : mode === "baru" ? "Simpan peserta" : "Simpan perubahan"}
      </button>
    </form>
  );
}
