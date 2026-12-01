"use client";

import { useActionState, useMemo, useState } from "react";
import { buatJadwalRutin, type HasilJadwal } from "../actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default function FormRutin({ kelompok }: { kelompok: { id: number; nama: string }[] }) {
  const [hasil, aksi, proses] = useActionState<HasilJadwal, FormData>(buatJadwalRutin, undefined);
  const [hari, setHari] = useState("");
  const [mulai, setMulai] = useState("");
  const [sampai, setSampai] = useState("");

  const jumlah = useMemo(() => {
    if (hari === "" || !mulai || !sampai || sampai < mulai) return 0;
    let n = 0;
    const akhir = new Date(`${sampai}T00:00:00Z`).getTime();
    for (let t = new Date(`${mulai}T00:00:00Z`).getTime(); t <= akhir; t += 86400000) {
      if (new Date(t).getUTCDay() === Number(hari)) n++;
    }
    return n;
  }, [hari, mulai, sampai]);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Kelompok</legend>
        <div className="flex flex-wrap gap-3">
          {kelompok.map((k) => (
            <label key={k.id} className="flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-bold">
              <input type="radio" name="kelompok_id" value={k.id} required className="size-5 accent-hijau" />
              {k.nama}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Hari pengajian
        <select name="hari" required value={hari} onChange={(e) => setHari(e.target.value)} className={inputKelas}>
          <option value="">Pilih hari</option>
          {HARI.map((h, i) => <option key={h} value={i}>{h}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">Jam buka<input name="jam_buka" type="time" required defaultValue="20:00" className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Jam tutup<input name="jam_tutup" type="time" required defaultValue="21:30" className={inputKelas} /></label>
      </div>
      <p className="text-sm text-redup">Absensi tetap bisa sampai 24.00 (dispensasi), lalu ditutup otomatis.</p>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">Mulai tanggal<input name="mulai" type="date" required value={mulai} onChange={(e) => setMulai(e.target.value)} className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Sampai tanggal<input name="sampai" type="date" required value={sampai} onChange={(e) => setSampai(e.target.value)} className={inputKelas} /></label>
      </div>
      <p className="rounded-xl bg-hijau-muda px-3 py-2 text-sm"><b>{jumlah} sesi</b> akan dibuat. Tanggal yang sudah punya sesi dilewati.</p>
      {hasil?.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">{hasil.dibuat} sesi dibuat{hasil.dilewati ? `, ${hasil.dilewati} dilewati` : ""}.</p>}
      <button type="submit" disabled={proses} className={tombolUtama}>{proses ? "Membuat..." : "Buat jadwal"}</button>
    </form>
  );
}
