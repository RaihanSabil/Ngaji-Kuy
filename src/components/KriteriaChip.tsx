import type { Kriteria } from "@/lib/laporan";

const WARNA: Record<Kriteria, string> = {
  Baik: "bg-hijau-muda text-hijau-tua",
  Cukup: "bg-sky-100 text-sky-900",
  Kurang: "bg-kuning-muda text-kuning-tua",
  "Sangat kurang": "bg-red-100 text-red-800",
  "-": "bg-neutral-200 text-redup",
};

export default function KriteriaChip({ nilai, kelas = "" }: { nilai: Kriteria; kelas?: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-3 py-0.5 text-xs font-extrabold ${WARNA[nilai]} ${kelas}`}>{nilai}</span>;
}
