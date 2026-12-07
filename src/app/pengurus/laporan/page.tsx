import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { inputKelas } from "@/components/gaya";
import { ambilLaporanBulanan } from "@/lib/laporan";
import { sekarangWIB } from "@/lib/sesi";
import LaporanInteraktif from "./LaporanInteraktif";

export default async function LaporanBulanan({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const lap = await ambilLaporanBulanan(bulan);
  const tombol = "inline-flex h-11 items-center rounded-full px-5 text-sm font-extrabold";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Laporan</h1>
          <p className="text-sm capitalize text-redup">{lap.namaBulan}</p>
        </div>
        <form className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-bold">
            Bulan
            <input type="month" name="bulan" defaultValue={bulan} className={`${inputKelas} w-48`} />
          </label>
          <button type="submit" className="h-12 rounded-full bg-hijau-muda px-6 text-sm font-extrabold text-hijau-tua">
            Buka
          </button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/presentasi?bulan=${bulan}`} className={`${tombol} bg-hijau text-white`}>
          Mode presentasi
        </Link>
        <a
          href={`/pengurus/laporan/excel?bulan=${bulan}`}
          className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}
        >
          Ekspor Excel
        </a>
        <Link
          href={`/cetak/laporan?bulan=${bulan}`}
          className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}
        >
          Cetak atau simpan PDF
        </Link>
        <Link
          href={`/pengurus/laporan/tahunan?tahun=${bulan.slice(0, 4)}`}
          className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}
        >
          Laporan tahunan
        </Link>
      </div>

      <LaporanInteraktif lap={lap} />
    </div>
  );
}