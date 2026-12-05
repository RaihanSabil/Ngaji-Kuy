"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { kirimAbsen, type HasilAbsen } from "./absen-actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Peserta = { id: string; nama: string; kategori: string };
const STATUS = ["Hadir", "Izin", "Sakit"] as const;

export default function FormAbsen({ sesiId, peserta }: { sesiId: string; peserta: Peserta[] }) {
  const [hasil, aksi, proses] = useActionState<HasilAbsen, FormData>(kirimAbsen, undefined);
  const [cari, setCari] = useState("");
  const [terbuka, setTerbuka] = useState(false);
  const [dipilih, setDipilih] = useState<Peserta | null>(null);
  const [status, setStatus] = useState<(typeof STATUS)[number]>("Hadir");
  const [selesai, setSelesai] = useState(false);
  const [peringatan, setPeringatan] = useState(false);
  const tombolOk = useRef<HTMLButtonElement>(null);

  const daftar = useMemo(() => {
    const k = cari.trim().toLowerCase();
    return peserta.filter((p) => p.nama.toLowerCase().includes(k)).slice(0, 8);
  }, [peserta, cari]);

  useEffect(() => {
    if (hasil?.sukses) setSelesai(true);
    if (hasil?.sudahAbsen) setPeringatan(true);
  }, [hasil]);
  useEffect(() => {
    if (peringatan) tombolOk.current?.focus();
  }, [peringatan]);

  const ulangi = () => {
    setSelesai(false);
    setDipilih(null);
    setCari("");
    setStatus("Hadir");
  };

  if (selesai) {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-3xl bg-white p-6 text-center">
        <p className="text-2xl font-extrabold text-hijau-tua">Absensi tercatat</p>
        <p className="text-redup">Terima kasih, {hasil?.nama}.</p>
        <button type="button" onClick={ulangi} className="mx-auto inline-flex h-11 items-center rounded-full border-[1.5px] border-garis bg-white px-5 text-sm font-extrabold text-hijau-tua">Absen untuk nama lain</button>
      </div>
    );
  }

  return (
    <>
      <form action={aksi} className="flex flex-col gap-4 rounded-3xl bg-white p-5">
        <input type="hidden" name="sesi_id" value={sesiId} />
        <input type="hidden" name="peserta_id" value={dipilih?.id ?? ""} />
        <input type="hidden" name="status" value={status} />

        <div className="relative flex flex-col gap-1.5">
          <label htmlFor="cari-nama" className="text-sm font-extrabold">Nama peserta</label>
          <input
            id="cari-nama"
            role="combobox"
            aria-expanded={terbuka}
            aria-controls="daftar-nama"
            autoComplete="off"
            value={dipilih ? dipilih.nama : cari}
            onChange={(e) => { setDipilih(null); setCari(e.target.value); setTerbuka(true); }}
            onFocus={() => setTerbuka(true)}
            placeholder="Cari dan pilih namamu"
            className={inputKelas}
          />
          {terbuka && !dipilih && (
            <ul id="daftar-nama" role="listbox" className="kaca-blur absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-white/80 bg-white p-1.5 shadow-xl">
              {daftar.length === 0 && <li className="px-3 py-3 text-sm text-redup">Nama tidak ditemukan. Hubungi pengurus.</li>}
              {daftar.map((p) => (
                <li key={p.id} role="option" aria-selected="false">
                  <button type="button" onClick={() => { setDipilih(p); setTerbuka(false); }} className="flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-left text-sm font-bold hover:bg-hijau-muda">
                    <span>{p.nama}</span><span className="text-xs text-redup">{p.kategori}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-extrabold">Kategori</span>
          <div className="flex min-h-12 items-center justify-between rounded-2xl bg-hijau-tua/[.07] px-4 text-base">
            <span className="font-extrabold">{dipilih?.kategori ?? "-"}</span>
            <span className="text-xs text-redup">Terisi otomatis</span>
          </div>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-extrabold">Keterangan</legend>
          <div className="flex gap-1 rounded-full bg-hijau-tua/[.08] p-1 shadow-inner" role="radiogroup">
            {STATUS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={status === s}
                onClick={() => setStatus(s)}
                className={`flex h-12 flex-1 items-center justify-center rounded-full text-base font-extrabold transition-colors duration-300 ${status === s ? "bg-hijau text-white" : "text-hijau-tua"}`}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>

        {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
        <button type="submit" disabled={proses || !dipilih} className={tombolUtama}>{proses ? "Mengirim..." : "Kirim absensi"}</button>
      </form>

      {peringatan && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-hijau-tua/40 p-5 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-label="Sudah absen">
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-white p-6 text-center">
            <p className="text-xl font-extrabold">Anda sudah absen pengajian</p>
            <p className="text-redup">Absensi {hasil?.nama} sudah tercatat. Tidak perlu absen lagi.</p>
            <button ref={tombolOk} type="button" onClick={() => { setPeringatan(false); ulangi(); }} className={tombolUtama}>Mengerti</button>
          </div>
        </div>
      )}
    </>
  );
}
