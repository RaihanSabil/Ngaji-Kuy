import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { inputKelas, kartuKelas } from "@/components/gaya";
import KriteriaChip from "@/components/KriteriaChip";
import { Bandingkan, BatangMendatar, Donat, Legenda, TumpukMendatar, TumpukMenegak, type Irisan } from "@/components/Grafik";
import { URUTAN_KRITERIA, ambilLaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI } from "@/lib/materi";
import { sekarangWIB } from "@/lib/sesi";
import { URUTAN_HADIR, WARNA_AKTIF, WARNA_HADIR, WARNA_JK, WARNA_KRITERIA, warnaKategori } from "@/lib/warna";
import { formatTanggal } from "@/lib/waktu";

const tglPendek = (t: string) => new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "short" });
const JUDUL = "text-sm font-extrabold uppercase tracking-wide text-redup";

export default async function LaporanBulanan({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const lap = await ambilLaporanBulanan(bulan);
  const tombol = "inline-flex h-11 items-center rounded-full px-5 text-sm font-extrabold";

  const aktif = lap.sensus.reduce((a, s) => a + s.total, 0);
  const nonaktif = lap.sensus.reduce((a, s) => a + s.nonaktif, 0);
  const laki = lap.sensus.reduce((a, s) => a + s.L, 0);
  const perempuan = lap.sensus.reduce((a, s) => a + s.P, 0);
  const dataAktif: Irisan[] = [{ label: "Aktif", nilai: aktif, warna: WARNA_AKTIF.Aktif }, { label: "Nonaktif", nilai: nonaktif, warna: WARNA_AKTIF.Nonaktif }];
  const dataJk: Irisan[] = [{ label: "Laki-laki", nilai: laki, warna: WARNA_JK.Laki }, { label: "Perempuan", nilai: perempuan, warna: WARNA_JK.Perempuan }];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Laporan</h1>
          <p className="text-sm capitalize text-redup">{lap.namaBulan}</p>
        </div>
        <form className="flex items-end gap-2">
          <label className="flex flex-col gap-1 text-sm font-bold">Bulan<input type="month" name="bulan" defaultValue={bulan} className={`${inputKelas} w-48`} /></label>
          <button type="submit" className="h-12 rounded-full bg-hijau-muda px-6 text-sm font-extrabold text-hijau-tua">Buka</button>
        </form>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={`/presentasi?bulan=${bulan}`} className={`${tombol} bg-hijau text-white`}>Mode presentasi</Link>
        <a href={`/pengurus/laporan/excel?bulan=${bulan}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Ekspor Excel</a>
        <Link href={`/cetak/laporan?bulan=${bulan}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Cetak atau simpan PDF</Link>
        <Link href={`/pengurus/laporan/tahunan?tahun=${bulan.slice(0, 4)}`} className={`${tombol} border-[1.5px] border-garis bg-white text-hijau-tua`}>Laporan tahunan</Link>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className={JUDUL}>Sensus peserta</h2>
        <div className="grid gap-3 lg:grid-cols-3">
          <div className={`${kartuKelas} flex flex-col items-center gap-3`}>
            <p className="self-start text-sm font-extrabold">Aktif dan nonaktif</p>
            <Donat data={dataAktif} ukuran={150} judul="Peserta aktif dan nonaktif" tengah={String(aktif)} subTengah="aktif" />
            <Legenda data={dataAktif} />
          </div>
          <div className={`${kartuKelas} flex flex-col items-center gap-3`}>
            <p className="self-start text-sm font-extrabold">Laki-laki dan perempuan (aktif)</p>
            <Donat data={dataJk} ukuran={150} judul="Peserta aktif menurut jenis kelamin" tengah={String(aktif)} subTengah="aktif" />
            <Legenda data={dataJk} />
          </div>
          <div className={`${kartuKelas} flex flex-col gap-3`}>
            <p className="text-sm font-extrabold">Per kategori (aktif)</p>
            <TumpukMendatar baris={lap.sensus.map((s) => ({ label: s.kategori, sub: `${s.total} aktif`, segmen: [{ label: "Laki-laki", nilai: s.L, warna: WARNA_JK.Laki }, { label: "Perempuan", nilai: s.P, warna: WARNA_JK.Perempuan }] }))} />
            <Legenda data={dataJk} tampilPersen={false} kelas="text-xs" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
          {lap.sensus.map((s) => (
            <div key={s.kategori} className={`${kartuKelas} !p-4`} style={{ borderTop: `5px solid ${warnaKategori(s.kategori)}` }}>
              <p className="text-lg font-extrabold">{s.kategori}</p>
              <p className="text-3xl font-extrabold text-hijau-tua">{s.total}</p>
              <p className="text-sm text-redup">L {s.L} · P {s.P}</p>
              <p className="text-xs text-redup">Nonaktif {s.nonaktif}</p>
            </div>
          ))}
        </div>
      </section>

      {lap.kelompok.map((k) => {
        const komposisi: Irisan[] = URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n], warna: WARNA_HADIR[n] }));
        const lalu = lap.lalu[k.kelompok];
        const adaLalu = lalu && lalu.sesi > 0;
        return (
          <section key={k.kelompok} className="flex flex-col gap-3">
            <h2 className="text-2xl font-extrabold">{k.kelompok} <span className="text-sm font-bold text-redup">· {k.sesi} sesi</span></h2>
            {k.sesi === 0 ? (
              <div className={kartuKelas}><p className="text-redup">Belum ada sesi rutin yang selesai bulan ini.</p></div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                  {komposisi.map((d) => (
                    <div key={d.label} className="rounded-3xl p-4 text-center" style={{ backgroundColor: `${d.warna}1F`, boxShadow: `inset 0 0 0 1.5px ${d.warna}66` }}>
                      <p className="text-3xl font-extrabold tabular-nums" style={{ color: d.warna }}>{d.nilai}</p>
                      <p className="text-sm font-bold">{d.label}</p>
                    </div>
                  ))}
                  <div className="col-span-2 rounded-3xl bg-hijau p-4 text-center text-white md:col-span-1"><p className="text-3xl font-extrabold">{k.persen}%</p><p className="text-sm font-bold">Hadir</p></div>
                </div>

                <div className="grid gap-3 lg:grid-cols-2">
                  <div className={`${kartuKelas} flex flex-col gap-3`}>
                    <p className="text-sm font-extrabold">Komposisi kehadiran</p>
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="w-36"><Donat data={komposisi} ukuran={150} judul={`Komposisi kehadiran ${k.kelompok}`} tengah={`${k.persen}%`} subTengah="hadir" /></div>
                      <div className="min-w-0 flex-1"><Legenda data={komposisi} kelas="flex-col text-sm" /></div>
                    </div>
                  </div>
                  <div className={`${kartuKelas} flex flex-col gap-3`}>
                    <p className="text-sm font-extrabold">Sebaran kriteria · {k.peserta.length} peserta</p>
                    <BatangMendatar baris={URUTAN_KRITERIA.map((n) => ({ label: n, nilai: k.sebaran[n], warna: WARNA_KRITERIA[n] }))} />
                  </div>
                  <div className={`${kartuKelas} flex flex-col gap-3`}>
                    <p className="text-sm font-extrabold">Kehadiran tiap sesi</p>
                    <TumpukMenegak mode="persen" kolom={k.perSesi.map((s) => ({ label: tglPendek(s.tanggal), atas: `${Math.round((s.H / Math.max(1, s.H + s.I + s.S + s.A)) * 100)}%`, segmen: URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: s.H, Izin: s.I, Sakit: s.S, Alfa: s.A } as const)[n], warna: WARNA_HADIR[n] })) }))} />
                    <Legenda data={komposisi.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-xs" />
                  </div>
                  <div className={`${kartuKelas} flex flex-col gap-3`}>
                    <p className="text-sm font-extrabold">Per kategori</p>
                    <TumpukMendatar baris={k.perKategori.map((c) => ({ label: c.kategori, sub: `${c.peserta} peserta`, segmen: URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: c.H, Izin: c.I, Sakit: c.S, Alfa: c.A } as const)[n], warna: WARNA_HADIR[n] })) }))} />
                    <Legenda data={komposisi.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-xs" />
                  </div>
                </div>

                <div className={`${kartuKelas} grid gap-4 md:grid-cols-3`}>
                  <Bandingkan label="Persentase hadir" nilai={k.persen} lalu={adaLalu ? lalu.persen : null} warna={WARNA_HADIR.Hadir} />
                  <Bandingkan label="Jumlah hadir" nilai={k.H} lalu={adaLalu ? lalu.H : null} satuan="" warna={WARNA_HADIR.Hadir} />
                  <Bandingkan label="Jumlah alfa" nilai={k.A} lalu={adaLalu ? lalu.A : null} satuan="" warna={WARNA_HADIR.Alfa} />
                </div>

                <div className="rounded-3xl bg-hijau p-5 text-white">
                  <p className="text-xs font-bold uppercase tracking-widest">Ringkasan otomatis</p>
                  <ul className="mt-2 flex flex-col gap-1.5">{lap.ringkasan[k.kelompok].map((t) => <li key={t} className="text-base font-bold">{t}</li>)}</ul>
                </div>

                <div className={`${kartuKelas} overflow-x-auto !p-3`}>
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead><tr className="text-left text-xs font-extrabold uppercase text-redup"><th className="p-2">No</th><th className="p-2">Nama</th><th className="p-2">L/P</th><th className="p-2">Kategori</th>{URUTAN_HADIR.map((n) => <th key={n} className="p-2 text-center" style={{ color: WARNA_HADIR[n] }}>{n[0]}</th>)}<th className="p-2 text-center">%</th><th className="p-2">Kriteria</th></tr></thead>
                    <tbody>
                      {k.peserta.map((b, i) => (
                        <tr key={b.id} className="border-t border-garis/50">
                          <td className="p-2 text-redup">{i + 1}</td><td className="p-2 font-bold">{b.nama}</td><td className="p-2">{b.jk}</td>
                          <td className="p-2"><span className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full" style={{ backgroundColor: warnaKategori(b.kategori) }} />{b.kategori}</span></td>
                          {([["H", "Hadir"], ["I", "Izin"], ["S", "Sakit"], ["A", "Alfa"]] as const).map(([huruf, n]) => (
                            <td key={n} className="p-2 text-center font-extrabold tabular-nums" style={{ color: b[huruf] ? WARNA_HADIR[n] : "#A8B0AB" }}>{b[huruf]}</td>
                          ))}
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
        );
      })}

      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Event bulan ini (dihitung terpisah)</h2>
        {lap.event.length === 0 ? <div className={kartuKelas}><p className="text-sm text-redup">Tidak ada event yang selesai bulan ini.</p></div> : (
          <ul className="grid gap-2 md:grid-cols-2">
            {lap.event.map((e, i) => (
              <li key={i} className={`${kartuKelas} !p-4`}>
                <p className="font-extrabold">{e.judul}</p>
                <p className="mb-2 text-sm text-redup">{formatTanggal(e.tanggal)} · hadir {e.hadir} dari {e.sasaran} peserta sasaran</p>
                <BatangMendatar baris={[{ label: "Hadir", nilai: e.hadir, warna: WARNA_HADIR.Hadir }, { label: "Tidak hadir", nilai: Math.max(0, e.sasaran - e.hadir), warna: WARNA_HADIR.Alfa }]} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Mustin PH bulan ini</h2>
        {lap.mustin.length === 0 && <div className={kartuKelas}><p className="text-sm text-redup">Tidak ada Mustin bulan ini.</p></div>}
        {lap.mustin.map((m) => {
          const hitung = (s: string) => m.poin.filter((x) => x.status === s).length;
          return (
            <div key={m.tanggal} className={`${kartuKelas} flex flex-col gap-2`}>
              <p className="font-extrabold">{formatTanggal(m.tanggal)} <span className="text-sm font-bold text-redup">· {m.poin.length} masalah ({hitung("Selesai")} selesai)</span></p>
              {m.poin.map((x, i) => (
                <div key={i} className="rounded-xl bg-krem p-3 text-sm">
                  <p className="font-extrabold">{x.pokok}</p>
                  <p className="text-redup">Keputusan: {x.penyelesaian || "-"}</p>
                  <p className="mt-1 text-xs font-extrabold">{x.status}{x.tindak ? ` · ${x.tindak}` : ""}</p>
                </div>
              ))}
            </div>
          );
        })}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Dokumentasi bulan ini</h2>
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
