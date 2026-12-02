import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { inputKelas, kartuKelas } from "@/components/gaya";
import { ambilLaporanTahunan } from "@/lib/laporan";
import { sekarangWIB } from "@/lib/sesi";

const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export default async function LaporanTahunan({ searchParams }: { searchParams: Promise<{ tahun?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const tahun = /^\d{4}$/.test(p.tahun ?? "") ? Number(p.tahun) : Number(sekarangWIB().tanggal.slice(0, 4));
  const lap = await ambilLaporanTahunan(tahun);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/pengurus/laporan" className="text-sm font-bold text-hijau-tua">← Laporan bulanan</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl font-extrabold">Laporan tahunan {tahun}</h1><p className="text-sm text-redup">Tahun kalender, dibandingkan dengan {tahun - 1}</p></div>
        <form className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-bold">Tahun<input type="number" name="tahun" defaultValue={tahun} min={2020} max={2100} className={`${inputKelas} w-32`} /></label>
          <button type="submit" className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Buka</button>
        </form>
      </div>

      {lap.kelompok.map((k) => {
        const lalu = lap.lalu[k.kelompok];
        const selisih = lalu ? k.persen - lalu.persen : null;
        return (
          <section key={k.kelompok} className="flex flex-col gap-3">
            <h2 className="text-2xl font-extrabold">{k.kelompok}</h2>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
              {[["Hadir", k.H, lalu?.H], ["Izin", k.I, lalu?.I], ["Sakit", k.S, lalu?.S], ["Alfa", k.A, lalu?.A], ["% hadir", `${k.persen}%`, lalu ? `${lalu.persen}%` : undefined]].map(([l, v, lv]) => (
                <div key={String(l)} className={`${kartuKelas} !p-4 text-center`}><p className="text-3xl font-extrabold text-hijau-tua">{v}</p><p className="text-sm text-redup">{l}</p><p className="text-xs text-redup">{lalu ? `${tahun - 1}: ${lv}` : `${tahun - 1}: tidak ada data`}</p></div>
              ))}
            </div>
            {selisih !== null && <p className="rounded-2xl bg-hijau-muda px-4 py-2 text-sm font-bold text-hijau-tua">{selisih === 0 ? "Persentase hadir sama seperti tahun lalu." : `Persentase hadir ${selisih > 0 ? "naik" : "turun"} ${Math.abs(selisih)} poin dibanding tahun lalu.`}</p>}
            <div className={kartuKelas}>
              <p className="mb-2 text-sm font-extrabold">Tren persentase hadir per bulan</p>
              <div className="grid grid-cols-12 items-end gap-1" style={{ height: "9rem" }}>
                {k.bulan.map((b, i) => (
                  <div key={i} className="flex h-full flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-bold text-redup">{b.total ? `${b.persen}` : ""}</span>
                    <span className="w-full rounded-t-md bg-hijau" style={{ height: `${b.persen}%`, minHeight: b.total ? "2px" : 0 }} />
                    <span className="text-[10px] text-redup">{BULAN[i]}</span>
                  </div>
                ))}
              </div>
            </div>
            <details className={kartuKelas}>
              <summary className="min-h-11 cursor-pointer text-sm font-extrabold leading-[2.75rem]">Persentase hadir setahun per peserta ({k.peserta.length})</summary>
              <ul className="mt-2 grid gap-1 md:grid-cols-2">
                {k.peserta.map((s) => <li key={s.nama} className="flex justify-between rounded-xl bg-krem px-3 py-1.5 text-sm"><span className="font-bold">{s.nama}</span><span>{s.H}/{s.sesi} · {s.persen}%</span></li>)}
              </ul>
            </details>
          </section>
        );
      })}
    </div>
  );
}
