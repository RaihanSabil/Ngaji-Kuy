import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { inputKelas, kartuKelas } from "@/components/gaya";
import { Donat, Legenda, TumpukMenegak, type Irisan } from "@/components/Grafik";
import { ambilLaporanTahunan } from "@/lib/laporan";
import { sekarangWIB } from "@/lib/sesi";
import { URUTAN_HADIR, WARNA_HADIR } from "@/lib/warna";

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
          <button type="submit" className="h-12 rounded-full bg-hijau-muda px-6 text-sm font-extrabold text-hijau-tua">Buka</button>
        </form>
      </div>

      {lap.kelompok.map((k) => {
        const lalu = lap.lalu[k.kelompok];
        const selisih = lalu ? k.persen - lalu.persen : null;
        const kom: Irisan[] = URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n], warna: WARNA_HADIR[n] }));
        const nilaiLalu = lalu ? ({ Hadir: lalu.H, Izin: lalu.I, Sakit: lalu.S, Alfa: lalu.A } as const) : null;
        return (
          <section key={k.kelompok} className="flex flex-col gap-3">
            <h2 className="text-2xl font-extrabold">{k.kelompok}</h2>
            <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
              {kom.map((d) => (
                <div key={d.label} className="rounded-3xl p-4 text-center" style={{ backgroundColor: `${d.warna}1F`, boxShadow: `inset 0 0 0 1.5px ${d.warna}66` }}>
                  <p className="text-3xl font-extrabold tabular-nums" style={{ color: d.warna }}>{d.nilai}</p>
                  <p className="text-sm font-bold">{d.label}</p>
                  <p className="text-xs text-redup">{nilaiLalu ? `${tahun - 1}: ${nilaiLalu[d.label as keyof typeof nilaiLalu]}` : `${tahun - 1}: tidak ada data`}</p>
                </div>
              ))}
              <div className="col-span-2 rounded-3xl bg-hijau p-4 text-center text-white md:col-span-1"><p className="text-3xl font-extrabold">{k.persen}%</p><p className="text-sm font-bold">Hadir</p><p className="text-xs opacity-90">{lalu ? `${tahun - 1}: ${lalu.persen}%` : `${tahun - 1}: tidak ada data`}</p></div>
            </div>
            {selisih !== null && <p className="rounded-2xl bg-hijau-muda px-4 py-2 text-sm font-bold text-hijau-tua">{selisih === 0 ? "Persentase hadir sama seperti tahun lalu." : `Persentase hadir ${selisih > 0 ? "naik" : "turun"} ${Math.abs(selisih)} poin dibanding tahun lalu.`}</p>}

            <div className="grid gap-3 lg:grid-cols-[1fr_2fr]">
              <div className={`${kartuKelas} flex flex-col items-center gap-3`}>
                <p className="self-start text-sm font-extrabold">Komposisi setahun</p>
                <div className="w-36"><Donat data={kom} ukuran={150} judul={`Komposisi kehadiran ${k.kelompok} ${tahun}`} tengah={`${k.persen}%`} subTengah="hadir" /></div>
                <Legenda data={kom} kelas="text-sm" />
              </div>
              <div className={`${kartuKelas} flex flex-col gap-3`}>
                <p className="text-sm font-extrabold">Kehadiran tiap bulan</p>
                <TumpukMenegak mode="persen" kolom={k.bulan.map((b, i) => ({ label: BULAN[i], atas: b.total ? `${b.persen}` : "", segmen: URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: b.H, Izin: b.I, Sakit: b.S, Alfa: b.A } as const)[n], warna: WARNA_HADIR[n] })) }))} />
                <Legenda data={kom.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-xs" />
              </div>
            </div>

            <details className={kartuKelas}>
              <summary className="min-h-11 cursor-pointer text-sm font-extrabold leading-[2.75rem]">Persentase hadir setahun per peserta ({k.peserta.length})</summary>
              <ul className="mt-2 grid gap-1 md:grid-cols-2">
                {k.peserta.map((s) => <li key={s.nama} className="flex justify-between rounded-xl bg-krem px-3 py-1.5 text-sm"><span className="font-bold">{s.nama}</span><span className="tabular-nums">{s.H}/{s.sesi} · {s.persen}%</span></li>)}
              </ul>
            </details>
          </section>
        );
      })}
    </div>
  );
}
