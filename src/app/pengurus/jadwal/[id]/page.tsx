import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas } from "@/components/gaya";
import TombolKonfirmasi from "@/components/TombolKonfirmasi";
import { LABEL_STATUS, WARNA_STATUS, jam, labelSesi } from "@/lib/sesi";
import { ambilSesi, sasaranSesi, tutupSesiLewat } from "@/lib/sesi-server";
import { formatTanggal } from "@/lib/waktu";
import { batalkanSesi, bukaSesi, koreksiAbsensi, tutupSesiManual, ubahJamSesi } from "../actions";

const STATUS = ["Hadir", "Izin", "Sakit", "Alfa"];

export default async function DetailSesi({ params }: { params: Promise<{ id: string }> }) {
  await wajibLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await tutupSesiLewat();
  const s = await ambilSesi(id);
  if (!s) notFound();

  const db = buatClientAdmin();
  const [sasaran, { data }] = await Promise.all([
    sasaranSesi(s),
    db.from("absensi").select("id, status, peserta:peserta_id(id, nama_lengkap)").eq("sesi_id", id),
  ]);
  type Baris = { id: string; status: string; peserta: { id: string; nama_lengkap: string } | null };
  const absen = ((data ?? []) as unknown as Baris[]).filter((a) => a.peserta);
  const peta = new Map(absen.map((a) => [a.peserta!.id, a]));

  const baris = sasaran.map((p) => ({ id: p.id, nama: p.nama_lengkap, kategori: p.kategori, absensi: peta.get(p.id) }));
  absen.forEach((a) => {
    if (!sasaran.some((p) => p.id === a.peserta!.id)) baris.push({ id: a.peserta!.id, nama: a.peserta!.nama_lengkap, kategori: "", absensi: a });
  });
  baris.sort((a, b) => a.nama.localeCompare(b.nama, "id"));

  const hitung = { Hadir: 0, Izin: 0, Sakit: 0, Alfa: 0 } as Record<string, number>;
  absen.forEach((a) => (hitung[a.status] = (hitung[a.status] ?? 0) + 1));
  const aktif = s.status === "terjadwal" || s.status === "dibuka";

  return (
    <div className="flex flex-col gap-4">
      <Link href="/pengurus/jadwal" className="text-sm font-bold text-hijau-tua">← Jadwal sesi</Link>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h1 className="text-3xl font-extrabold">{formatTanggal(s.tanggal)}</h1>
          <p className="text-redup">{s.jenis === "event" ? "Event" : "Rutin"} · {labelSesi(s)}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${WARNA_STATUS[s.status]}`}>{LABEL_STATUS[s.status]}</span>
      </div>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <p className="text-sm">Jam buka {jam(s.jam_buka)}, tutup {jam(s.jam_tutup)}, dispensasi sampai 24.00{s.ditutup_otomatis ? " · ditutup otomatis" : ""}.</p>
        <p className="text-sm font-bold">Hadir {hitung.Hadir} · Izin {hitung.Izin} · Sakit {hitung.Sakit} · Alfa {hitung.Alfa} · Sasaran {sasaran.length}</p>
        <div className="flex flex-wrap gap-2">
          {s.status === "terjadwal" && <form action={bukaSesi}><input type="hidden" name="id" value={s.id} /><button className="h-12 rounded-2xl bg-hijau px-5 text-sm font-extrabold text-white">Buka absensi</button></form>}
          {s.status === "dibuka" && <TombolKonfirmasi aksi={tutupSesiManual} id={s.id} label="Tutup absensi" tombolYa="Ya, tutup" pesan="Tutup absensi? Peserta yang belum absen otomatis dicatat Alfa." />}
          {s.status !== "dibatalkan" && <Link href={`/pengurus/jadwal/${s.id}/absensi`} className="inline-flex h-12 items-center rounded-2xl border-[1.5px] border-garis bg-white px-5 text-sm font-extrabold text-hijau-tua">Absensi massal</Link>}
        </div>
      </div>

      {aktif && (
        <div className={`${kartuKelas} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Ubah jam</h2>
          <form action={ubahJamSesi} className="flex flex-wrap items-end gap-3">
            <input type="hidden" name="id" value={s.id} />
            <label className="flex flex-col gap-1.5 text-sm font-bold">Jam buka<input name="jam_buka" type="time" defaultValue={s.jam_buka.slice(0, 5)} className={`${inputKelas} w-36`} /></label>
            <label className="flex flex-col gap-1.5 text-sm font-bold">Jam tutup<input name="jam_tutup" type="time" defaultValue={s.jam_tutup.slice(0, 5)} className={`${inputKelas} w-36`} /></label>
            <button className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Simpan jam</button>
          </form>
          <div className="mt-1">
            <TombolKonfirmasi aksi={batalkanSesi} id={s.id} gaya="bahaya" label="Tandai dibatalkan" tombolYa="Ya, batalkan" pesan="Sesi dibatalkan tidak dihitung Alfa dan tidak masuk penilaian bulanan." />
          </div>
        </div>
      )}

      <div className={`${kartuKelas} flex flex-col gap-2`}>
        <h2 className="text-lg font-extrabold">Daftar absensi</h2>
        <ul className="flex flex-col gap-1.5">
          {baris.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-krem px-3 py-2">
              <span className="min-w-0"><span className="block truncate text-sm font-extrabold">{b.nama}</span><span className="text-xs text-redup">{b.kategori}</span></span>
              {b.absensi ? (
                <form action={koreksiAbsensi} className="flex items-center gap-2">
                  <input type="hidden" name="absensi_id" value={b.absensi.id} />
                  <select name="status" defaultValue={b.absensi.status} aria-label={`Status ${b.nama}`} className="h-11 rounded-xl border-[1.5px] border-garis bg-white px-2 text-sm font-bold">
                    {STATUS.map((st) => <option key={st}>{st}</option>)}
                  </select>
                  <button className="h-11 rounded-xl bg-hijau-muda px-3 text-sm font-extrabold text-hijau-tua">Simpan</button>
                </form>
              ) : (
                <span className="text-sm font-bold text-redup">Belum absen</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
