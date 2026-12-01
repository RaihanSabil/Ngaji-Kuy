import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import TabMateri from "@/components/TabMateri";
import { pilihKelompok } from "@/lib/materi-server";
import FormTarget from "./FormTarget";

type Param = Promise<{ kelompok?: string; periode?: string }>;
type Baris = { periode: string; jenis: string; isi_target: string };

export default async function TargetMateri({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const p = await searchParams;
  const { daftar, dipilih } = await pilihKelompok(p.kelompok);
  const db = buatClientAdmin();
  const { data } = await db
    .from("target_materi")
    .select("periode, jenis, isi_target")
    .eq("kelompok_id", dipilih.id)
    .order("diubah_pada", { ascending: false });
  const semua = (data ?? []) as Baris[];
  const periodeList = [...new Set(semua.map((b) => b.periode))];
  const periode = p.periode ?? periodeList[0] ?? "";
  const isi = (jenis: string) => semua.find((b) => b.periode === periode && b.jenis === jenis)?.isi_target ?? "";

  return (
    <div className="flex flex-col gap-4">
      <TabMateri aktif="target" daftar={daftar} dipilih={dipilih} />
      {periodeList.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih periode">
          {periodeList.map((per) => (
            <Link key={per} href={`/pengurus/materi/target?kelompok=${dipilih.nama}&periode=${encodeURIComponent(per)}`} className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${per === periode ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}>{per}</Link>
          ))}
          <Link href={`/pengurus/materi/target?kelompok=${dipilih.nama}&periode=`} className="inline-flex min-h-11 items-center rounded-xl border-[1.5px] border-dashed border-hijau px-4 text-sm font-extrabold text-hijau-tua">+ Periode baru</Link>
        </div>
      )}
      <div className={`${kartuKelas} max-w-2xl`}>
        <FormTarget key={`${dipilih.id}-${periode}`} kelompokId={dipilih.id} kelompokNama={dipilih.nama} periode={periode} quran={isi("Quran")} hadist={isi("Hadist")} />
      </div>
    </div>
  );
}
