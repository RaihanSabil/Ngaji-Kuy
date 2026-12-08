"use client";

import { useActionState, useState } from "react";
import { masuk, type HasilForm } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

function IkonMata({ terbuka }: { terbuka: boolean }) {
  if (terbuka) {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 3l18 18M10.58 10.58a2 2 0 102.83 2.83" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M9.88 5.09A9.77 9.77 0 0112 5c5 0 9.27 3.11 11 7a11.83 11.83 0 01-4.29 5.06M6.23 6.23A11.73 11.73 0 001 12c1.73 3.89 6 7 11 7 1.61 0 3.14-.33 4.53-.92" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="size-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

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
        <div className="relative">
          <input
            name="kata_sandi"
            type={tampil ? "text" : "password"}
            autoComplete="current-password"
            required
            className={`${inputKelas} pr-12`}
          />
          <button
            type="button"
            onClick={() => setTampil((v) => !v)}
            aria-label={tampil ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute inset-y-0 right-1.5 my-auto flex size-9 items-center justify-center rounded-xl text-redup transition hover:bg-hijau-muda/60 hover:text-hijau-tua"
          >
            <IkonMata terbuka={tampil} />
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