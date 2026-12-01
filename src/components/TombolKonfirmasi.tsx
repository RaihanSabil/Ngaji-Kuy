"use client";

import { useState } from "react";

type Props = {
  aksi: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  pesan: string;
  tombolYa: string;
  gaya?: "utama" | "bahaya";
};

// Tindakan yang sulit dibatalkan (tutup absensi, batalkan sesi) diminta konfirmasi dulu.
export default function TombolKonfirmasi({ aksi, id, label, pesan, tombolYa, gaya = "utama" }: Props) {
  const [tanya, setTanya] = useState(false);
  const warnaAwal = gaya === "bahaya" ? "border-[1.5px] border-red-800 bg-white text-red-800" : "bg-hijau text-white";
  const warnaYa = gaya === "bahaya" ? "bg-red-800 text-white" : "bg-hijau text-white";

  if (!tanya) {
    return (
      <button type="button" onClick={() => setTanya(true)} className={`inline-flex h-12 items-center justify-center rounded-2xl px-5 text-sm font-extrabold ${warnaAwal}`}>
        {label}
      </button>
    );
  }
  return (
    <form action={aksi} className="flex flex-col gap-3 rounded-2xl bg-kuning-muda p-4" role="alertdialog" aria-label="Konfirmasi">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm font-bold text-kuning-tua">{pesan}</p>
      <div className="flex gap-2">
        <button type="submit" className={`inline-flex h-11 items-center rounded-xl px-4 text-sm font-extrabold ${warnaYa}`}>{tombolYa}</button>
        <button type="button" onClick={() => setTanya(false)} className="inline-flex h-11 items-center rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua">Batal</button>
      </div>
    </form>
  );
}
