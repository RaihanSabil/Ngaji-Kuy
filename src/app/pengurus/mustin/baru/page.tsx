import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { kartuKelas } from "@/components/gaya";
import { poinTerbuka } from "@/lib/mustin-server";
import { hariIniWIB } from "@/lib/waktu";
import FormMustin, { type PoinForm } from "../FormMustin";

export default async function MustinBaru() {
  await wajibLogin();
  const terbuka = await poinTerbuka();
  const awal: PoinForm[] = terbuka.map((p) => ({
    kunci: `bawa-${p.id}`, dariId: p.id, pokok: p.pokok_masalah, penyelesaian: p.penyelesaian ?? "",
    status: p.status, tindak: (p.tindak_lanjut as PoinForm["tindak"]) ?? "", terbawa: true,
  }));

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/pengurus/mustin" className="text-sm font-bold text-hijau-tua">← Mustin PH</Link>
      <h1 className="text-3xl font-extrabold">Mustin baru</h1>
      {awal.length > 0 && <p className="rounded-2xl bg-kuning-muda px-4 py-2 text-sm text-kuning-tua">{awal.length} permasalahan dari Mustin sebelumnya terbawa otomatis. Ubah statusnya kalau sudah selesai.</p>}
      <div className={kartuKelas}><FormMustin tanggalAwal={hariIniWIB()} awal={awal} /></div>
    </div>
  );
}
