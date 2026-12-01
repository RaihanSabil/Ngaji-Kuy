import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import FormRutin from "./FormRutin";

export default async function BuatRutin() {
  await wajibLogin();
  const db = buatClientAdmin();
  const { data } = await db.from("kelompok").select("id, nama").order("id");
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/pengurus/jadwal" className="text-sm font-bold text-hijau-tua">← Jadwal sesi</Link>
      <h1 className="text-3xl font-extrabold">Buat jadwal rutin</h1>
      <div className={kartuKelas}><FormRutin kelompok={(data ?? []) as { id: number; nama: string }[]} /></div>
    </div>
  );
}
