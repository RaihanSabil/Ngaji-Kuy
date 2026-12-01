import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import TombolKonfirmasi from "@/components/TombolKonfirmasi";
import { KOLOM_SESI, LABEL_STATUS, WARNA_STATUS, jam, labelSesi, sekarangWIB, type Sesi } from "@/lib/sesi";
import { sasaranSesi, tutupSesiLewat } from "@/lib/sesi-server";
import { formatTanggal } from "@/lib/waktu";
import { bukaSesi, tutupSesiManual } from "./jadwal/actions";

async function ringkasan(s: Sesi) {
  const db = buatClientAdmin();
  const [sasaran, { data }] = await Promise.all([
    sasaranSesi(s),
    db.from("absensi").select("status").eq("sesi_id", s.id),
  ]);
  const hitung = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 } as Record<string, number>;
  ((data ?? []) as { status: string }[]).forEach((a) => (hitung[a.status] = (hitung[a.status] ?? 0) + 1));
  const sudah = hitung.Hadir + hitung.Izin + hitung.Sakit;
  return { total: sasaran.length, sudah, hitung };
}

export default async function BerandaPengurus() {
  const profil = await wajibLogin();
  const now = sekarangWIB();
  await tutupSesiLewat();

  const db = buatClientAdmin();
  const [{ data: hariIni }, { data: berikut }] = await Promise.all([
    db.from("sesi").select(KOLOM_SESI).or(`tanggal.eq.${now.tanggal},status.eq.dibuka`).neq("status", "dibatalkan").order("jam_buka"),
    db.from("sesi").select(KOLOM_SESI).eq("status", "terjadwal").gt("tanggal", now.tanggal).order("tanggal").limit(5),
  ]);
  const sesiHariIni = (hariIni ?? []) as unknown as Sesi[];
  const sesiBerikut = (berikut ?? []) as unknown as Sesi[];
  const data = await Promise.all(sesiHariIni.map(ringkasan));

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm font-bold text-redup">{formatTanggal(now.tanggal)}</p>
        <h1 className="text-3xl font-extrabold">Beranda</h1>
        <p className="text-sm text-redup">Halo, {profil.nama_lengkap}</p>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Sesi hari ini</h2>
        {sesiHariIni.length === 0 && (
          <div className={kartuKelas}>
            <p className="text-redup">Tidak ada sesi hari ini.</p>
            <Link href="/pengurus/jadwal" className="mt-2 inline-block text-sm font-extrabold text-hijau-tua underline">Lihat jadwal sesi</Link>
          </div>
        )}
        <div className="grid gap-3 lg:grid-cols-2">
          {sesiHariIni.map((s, i) => {
            const r = data[i];
            const aktif = s.status === "dibuka" || s.status === "terjadwal";
            return (
              <div key={s.id} className={`${kartuKelas} flex flex-col gap-3`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xl font-extrabold">{labelSesi(s)}</p>
                    <p className="text-sm text-redup">{s.jenis === "event" ? "Event" : "Rutin"} · buka {jam(s.jam_buka)}, tutup otomatis 24.00</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${WARNA_STATUS[s.status]}`}>{LABEL_STATUS[s.status]}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="rounded-2xl bg-hijau-muda p-3"><p className="text-3xl font-extrabold text-hijau-tua">{r.sudah}</p><p className="text-sm text-redup">Sudah absen</p></div>
                  <div className="rounded-2xl bg-krem p-3"><p className="text-3xl font-extrabold">{Math.max(r.total - r.sudah, 0)}</p><p className="text-sm text-redup">Belum absen</p></div>
                </div>
                {s.status === "selesai" && <p className="text-sm text-redup">Hadir {r.hitung.Hadir} · Izin {r.hitung.Izin} · Sakit {r.hitung.Sakit} · Alfa {r.hitung.Alfa}</p>}
                <div className="flex flex-wrap gap-2">
                  {s.status === "terjadwal" && (
                    <form action={bukaSesi}><input type="hidden" name="id" value={s.id} /><button className="h-12 rounded-2xl bg-hijau px-5 text-sm font-extrabold text-white">Buka absensi</button></form>
                  )}
                  {s.status === "dibuka" && (
                    <TombolKonfirmasi aksi={tutupSesiManual} id={s.id} label="Tutup absensi" tombolYa="Ya, tutup" pesan="Tutup absensi? Peserta yang belum absen otomatis dicatat Alfa." />
                  )}
                  {(aktif || s.status === "selesai") && (
                    <Link href={`/pengurus/jadwal/${s.id}/absensi`} className="inline-flex h-12 items-center rounded-2xl border-[1.5px] border-garis bg-white px-5 text-sm font-extrabold text-hijau-tua">Absensi massal</Link>
                  )}
                  <Link href={`/pengurus/jadwal/${s.id}`} className="inline-flex h-12 items-center rounded-2xl px-3 text-sm font-extrabold text-hijau-tua underline">Detail</Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Sesi berikutnya</h2>
        {sesiBerikut.length === 0 && <p className="text-sm text-redup">Belum ada sesi terjadwal.</p>}
        <ul className="grid gap-2 md:grid-cols-2">
          {sesiBerikut.map((s) => (
            <li key={s.id}>
              <Link href={`/pengurus/jadwal/${s.id}`} className="flex min-h-14 items-center justify-between rounded-2xl bg-white px-4 py-2 shadow-sm">
                <span><span className="block font-extrabold">{formatTanggal(s.tanggal)}</span><span className="text-sm text-redup">{labelSesi(s)} · {jam(s.jam_buka)}</span></span>
                <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${WARNA_STATUS[s.status]}`}>{LABEL_STATUS[s.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
