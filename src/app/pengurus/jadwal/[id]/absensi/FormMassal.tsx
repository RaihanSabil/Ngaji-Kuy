"use client";

import { useActionState, useMemo, useState } from "react";
import { simpanAbsensiMassal, type HasilJadwal } from "../../actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Peserta = { id: string; nama: string; kategori: string };
type Props = { sesiId: string; peserta: Peserta[]; terkunci: Record<string, string> };
const PILIHAN = [["Hadir", "H"], ["Izin", "I"], ["Sakit", "S"], ["Alfa", "A"]] as const;

export default function FormMassal({ sesiId, peserta, terkunci }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilJadwal, FormData>(simpanAbsensiMassal, undefined);
  const [cari, setCari] = useState("");
  const [dicentang, setDicentang] = useState<Set<string>>(new Set());
  const [status, setStatus] = useState<Record<string, string>>({});

  const terlihat = useMemo(() => peserta.filter((p) => p.nama.toLowerCase().includes(cari.trim().toLowerCase())), [peserta, cari]);
  const bebas = peserta.filter((p) => !terkunci[p.id]);

  const tandaiSemuaHadir = () => {
    setDicentang(new Set(bebas.map((p) => p.id)));
    setStatus(Object.fromEntries(bebas.map((p) => [p.id, "Hadir"])));
  };
  const centang = (id: string) =>
    setDicentang((awal) => {
      const baru = new Set(awal);
      if (baru.has(id)) baru.delete(id);
      else baru.add(id);
      return baru;
    });
  const pilihStatus = (id: string, nilai: string) => {
    setStatus((s) => ({ ...s, [id]: nilai }));
    setDicentang((awal) => new Set(awal).add(id));
  };
  const statusDari = (id: string) => status[id] ?? "Hadir";

  const ringkas = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 } as Record<string, number>;
  dicentang.forEach((id) => (ringkas[statusDari(id)] += 1));

  return (
    <form action={aksi} className="flex flex-col gap-3 pb-28">
      <input type="hidden" name="sesi_id" value={sesiId} />
      {[...dicentang].map((id) => (
        <span key={id}>
          <input type="hidden" name="peserta_id" value={id} />
          <input type="hidden" name={`status_${id}`} value={statusDari(id)} />
        </span>
      ))}
      <input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari nama peserta" aria-label="Cari nama peserta" className={inputKelas} />
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={tandaiSemuaHadir} className="h-11 rounded-xl bg-hijau px-4 text-sm font-extrabold text-white">Tandai semua Hadir</button>
        <span className="text-sm text-redup">{dicentang.size} dipilih</span>
      </div>

      <ul className="flex flex-col gap-1.5">
        {terlihat.map((p) => {
          const kunci = terkunci[p.id];
          if (kunci) {
            return (
              <li key={p.id} className="flex min-h-14 items-center gap-3 rounded-2xl bg-kuning-muda px-3 py-2">
                <input type="checkbox" disabled aria-label={`${p.nama} sudah absen`} className="size-6" />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{p.nama}</span><span className="text-xs text-kuning-tua">{p.kategori}</span></span>
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-kuning-tua">
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10 5.5v5.5M10 14v.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                  Sudah absen: {kunci}
                </span>
              </li>
            );
          }
          return (
            <li key={p.id} className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-3 py-2 shadow-sm">
              <input type="checkbox" checked={dicentang.has(p.id)} onChange={() => centang(p.id)} aria-label={`Pilih ${p.nama}`} className="size-6 accent-hijau" />
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-extrabold">{p.nama}</span><span className="text-xs text-redup">{p.kategori}</span></span>
              <span className="flex gap-1">
                {PILIHAN.map(([nilai, singkat]) => (
                  <button key={nilai} type="button" aria-label={nilai} aria-pressed={dicentang.has(p.id) && statusDari(p.id) === nilai} onClick={() => pilihStatus(p.id, nilai)}
                    className={`size-11 rounded-xl text-sm font-extrabold ${dicentang.has(p.id) && statusDari(p.id) === nilai ? "bg-hijau text-white" : "bg-hijau-muda text-hijau-tua"}`}>{singkat}</button>
                ))}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-16 border-t border-garis bg-white px-4 py-3 md:bottom-0 md:left-64">
        <div className="mx-auto flex max-w-3xl flex-col gap-1.5">
          <p className="text-center text-xs text-redup">Hadir {ringkas.Hadir} · Izin {ringkas.Izin} · Sakit {ringkas.Sakit} · Alfa {ringkas.Alfa}</p>
          {hasil?.error && <p role="alert" className="text-center text-sm font-bold text-red-800">{hasil.error}</p>}
          {hasil?.sukses && <p role="status" className="text-center text-sm font-bold text-hijau-tua">{hasil.tersimpan} absensi tersimpan{hasil.dilewati ? `, ${hasil.dilewati} dilewati` : ""}.</p>}
          <button type="submit" disabled={proses || dicentang.size === 0} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan absensi"}</button>
        </div>
      </div>
    </form>
  );
}
