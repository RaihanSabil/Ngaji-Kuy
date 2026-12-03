"use client";

import { useActionState, useState } from "react";
import { simpanMustin, type HasilMustin } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

export type PoinForm = {
  kunci: string; id?: string; dariId?: string; pokok: string; penyelesaian: string;
  status: "Selesai" | "Belum selesai" | "Diskusi lanjut"; tindak: "" | "Forum besar" | "Mustin bulan depan"; terbawa?: boolean;
};
type Props = { mustinId?: string; tanggalAwal: string; awal: PoinForm[] };

const STATUS = ["Selesai", "Belum selesai", "Diskusi lanjut"] as const;
const TINDAK = [["Forum besar", "Forum besar bersama orang tua"], ["Mustin bulan depan", "Mustin bulan depan"]] as const;
const area = "min-h-20 w-full rounded-2xl border-[1.5px] border-garis bg-white px-4 py-3 text-base outline-none focus-visible:border-hijau";

export default function FormMustin({ mustinId, tanggalAwal, awal }: Props) {
  const [hasil, aksi, proses] = useActionState<HasilMustin, FormData>(simpanMustin, undefined);
  const [poin, setPoin] = useState<PoinForm[]>(awal.length ? awal : [{ kunci: "baru-0", pokok: "", penyelesaian: "", status: "Belum selesai", tindak: "" }]);
  const [tanggal, setTanggal] = useState(tanggalAwal);

  const ubah = (kunci: string, bagian: Partial<PoinForm>) => setPoin((d) => d.map((p) => (p.kunci === kunci ? { ...p, ...bagian } : p)));
  const tambah = () => setPoin((d) => [...d, { kunci: `baru-${Date.now()}`, pokok: "", penyelesaian: "", status: "Belum selesai", tindak: "" }]);
  const hapus = (kunci: string) => setPoin((d) => d.filter((p) => p.kunci !== kunci));

  return (
    <form action={aksi} className="flex flex-col gap-4">
      {mustinId && <input type="hidden" name="mustin_id" value={mustinId} />}
      <input type="hidden" name="tanggal" value={tanggal} />
      <input type="hidden" name="data" value={JSON.stringify(poin.map((p) => ({ id: p.id, dariId: p.dariId, pokok: p.pokok, penyelesaian: p.penyelesaian, status: p.status, tindak: p.tindak })))} />

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Tanggal musyawarah
        <input type="date" required value={tanggal} onChange={(e) => setTanggal(e.target.value)} className={`${inputKelas} sm:w-60`} />
      </label>

      {poin.map((p, i) => (
        <section key={p.kunci} className={`flex flex-col gap-3 rounded-2xl p-4 ${p.terbawa ? "bg-kuning-muda" : "bg-krem"}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold">{p.terbawa ? "Dari Mustin sebelumnya" : `Permasalahan ${i + 1}`}</h2>
            {!p.terbawa && poin.length > 1 && <button type="button" onClick={() => hapus(p.kunci)} className="min-h-11 rounded-xl px-3 text-sm font-extrabold text-red-800">Hapus poin</button>}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-bold">Pokok masalah (pembahasan)<textarea value={p.pokok} onChange={(e) => ubah(p.kunci, { pokok: e.target.value })} className={area} /></label>
          <label className="flex flex-col gap-1.5 text-sm font-bold">Penyelesaian masalah (keputusan)<textarea value={p.penyelesaian} onChange={(e) => ubah(p.kunci, { penyelesaian: e.target.value })} className={area} /></label>
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1 text-sm font-bold">Status</legend>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-white p-1">
              {STATUS.map((s) => (
                <button key={s} type="button" aria-pressed={p.status === s} onClick={() => ubah(p.kunci, { status: s, tindak: s === "Selesai" ? "" : p.tindak })}
                  className={`min-h-11 rounded-lg text-xs font-extrabold sm:text-sm ${p.status === s ? "bg-hijau text-white" : "text-hijau-tua"}`}>{s}</button>
              ))}
            </div>
          </fieldset>
          {p.status !== "Selesai" && (
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1 text-sm font-bold">Tindak lanjut</legend>
              <div className="flex flex-wrap gap-2">
                {TINDAK.map(([nilai, label]) => (
                  <button key={nilai} type="button" aria-pressed={p.tindak === nilai} onClick={() => ubah(p.kunci, { tindak: nilai })}
                    className={`min-h-11 rounded-xl px-4 text-sm font-extrabold ${p.tindak === nilai ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}>{label}</button>
                ))}
              </div>
            </fieldset>
          )}
        </section>
      ))}

      <button type="button" onClick={tambah} className="h-12 rounded-2xl border-[1.5px] border-hijau bg-white text-sm font-extrabold text-hijau-tua">+ Tambah permasalahan</button>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Menyimpan..." : "Simpan Mustin"}</button>
    </form>
  );
}
