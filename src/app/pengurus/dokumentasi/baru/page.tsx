import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { kartuKelas } from "@/components/gaya";
import FormDokumentasi from "../FormDokumentasi";

export default async function KegiatanBaru() {
  await wajibLogin();
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/pengurus/dokumentasi" className="text-sm font-bold text-hijau-tua">← Dokumentasi</Link>
      <h1 className="text-3xl font-extrabold">Tambah kegiatan</h1>
      <div className={kartuKelas}><FormDokumentasi /></div>
    </div>
  );
}
