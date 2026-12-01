"use client";

import { useActionState, useMemo, useState } from "react";
import { buatEvent, type HasilJadwal } from "../actions";
import { inputKelas, tombolSekunder, tombolUtama } from "@/components/gaya";

type Peserta = { id: string; nama: string; kategori: string; jk: string };
type Props = { peserta: Peserta[]; kategori: string[]; hariIni: string };

export default function FormEvent({ peserta, kategori, hariIni }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilJadwal, FormData>(buatEvent, undefined);
  const [katPilih, setKatPilih] = useState<Set<string>>(new Set(kategori));
  const [jk, setJk] = useState<"semua" | "L" | "P">("semua");
  const [terpilih, setTerpilih] = useState<Set<string>>(new Set(peserta.map((p) => p.id)));
  const [cari, setCari] = useState("");

  const cocok = useMemo(
    () => peserta.filter((p) => katPilih.has(p.kategori) && (jk === "semua" || p.jk === jk)),
    [peserta, katPilih, jk],
  );
  const terlihat = useMemo(
    () => peserta.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase())),
    [peserta, cari],
  );

  const terapkanFilter = () => setTerpilih(new Set(cocok.map((p) => p.id)));
  const ubahKategori = (k: string) =>
    setKatPilih((awal) => {
      const baru = new Set(awal);
      if (baru.has(k)) baru.delete(k);
      else baru.add(k);
      return baru;
    });
  const ubahPeserta = (id: string) =>
    setTerpilih((awal) => {
      const baru = new Set(awal);
      if (baru.has(id)) baru.delete(id);
      else baru.add(id);
      return baru;
    });

  return (
    <form action={aksi} className="flex flex-col gap-4">
      {[...terpilih].map((id) => <input key={id} type="hidden" name="peserta_id" value={id} />)}
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Judul atau topik
        <input name="judul" required placeholder="Contoh: Pengelolaan keuangan di masa remaja" className={inputKelas} />
      </label>
      <div className="grid grid-cols-3 gap-3">
        <label className="col-span-3 flex flex-col gap-1.5 text-sm font-bold sm:col-span-1">Tanggal<input name="tanggal" type="date" required min={hariIni} className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Jam buka<input name="jam_buka" type="time" required defaultValue="20:00" className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Jam tutup<input name="jam_tutup" type="time" required defaultValue="21:30" className={inputKelas} /></label>
      </div>

      <section className="flex flex-col gap-3 rounded-2xl bg-krem p-4">
        <h2 className="text-base font-extrabold">Sasaran peserta</h2>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-sm font-bold">Kategori</legend>
          <div className="flex flex-wrap gap-2">
            {kategori.map((k) => (
              <label key={k} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-3 text-sm font-bold">
                <input type="checkbox" checked={katPilih.has(k)} onChange={() => ubahKategori(k)} className="size-5 accent-hijau" />{k}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-sm font-bold">Jenis kelamin</legend>
          <div className="flex flex-wrap gap-2">
            {([["semua", "Semua"], ["L", "Laki-laki"], ["P", "Perempuan"]] as const).map(([nilai, label]) => (
              <label key={nilai} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-3 text-sm font-bold">
                <input type="radio" name="filter_jk" checked={jk === nilai} onChange={() => setJk(nilai)} className="size-5 accent-hijau" />{label}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" onClick={terapkanFilter} className={`${tombolSekunder} self-start`}>Pilih sesuai filter ({cocok.length})</button>
      </section>

      <section className="flex flex-col gap-2">
        <p className="text-sm font-extrabold">Peserta terpilih: {terpilih.size}</p>
        <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama untuk menambah atau mengeluarkan" aria-label="Cari nama peserta" className={inputKelas} />
        <ul className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-2xl bg-krem p-2">
          {terlihat.map((p) => (
            <li key={p.id}>
              <label className="flex min-h-11 items-center gap-3 rounded-xl bg-white px-3 text-sm font-bold">
                <input type="checkbox" checked={terpilih.has(p.id)} onChange={() => ubahPeserta(p.id)} className="size-5 accent-hijau" />
                <span className="flex-1 truncate">{p.nama}</span>
                <span className="text-xs text-redup">{p.kategori} · {p.jk}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan event"}</button>
    </form>
  );
}
