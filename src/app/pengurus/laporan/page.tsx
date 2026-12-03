import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { inputKelas, kartuKelas } from "@/components/gaya";
import KriteriaChip from "@/components/KriteriaChip";
import { URUTAN_KRITERIA, ambilLaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI } from "@/lib/materi";
import { sekarangWIB } from "@/lib/sesi";
import { formatTanggal } from "@/lib/waktu";

export default async function LaporanBulanan({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const lap = await ambilLaporanBulanan(bulan);
  const tombol = "inline-flex h-11 items-center rounded-xl px-4 text-sm font-extrabold";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Laporan</h1>
          <p className="text-sm capitalize text-redup">{lap.namaBulan}</p>
        </div>
        <form className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-bold">Bulan<input type="month" name="bulan" defaultValue={bulan} className={`${inputKelas} w-48`} /></label>
          <button type="submit" className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Buka</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/presentasi?bulan=${bulan}`} className={`${tombol} bg-hijau text-white`}>Mode presentasi</Link>
        <a href={`/pengurus/laporan/excel?bulan=${bulan}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Ekspor Excel</a>
        <Link href={`/cetak/laporan?bulan=${bulan}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Cetak atau simpan PDF</Link>
        <Link href={`/pengurus/laporan/tahunan?tahun=${bulan.slice(0, 4)}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Laporan tahunan</Link>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Sensus peserta aktif</h2>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {lap.sensus.map((s) => (
            <div key={s.kategori} className={`${kartuKelas} !p-4`}>
              <p className="text-lg font-extrabold">{s.kategori}</p>
              <p className="text-3xl font-extrabold text-hijau-tua">{s.total}</p>
              <p className="text-sm text-redup">L {s.L} · P {s.P}</p>
            </div>
          ))}
        </div>
      </section>

      {lap.kelompok.map((k) => (
        <section key={k.kelompok} className="flex flex-col gap-3">
          <h2 className="text-2xl font-extrabold">{k.kelompok}</h2>
          {k.sesi === 0 ? (
            <div className={kartuKelas}><p className="text-redup">Belum ada sesi rutin yang selesai bulan ini.</p></div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                {[["Hadir", k.H], ["Izin", k.I], ["Sakit", k.S], ["Alfa", k.A], ["% hadir", `${k.persen}%`]].map(([l, v]) => (
                  <div key={String(l)} className={`${kartuKelas} !p-4 text-center`}><p className="text-3xl font-extrabold text-hijau-tua">{v}</p><p className="text-sm text-redup">{l}</p></div>
                ))}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div className={kartuKelas}>
                  <p className="mb-2 text-sm font-extrabold">Sebaran kriteria · {k.sesi} sesi</p>
                  {URUTAN_KRITERIA.map((n) => (
                    <div key={n} className="flex items-center gap-2 py-1 text-sm">
                      <span className="w-28 font-bold">{n}</span>
                      <span className="h-3 flex-1 rounded-full bg-krem"><span className="block h-3 rounded-full bg-hijau" style={{ width: `${k.peserta.length ? (k.sebaran[n] / k.peserta.length) * 100 : 0}%` }} /></span>
                      <span className="w-8 text-right font-extrabold">{k.sebaran[n]}</span>
                    </div>
                  ))}
                </div>
                <div className="rounded-3xl bg-hijau p-5 text-white">
                  <p className="text-xs font-bold uppercase tracking-widest">Ringkasan otomatis</p>
                  <ul className="mt-2 flex flex-col gap-1.5">{lap.ringkasan[k.kelompok].map((t) => <li key={t} className="text-base font-bold">{t}</li>)}</ul>
                </div>
              </div>
              <div className={`${kartuKelas} overflow-x-auto !p-3`}>
                <table className="w-full min-w-[34rem] text-sm">
                  <thead><tr className="text-left text-xs font-extrabold uppercase text-redup"><th className="p-2">No</th><th className="p-2">Nama</th><th className="p-2">L/P</th><th className="p-2">Kategori</th><th className="p-2 text-center">H</th><th className="p-2 text-center">I</th><th className="p-2 text-center">S</th><th className="p-2 text-center">A</th><th className="p-2 text-center">%</th><th className="p-2">Kriteria</th></tr></thead>
                  <tbody>
                    {k.peserta.map((b, i) => (
                      <tr key={b.id} className="border-t border-garis/50">
                        <td className="p-2 text-redup">{i + 1}</td><td className="p-2 font-bold">{b.nama}</td><td className="p-2">{b.jk}</td><td className="p-2">{b.kategori}</td>
                        <td className="p-2 text-center">{b.H}</td><td className="p-2 text-center">{b.I}</td><td className="p-2 text-center">{b.S}</td><td className="p-2 text-center">{b.A}</td>
                        <td className="p-2 text-center">{b.persen}%</td><td className="p-2"><KriteriaChip nilai={b.kriteria} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div className={kartuKelas}>
            <p className="mb-2 text-sm font-extrabold">Materi bulan ini</p>
            {lap.materi[k.kelompok].length === 0 ? <p className="text-sm text-redup">Belum ada materi tercatat.</p> : (
              <ul className="flex flex-col gap-1 text-sm">
                {lap.materi[k.kelompok].map((m, i) => <li key={i}><b>{formatTanggal(m.tanggal)}</b> · {LABEL_MATERI[m.jenis]}: {m.judul}{m.halaman ? ` · Hal. ${m.halaman}` : ""}{m.penunjang ? ` (penunjang: ${m.penunjang})` : ""}</li>)}
              </ul>
            )}
            {lap.target[k.kelompok] && <p className="mt-3 rounded-xl bg-hijau-muda px-3 py-2 text-sm"><b>Target {lap.target[k.kelompok]!.periode}:</b> Qur’an {lap.target[k.kelompok]!.quran || "-"} · Hadist {lap.target[k.kelompok]!.hadist || "-"}</p>}
            {lap.catatan[k.kelompok] && <p className="mt-2 whitespace-pre-line text-sm"><b>Catatan tambahan:</b> {lap.catatan[k.kelompok]}</p>}
          </div>
        </section>
      ))}

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Event bulan ini (dihitung terpisah)</h2>
        {lap.event.length === 0 ? <div className={kartuKelas}><p className="text-sm text-redup">Tidak ada event yang selesai bulan ini.</p></div> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {lap.event.map((e, i) => <li key={i} className={`${kartuKelas} !p-4`}><p className="font-extrabold">{e.judul}</p><p className="text-sm text-redup">{formatTanggal(e.tanggal)} · hadir {e.hadir} dari {e.sasaran} peserta sasaran</p></li>)}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Mustin PH bulan ini</h2>
        {lap.mustin.length === 0 && <div className={kartuKelas}><p className="text-sm text-redup">Tidak ada Mustin bulan ini.</p></div>}
        {lap.mustin.map((m) => (
          <div key={m.tanggal} className={`${kartuKelas} flex flex-col gap-2`}>
            <p className="font-extrabold">{formatTanggal(m.tanggal)}</p>
            {m.poin.map((p, i) => (
              <div key={i} className="rounded-xl bg-krem p-3 text-sm">
                <p className="font-extrabold">{p.pokok}</p>
                <p className="text-redup">Keputusan: {p.penyelesaian || "-"}</p>
                <p className="mt-1 text-xs font-extrabold">{p.status}{p.tindak ? ` · ${p.tindak}` : ""}</p>
              </div>
            ))}
          </div>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Dokumentasi bulan ini</h2>
        {lap.dokumentasi.length === 0 && <div className={kartuKelas}><p className="text-sm text-redup">Tidak ada dokumentasi bulan ini.</p></div>}
        <div className="grid gap-3 md:grid-cols-2">
          {lap.dokumentasi.map((d, i) => (
            <div key={i} className={`${kartuKelas} flex flex-col gap-2`}>
              <p className="font-extrabold">{d.judul}{d.tampilTanggal && d.tanggal ? ` · ${formatTanggal(d.tanggal)}` : ""}</p>
              <div className="grid grid-cols-3 gap-1.5">
                {d.foto.map((u, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={u} alt="" className="aspect-square w-full rounded-xl bg-krem object-cover" />
                ))}
              </div>
              {d.foto.length === 0 && <p className="text-xs text-redup">Foto sudah dihapus otomatis.</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
