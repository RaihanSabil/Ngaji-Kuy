import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { ambilLaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI } from "@/lib/materi";
import { sekarangWIB } from "@/lib/sesi";
import { formatTanggal } from "@/lib/waktu";
import TombolCetak from "./TombolCetak";
import { BatangMendatar, Donat, Legenda, type Irisan } from "@/components/Grafik";
import { URUTAN_HADIR, WARNA_HADIR, WARNA_KRITERIA } from "@/lib/warna";

export const dynamic = "force-dynamic";

// Halaman siap cetak. Pilih "Simpan sebagai PDF" pada dialog cetak browser untuk mendapat berkas PDF.
export default async function CetakLaporan({ searchParams }: { searchParams: Promise<{ bulan?: string }> }) {
  await wajibLogin();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const l = await ambilLaporanBulanan(bulan);

  return (
    <main className="mx-auto max-w-4xl bg-white p-6 text-sm text-black print:max-w-none print:p-0">
      <style>{`@media print { @page { size: A4; margin: 12mm; } body { background: #fff; } }`}</style>
      <div className="mb-4 flex items-center justify-between print:hidden">
        <Link href={`/pengurus/laporan?bulan=${bulan}`} className="text-sm font-bold text-hijau-tua">← Kembali</Link>
        <TombolCetak />
      </div>

      <header className="mb-4 border-b-2 border-black pb-2">
        <h1 className="text-xl font-extrabold">Laporan Pengajian Remaja</h1>
        <p className="capitalize">{l.namaBulan}</p>
      </header>

      <h2 className="mb-1 font-extrabold">Sensus peserta aktif</h2>
      <table className="mb-4 w-full border-collapse text-left">
        <thead><tr className="bg-neutral-100"><th className="border p-1.5">Kategori</th><th className="border p-1.5">Laki-laki</th><th className="border p-1.5">Perempuan</th><th className="border p-1.5">Total aktif</th><th className="border p-1.5">Nonaktif</th></tr></thead>
        <tbody>{l.sensus.map((s) => <tr key={s.kategori}><td className="border p-1.5">{s.kategori}</td><td className="border p-1.5">{s.L}</td><td className="border p-1.5">{s.P}</td><td className="border p-1.5 font-bold">{s.total}</td><td className="border p-1.5">{s.nonaktif}</td></tr>)}</tbody>
      </table>

      {l.kelompok.map((k) => (
        <section key={k.kelompok} className="mb-5">
          <h2 className="mb-1 text-base font-extrabold">{k.kelompok}</h2>
          <p className="mb-1">{k.sesi} sesi · Hadir {k.H} · Izin {k.I} · Sakit {k.S} · Alfa {k.A} · {k.persen}% hadir</p>
          <p className="mb-2">Kriteria: {["Baik", "Cukup", "Kurang", "Sangat kurang"].map((n) => `${n} ${k.sebaran[n as keyof typeof k.sebaran]}`).join(" · ")}</p>
          {k.sesi > 0 && (() => {
            const kom: Irisan[] = URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n], warna: WARNA_HADIR[n] }));
            return (
              <div className="mb-3 grid grid-cols-2 items-center gap-4 break-inside-avoid">
                <div className="flex items-center gap-3"><div className="w-28"><Donat data={kom} ukuran={140} judul={`Komposisi kehadiran ${k.kelompok}`} tengah={`${k.persen}%`} subTengah="hadir" /></div><Legenda data={kom} kelas="flex-col text-xs" /></div>
                <BatangMendatar kelas="text-xs" baris={(["Baik", "Cukup", "Kurang", "Sangat kurang"] as const).map((n) => ({ label: n, nilai: k.sebaran[n], warna: WARNA_KRITERIA[n] }))} />
              </div>
            );
          })()}
          <ul className="mb-2 list-disc pl-5">{l.ringkasan[k.kelompok].map((t) => <li key={t}>{t}</li>)}</ul>
          <table className="w-full border-collapse text-left">
            <thead><tr className="bg-neutral-100"><th className="border p-1">No</th><th className="border p-1">Nama</th><th className="border p-1">L/P</th><th className="border p-1">Kategori</th><th className="border p-1">H</th><th className="border p-1">I</th><th className="border p-1">S</th><th className="border p-1">A</th><th className="border p-1">Kriteria</th></tr></thead>
            <tbody>{k.peserta.map((b, i) => <tr key={b.id} className="break-inside-avoid"><td className="border p-1">{i + 1}</td><td className="border p-1">{b.nama}</td><td className="border p-1">{b.jk}</td><td className="border p-1">{b.kategori}</td><td className="border p-1 font-bold" style={{ color: b.H ? WARNA_HADIR.Hadir : "#999" }}>{b.H}</td><td className="border p-1 font-bold" style={{ color: b.I ? WARNA_HADIR.Izin : "#999" }}>{b.I}</td><td className="border p-1 font-bold" style={{ color: b.S ? WARNA_HADIR.Sakit : "#999" }}>{b.S}</td><td className="border p-1 font-bold" style={{ color: b.A ? WARNA_HADIR.Alfa : "#999" }}>{b.A}</td><td className="border p-1">{b.kriteria}</td></tr>)}</tbody>
          </table>
          <h3 className="mb-1 mt-3 font-extrabold">Materi {k.kelompok}</h3>
          <ul className="list-disc pl-5">
            {l.materi[k.kelompok].map((m, i) => <li key={i}>{formatTanggal(m.tanggal)} · {LABEL_MATERI[m.jenis]}: {m.judul}{m.halaman ? ` · Hal. ${m.halaman}` : ""}{m.penunjang ? ` (penunjang: ${m.penunjang})` : ""}</li>)}
            {l.materi[k.kelompok].length === 0 && <li>Belum ada materi tercatat.</li>}
          </ul>
          {l.target[k.kelompok] && <p className="mt-1"><b>Target {l.target[k.kelompok]!.periode}:</b> Qur’an {l.target[k.kelompok]!.quran || "-"} · Hadist {l.target[k.kelompok]!.hadist || "-"}</p>}
          {l.catatan[k.kelompok] && <p className="mt-1 whitespace-pre-line"><b>Catatan tambahan:</b> {l.catatan[k.kelompok]}</p>}
        </section>
      ))}

      <h2 className="mb-1 font-extrabold">Event bulan ini</h2>
      <ul className="list-disc pl-5">
        {l.event.map((e, i) => <li key={i}>{e.judul} · {formatTanggal(e.tanggal)} · hadir {e.hadir} dari {e.sasaran}</li>)}
        {l.event.length === 0 && <li>Tidak ada event yang selesai bulan ini.</li>}
      </ul>
      <h2 className="mb-1 mt-4 font-extrabold">Mustin PH</h2>
      {l.mustin.length === 0 && <p>Tidak ada Mustin bulan ini.</p>}
      {l.mustin.map((m) => (
        <div key={m.tanggal} className="mb-2 break-inside-avoid">
          <p className="font-bold">{formatTanggal(m.tanggal)}</p>
          <table className="w-full border-collapse text-left">
            <thead><tr className="bg-neutral-100"><th className="border p-1">Pokok masalah</th><th className="border p-1">Keputusan</th><th className="border p-1">Status</th><th className="border p-1">Tindak lanjut</th></tr></thead>
            <tbody>{m.poin.map((p, i) => <tr key={i}><td className="border p-1">{p.pokok}</td><td className="border p-1">{p.penyelesaian || "-"}</td><td className="border p-1">{p.status}</td><td className="border p-1">{p.tindak || "-"}</td></tr>)}</tbody>
          </table>
        </div>
      ))}

      <h2 className="mb-1 mt-4 font-extrabold">Dokumentasi</h2>
      {l.dokumentasi.length === 0 && <p>Tidak ada dokumentasi bulan ini.</p>}
      {l.dokumentasi.map((d, i) => (
        <div key={i} className="mb-3 break-inside-avoid">
          <p className="font-bold">{d.judul}{d.tampilTanggal && d.tanggal ? ` · ${formatTanggal(d.tanggal)}` : ""}</p>
          <div className="mt-1 grid grid-cols-3 gap-2">
            {d.foto.map((u, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={u} alt="" className="aspect-[4/3] w-full object-cover" />
            ))}
          </div>
        </div>
      ))}
      <p className="mt-6 text-center text-xs text-neutral-500">Develop by RaTSa🕸️</p>
    </main>
  );
}
