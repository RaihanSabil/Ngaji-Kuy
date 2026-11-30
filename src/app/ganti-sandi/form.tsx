"use client";

import { useActionState } from "react";
import { gantiSandi, type HasilForm } from "./actions";
import { inputKelas, tombolUtama } from "@/components/gaya";

function Isian({ nama, label, bantuan }: { nama: string; label: string; bantuan?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-bold">
      {label}
      <input
        name={nama}
        type="password"
        required
        autoComplete={nama === "sandi_sementara" ? "current-password" : "new-password"}
        className={inputKelas}
      />
      {bantuan && <span className="text-xs font-medium text-redup">{bantuan}</span>}
    </label>
  );
}

export default function FormGantiSandi() {
  const [hasil, aksi, proses] = useActionState<HasilForm, FormData>(gantiSandi, undefined);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <Isian nama="sandi_sementara" label="Kata sandi sementara" />
      <Isian nama="sandi_baru" label="Kata sandi baru" bantuan="Minimal 8 karakter." />
      <Isian nama="sandi_ulangi" label="Ulangi kata sandi baru" />
      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
          {hasil.error}
        </p>
      )}
      <button type="submit" disabled={proses} className={tombolUtama}>
        {proses ? "Menyimpan..." : "Simpan dan masuk"}
      </button>
    </form>
  );
}
