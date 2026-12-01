"use client";

import { useState } from "react";

type Props = {
  aksi: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  peringatan: string;
};

// Hapus permanen dengan dua langkah supaya tidak terklik tanpa sengaja.
export default function TombolHapus({ aksi, id, label, peringatan }: Props) {
  const [tanya, setTanya] = useState(false);

  if (!tanya) {
    return (
      <button
        type="button"
        onClick={() => setTanya(true)}
        className="inline-flex h-11 items-center justify-center rounded-xl border-[1.5px] border-red-800 bg-white px-4 text-sm font-extrabold text-red-800"
      >
        {label}
      </button>
    );
  }
  return (
    <form action={aksi} className="flex flex-col gap-3 rounded-2xl bg-red-50 p-4" role="alertdialog" aria-label="Konfirmasi hapus">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm font-bold text-red-900">{peringatan}</p>
      <div className="flex gap-2">
        <button type="submit" className="inline-flex h-11 items-center rounded-xl bg-red-800 px-4 text-sm font-extrabold text-white">
          Ya, hapus permanen
        </button>
        <button type="button" onClick={() => setTanya(false)} className="inline-flex h-11 items-center rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua">
          Batal
        </button>
      </div>
    </form>
  );
}
