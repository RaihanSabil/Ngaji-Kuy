import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { hariIniWIB } from "@/lib/waktu";
import FormPindah from "./FormPindah";

export default async function PindahKategoriHalaman({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await wajibLogin();
  const { id } = await searchParams;
  const db = buatClientAdmin();

  const { data: kat } = await db.from("kategori").select("id, nama").order("urutan");
  const { data } = await db
    .from("peserta")
    .select("id, nama_lengkap, kategori:kategori_id(nama)")
    .is("dihapus_pada", null)
    .eq("status", "aktif")
    .order("nama_lengkap")
    .limit(1000);

  const peserta = ((data ?? []) as unknown as { id: string; nama_lengkap: string; kategori: { nama: string } | { nama: string }[] | null }[]).map((p) => ({
    id: p.id,
    nama: p.nama_lengkap,
    kategori: (Array.isArray(p.kategori) ? p.kategori[0]?.nama : p.kategori?.nama) ?? "",
  }));

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/pengurus/peserta" className="text-sm font-bold text-hijau-tua">← Peserta</Link>
      <h1 className="text-3xl font-extrabold">Pindah kategori</h1>
      <div className={kartuKelas}>
        <FormPindah
          peserta={peserta}
          kategori={(kat ?? []) as { id: number; nama: string }[]}
          terpilihAwal={id ? [id] : []}
          hariIni={hariIniWIB()}
        />
      </div>
    </div>
  );
}
