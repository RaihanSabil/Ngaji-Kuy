"use client";

import { useActionState, useMemo, useState } from "react";
import { pindahKategori, type HasilPeserta } from "../actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Item = { id: string; nama: string; kategori: string };
type Props = { peserta: Item[]; kategori: { id: number; nama: string }[]; terpilihAwal: string[]; hariIni: string };

export default function FormPindah({ peserta, kategori, terpilihAwal, hariIni }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilPeserta, FormData>(pindahKategori, undefined);
  const [cari, setCari] = useState("");
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set(terpilihAwal));

  const tampil = useMemo(
    () => peserta.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase())),
    [peserta, cari],
  );
  const ubah = (id: string) =>
    setTerpilih((awal) => {
      const baru = new Set(awal);
      if (baru.has(id)) baru.delete(id);
      else baru.add(id);
      return baru;
    });

  return (
    <form action={aksi} className="flex flex-col gap-4">
      {[...terpilih].map((id) => (
        <input key={id} type="hidden" name="peserta_id" value={id} />
      ))}

      <div className="flex flex-col gap-2">
        <p className="text-sm font-bold">Peserta terpilih: {terpilih.size}</p>
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama peserta" aria-label="Cari nama peserta" className={inputKelas} />
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-2xl bg-krem p-2">
          {tampil.map((p) => (
            <li key={p.id}>
              <label className="flex min-h-11 items-center gap-3 rounded-xl bg-white px-3 text-sm font-bold">
                <input type="checkbox" checked={terpilih.has(p.id)} onChange={() => ubah(p.id)} className="size-5 accent-hijau" />
                <span className="flex-1 truncate">{p.nama}</span>
                <span className="text-xs text-redup">{p.kategori}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Kategori tujuan</legend>
        <div className="flex flex-wrap gap-3">
          {kategori.map((k) => (
            <label key={k.id} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-bold">
              <input type="radio" name="kategori_id" value={k.id} required className="size-5 accent-hijau" />
              {k.nama}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Tanggal berlaku
        <input name="tanggal_berlaku" type="date" required max={hariIni} defaultValue={hariIni} className={inputKelas} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Catatan (opsional)
        <textarea name="catatan" rows={2} placeholder="Misalnya: naik ke AR karena sudah tuntas materi" className="w-full rounded-2xl border-[1.5px] border-garis bg-white px-4 py-3 text-base outline-none focus-visible:border-hijau" />
      </label>
      <p className="rounded-xl bg-hijau-muda px-3 py-2 text-sm">Riwayat kategori tersimpan. Sesi sebelum tanggal berlaku tetap memakai kategori lama.</p>

      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">{hasil.jumlah} peserta dipindahkan.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Memindahkan..." : "Pindahkan"}</button>
    </form>
  );
}
