import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import FormPeserta from "../FormPeserta";

export default async function TambahPeserta() {
  await wajibLogin();
  const db = buatClientAdmin();
  const { data } = await db.from("kategori").select("id, nama").order("urutan");
  const kategori = (data ?? []) as { id: number; nama: string }[];

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/pengurus/peserta" className="text-sm font-bold text-hijau-tua">← Peserta</Link>
      <h1 className="text-3xl font-extrabold">Tambah peserta</h1>
      <div className={kartuKelas}>
        <FormPeserta mode="baru" kategori={kategori} />
      </div>
    </div>
  );
}
