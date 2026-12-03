import Link from "next/link";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import FormAmbang from "./FormAmbang";

export default async function Pengaturan() {
  await wajibAdmin();
  const db = buatClientAdmin();
  const { data } = await db.from("pengaturan").select("nilai").eq("kunci", "ambang_baik").maybeSingle();
  const ambang = Number((data as { nilai: unknown } | null)?.nilai) || 3;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-extrabold">Pengaturan</h1>
      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Penilaian kehadiran bulanan</h2>
        <FormAmbang nilai={ambang} />
      </div>
      <div className={`${kartuKelas} flex flex-col gap-1`}>
        <h2 className="text-lg font-extrabold">Absensi</h2>
        <p className="text-sm text-redup">Absensi dibuka mulai jam buka sesi dan ditutup otomatis pukul 24.00 (WIB). Jam buka dan jam tutup diatur per sesi di Jadwal sesi.</p>
      </div>
      <div className={`${kartuKelas} flex flex-col gap-1`}>
        <h2 className="text-lg font-extrabold">Dokumentasi</h2>
        <p className="text-sm text-redup">Maksimal 5 foto per kegiatan. Foto dihapus otomatis setelah 3 bulan.</p>
      </div>
      <Link href="/admin/pengaturan/kas" className="flex min-h-14 items-center justify-between rounded-3xl bg-white p-5 text-base font-extrabold shadow-sm">
        Uang kas: rekening, QRIS, nominal<span aria-hidden>›</span>
      </Link>
    </div>
  );
}
