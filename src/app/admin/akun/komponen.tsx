"use client";

import { useActionState, useState } from "react";
import { aturUlangSandi, buatAkun, ubahAkun, type HasilAkun } from "./actions";
import { inputKelas, tombolSekunder, tombolUtama } from "@/components/gaya";

function KotakSandiSementara({
  sandi,
  keterangan,
}: {
  sandi: string;
  keterangan: React.ReactNode;
}) {
  const [tersalin, setTersalin] = useState(false);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(sandi);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      // Abaikan jika browser membatasi clipboard
    }
  };

  return (
    <div className="rounded-2xl bg-hijau-muda p-4 text-sm text-teks">
      <div>{keterangan}</div>
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/80 px-3 py-2">
        <code className="select-all font-mono text-base font-extrabold tracking-wide text-hijau-tua">
          {sandi}
        </code>
        <button
          type="button"
          onClick={salin}
          className="shrink-0 rounded-lg bg-hijau px-3 py-1.5 text-xs font-extrabold text-white transition hover:opacity-90"
        >
          {tersalin ? "Tersalin ✓" : "Salin"}
        </button>
      </div>
      <p className="mt-2 text-xs text-redup">
        Pengguna wajib menggantinya saat login berikutnya (langsung buat sandi baru tanpa input ulang sandi sementara).
      </p>
    </div>
  );
}

export function FormAkunBaru() {
  const [hasil, aksi, proses] = useActionState<HasilAkun, FormData>(buatAkun, undefined);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama lengkap
        <input name="nama_lengkap" required className={inputKelas} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama pengguna
        <input name="nama_pengguna" required autoCapitalize="none" className={inputKelas} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Role</legend>
        <div className="flex gap-4">
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <input type="radio" name="peran" value="Pengurus" defaultChecked className="size-5 accent-hijau" />
            Pengurus
          </label>
          <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
            <input type="radio" name="peran" value="Admin" className="size-5 accent-hijau" />
            Admin
          </label>
        </div>
      </fieldset>
      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
          {hasil.error}
        </p>
      )}
      {hasil?.sukses && hasil.sandi && (
        <KotakSandiSementara
          sandi={hasil.sandi}
          keterangan={
            <p>
              Akun <b>{hasil.namaPengguna}</b> berhasil dibuat. Kata sandi sementara (hanya tampil sekali, catat sekarang):
            </p>
          }
        />
      )}
      <button type="submit" disabled={proses} className={tombolUtama}>
        {proses ? "Membuat..." : "Buat akun"}
      </button>
    </form>
  );
}

export function TombolAturUlang({ id }: { id: string }) {
  const [hasil, aksi, proses] = useActionState<HasilAkun, FormData>(aturUlangSandi, undefined);

  return (
    <form action={aksi} className="flex flex-col items-end gap-2">
      <input type="hidden" name="id" value={id} />
      <button type="submit" disabled={proses} className={tombolSekunder}>
        {proses ? "Mengatur..." : "Atur ulang sandi"}
      </button>
      {hasil?.error && <p className="text-xs font-bold text-red-800">{hasil.error}</p>}
      {hasil?.sukses && hasil.sandi && (
        <div className="w-full max-w-xs text-left">
          <KotakSandiSementara
            sandi={hasil.sandi}
            keterangan={<p className="font-bold">Kata sandi sementara baru berhasil dibuat:</p>}
          />
        </div>
      )}
    </form>
  );
}

export function FormUbahAkun({
  id,
  namaLengkap,
  namaPengguna,
  peran,
}: {
  id: string;
  namaLengkap: string;
  namaPengguna: string;
  peran: string;
}) {
  const [hasil, aksi, proses] = useActionState<HasilAkun, FormData>(ubahAkun, undefined);

  return (
    <form action={aksi} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama lengkap
        <input name="nama_lengkap" required defaultValue={namaLengkap} className={inputKelas} />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nama pengguna
        <input name="nama_pengguna" required autoCapitalize="none" defaultValue={namaPengguna} className={inputKelas} />
      </label>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-bold">Role</legend>
        <div className="flex gap-4">
          {["Pengurus", "Admin"].map((r) => (
            <label key={r} className="flex min-h-11 items-center gap-2 text-sm font-bold">
              <input type="radio" name="peran" value={r} defaultChecked={peran === r} className="size-5 accent-hijau" />
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      {hasil?.error && (
        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-800">
          {hasil.error}
        </p>
      )}
      {hasil?.sukses && (
        <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">
          Perubahan tersimpan.
        </p>
      )}
      <button type="submit" disabled={proses} className={tombolUtama}>
        {proses ? "Menyimpan..." : "Simpan perubahan"}
      </button>
    </form>
  );
}