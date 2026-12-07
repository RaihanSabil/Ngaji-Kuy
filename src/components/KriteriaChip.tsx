import type { Kriteria } from "@/lib/laporan";
import { WARNA_KRITERIA } from "@/lib/warna";

// Warna kriteria berbeda dari warna kehadiran (Hadir, Izin, Sakit, Alfa) agar tidak tertukar.
export default function KriteriaChip({ nilai, kelas = "" }: { nilai: Kriteria; kelas?: string }) {
  const warna = WARNA_KRITERIA[nilai];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-extrabold ${kelas}`} style={{ backgroundColor: `${warna}1F`, color: warna, boxShadow: `inset 0 0 0 1.5px ${warna}55` }}>
      <span className="inline-block size-2 rounded-full" style={{ backgroundColor: warna }} />
      {nilai}
    </span>
  );
}
