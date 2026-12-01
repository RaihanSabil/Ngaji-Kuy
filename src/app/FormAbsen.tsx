"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { kirimAbsen, type HasilAbsen } from "./absen-actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

type Peserta = { id: string; nama: string; kategori: string };

export default function FormAbsen({ sesiId, peserta }: { sesiId: string; peserta: Peserta[] }) {
  const [hasil, aksi, proses] = useActionState<HasilAbsen, FormData>(kirimAbsen, undefined);
  const [cari, setCari] = useState("");
  const [terbuka, setTerbuka] = useState(false);
  const [dipilih, setDipilih] = useState<Peserta | null>(null);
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
  };

  if (selesai) {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-3xl bg-white p-6 text-center shadow-sm">
        <p className="text-2xl font-extrabold text-hijau-tua">Absensi tercatat</p>
        <p className="text-redup">Terima kasih, {hasil?.nama}.</p>
        <button type="button" onClick={ulangi} className="mx-auto inline-flex h-11 items-center rounded-xl border-[1.5px] border-garis px-5 text-sm font-extrabold text-hijau-tua">Absen untuk nama lain</button>
      </div>
    );
  }

  return (
    <>
      <form action={aksi} className="flex flex-col gap-4 rounded-3xl bg-white p-5 shadow-sm">
        <input type="hidden" name="sesi_id" value={sesiId} />
        <input type="hidden" name="peserta_id" value={dipilih?.id ?? ""} />

        <div className="relative flex flex-col gap-1.5">
          <label htmlFor="cari-nama" className="text-sm font-bold">Nama peserta</label>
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
            <ul id="daftar-nama" role="listbox" className="absolute left-0 right-0 top-full z-10 mt-1 max-h-64 overflow-y-auto rounded-2xl border border-garis bg-white p-1 shadow-lg">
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
          <span className="text-sm font-bold">Kategori</span>
          <div className="flex min-h-12 items-center justify-between rounded-2xl bg-hijau-muda px-4 text-base">
            <span className="font-extrabold">{dipilih?.kategori ?? "-"}</span>
            <span className="text-xs text-redup">Terisi otomatis</span>
          </div>
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-bold">Keterangan</legend>
          <div className="grid grid-cols-3 gap-2">
            {["Hadir", "Izin", "Sakit"].map((s, i) => (
              <label key={s} className="has-[:checked]:bg-hijau has-[:checked]:text-white flex h-12 cursor-pointer items-center justify-center rounded-2xl bg-hijau-muda text-base font-extrabold text-hijau-tua">
                <input type="radio" name="status" value={s} defaultChecked={i === 0} className="sr-only" />
                {s}
              </label>
            ))}
          </div>
        </fieldset>

        {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
        <button type="submit" disabled={proses || !dipilih} className={tombolUtama}>{proses ? "Mengirim..." : "Kirim absensi"}</button>
      </form>

      {peringatan && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-5" role="alertdialog" aria-modal="true" aria-label="Sudah absen">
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
