import { wajibLogin } from "@/lib/auth";
import { ambilLaporanBulanan } from "@/lib/laporan";
import { sekarangWIB } from "@/lib/sesi";
import Presentasi from "./Presentasi";

export const dynamic = "force-dynamic";

export default async function HalamanPresentasi({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const laporan = await ambilLaporanBulanan(bulan);
  return <Presentasi laporan={laporan} />;
}
