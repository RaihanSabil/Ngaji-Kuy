"use client";

import { useActionState, useState } from "react";
import { gantiSandi, type HasilForm } from "./actions";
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

function InputSandi({
  nama,
  label,
  nilai,
  onUbah,
  placeholder,
}: {
  nama: string;
  label: string;
  nilai: string;
  onUbah: (v: string) => void;
  placeholder?: string;
}) {
  const [lihat, setLihat] = useState(false);

  return (
    <label className="flex flex-col gap-1.5 text-sm font-bold">
      {label}
      <div className="relative">
        <input
          name={nama}
          type={lihat ? "text" : "password"}
          value={nilai}
          onChange={(e) => onUbah(e.target.value)}
          placeholder={placeholder}
          required
          autoComplete="new-password"
          className={`${inputKelas} pr-12`}
        />
        <button
          type="button"
          onClick={() => setLihat((v) => !v)}
          aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          className="absolute inset-y-0 right-1.5 my-auto flex size-9 items-center justify-center rounded-xl text-redup transition hover:bg-hijau-muda/60 hover:text-hijau-tua"
        >
          <IkonMata terbuka={lihat} />
        </button>
      </div>
    </label>
  );
}

export default function FormGantiSandi() {
  const [hasil, aksi, proses] = useActionState<HasilForm, FormData>(gantiSandi, undefined);
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");

  const aturan = [
    { label: "Minimal 8 karakter", terpenuhi: sandiBaru.length >= 8 },
    { label: "Mengandung huruf (A–Z / a–z)", terpenuhi: /[a-zA-Z]/.test(sandiBaru) },
    { label: "Mengandung angka (0–9)", terpenuhi: /\d/.test(sandiBaru) },
    { label: "Konfirmasi kata sandi cocok", terpenuhi: sandiBaru.length > 0 && sandiBaru === konfirmasi },
  ];

  const semuaValid = aturan.every((a) => a.terpenuhi);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <InputSandi
        nama="sandi_baru"
        label="Kata sandi baru"
        nilai={sandiBaru}
        onUbah={setSandiBaru}
        placeholder="Masukkan kata sandi baru"
      />

      <InputSandi
        nama="sandi_ulangi"
        label="Konfirmasi kata sandi baru"
        nilai={konfirmasi}
        onUbah={setKonfirmasi}
        placeholder="Ulangi kata sandi baru"
      />

      <div className="rounded-2xl bg-krem/80 p-3.5 text-xs">
        <p className="mb-2 font-extrabold text-teks">Syarat kata sandi:</p>
        <ul className="flex flex-col gap-1.5">
          {aturan.map((item) => (
            <li
              key={item.label}
              className={`flex items-center gap-2 font-semibold transition-colors ${
                item.terpenuhi ? "text-hijau-tua" : "text-redup"
              }`}
            >
              <span
                className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  item.terpenuhi ? "bg-hijau text-white" : "bg-garis/60 text-redup"
                }`}
              >
                {item.terpenuhi ? "✓" : "•"}
              </span>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
          {hasil.error}
        </p>
      )}

      <button type="submit" disabled={proses || !semuaValid} className={tombolUtama}>
        {proses ? "Menyimpan..." : "Simpan kata sandi baru"}
      </button>
    </form>
  );
}