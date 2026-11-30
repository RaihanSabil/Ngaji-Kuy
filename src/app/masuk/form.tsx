"use client";

import { useActionState, useState } from "react";
import { masuk, type HasilForm } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

export default function FormMasuk() {
  const [hasil, aksi, proses] = useActionState<HasilForm, FormData>(masuk, undefined);
  const [tampil, setTampil] = useState(false);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama pengguna
        <input
          name="nama_pengguna"
          autoComplete="username"
          autoCapitalize="none"
          required
          className={inputKelas}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Kata sandi
        <div className="flex gap-2">
          <input
            name="kata_sandi"
            type={tampil ? "text" : "password"}
            autoComplete="current-password"
            required
            className={inputKelas}
          />
          <button
            type="button"
            onClick={() => setTampil((v) => !v)}
            className="h-12 shrink-0 rounded-2xl border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua"
          >
            {tampil ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
      </label>
      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
          {hasil.error}
        </p>
      )}
      <button type="submit" disabled={proses} className={tombolUtama}>
        {proses ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
