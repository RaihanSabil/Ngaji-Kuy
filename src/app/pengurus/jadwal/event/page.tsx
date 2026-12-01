import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { sekarangWIB } from "@/lib/sesi";
import FormEvent from "./FormEvent";

export default async function BuatEvent() {
  await wajibLogin();
  const db = buatClientAdmin();
  const [{ data: kat }, { data }] = await Promise.all([
    db.from("kategori").select("nama").order("urutan"),
    db.from("peserta").select("id, nama_lengkap, jenis_kelamin, kategori:kategori_id(nama)").is("dihapus_pada", null).eq("status", "aktif").order("nama_lengkap").limit(1000),
  ]);
  const peserta = ((data ?? []) as unknown as { id: string; nama_lengkap: string; jenis_kelamin: string; kategori: { nama: string } | { nama: string }[] | null }[]).map((p) => ({
    id: p.id,
    nama: p.nama_lengkap,
    jk: p.jenis_kelamin,
    kategori: (Array.isArray(p.kategori) ? p.kategori[0]?.nama : p.kategori?.nama) ?? "",
  }));

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/pengurus/jadwal" className="text-sm font-bold text-hijau-tua">← Jadwal sesi</Link>
      <h1 className="text-3xl font-extrabold">Buat event tambahan</h1>
      <div className={kartuKelas}>
        <FormEvent peserta={peserta} kategori={((kat ?? []) as { nama: string }[]).map((k) => k.nama)} hariIni={sekarangWIB().tanggal} />
      </div>
    </div>
  );
}
