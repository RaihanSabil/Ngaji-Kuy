import Link from "next/link";
import Hakcipta from "@/components/Hakcipta";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { KOLOM_SESI, jam, labelSesi, sekarangWIB, terbukaSekarang, type Sesi } from "@/lib/sesi";
import { sasaranSesi } from "@/lib/sesi-server";
import { LABEL_MATERI, urutkanMateri, type BarisMateri } from "@/lib/materi";
import { formatTanggal } from "@/lib/waktu";
import FormAbsen from "./FormAbsen";

export const dynamic = "force-dynamic";

// Halaman absensi peserta (tanpa login).
export default async function HalamanAbsen({ searchParams }: { searchParams: Promise<{ sesi?: string }> }) {
  const { sesi: pilihan } = await searchParams;
  const now = sekarangWIB();
  const db = buatClientAdmin();

  const { data } = await db
    .from("sesi")
    .select(KOLOM_SESI)
    .in("status", ["terjadwal", "dibuka"])
    .lte("tanggal", now.tanggal)
    .order("jam_buka")
    .limit(30);
  const terbuka = ((data ?? []) as unknown as Sesi[]).filter((s) => terbukaSekarang(s, now));
  const aktif = terbuka.find((s) => s.id === pilihan) ?? terbuka[0];

  let berikut: Sesi[] = [];
  let peserta: { id: string; nama: string; kategori: string }[] = [];
  let materi: BarisMateri[] = [];
  if (aktif) {
    const [sasaran, { data: mat }] = await Promise.all([
      sasaranSesi(aktif),
      db.from("materi_sesi").select("jenis, judul_atau_bagian, halaman, materi_penunjang").eq("sesi_id", aktif.id),
    ]);
    peserta = sasaran.map((p) => ({ id: p.id, nama: p.nama_lengkap, kategori: p.kategori }));
    materi = urutkanMateri((mat ?? []) as BarisMateri[]);
  } else {
    const { data: b } = await db
      .from("sesi")
      .select(KOLOM_SESI)
      .eq("status", "terjadwal")
      .gte("tanggal", now.tanggal)
      .order("tanggal")
      .order("jam_buka")
      .limit(3);
    berikut = ((b ?? []) as unknown as Sesi[]).filter((s) => !(s.tanggal === now.tanggal && now.jam > s.batas_dispensasi.slice(0, 8)));
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold">Absensi Pengajian</h1>
        <p className="text-sm font-bold text-redup">Pengajian Remaja · {formatTanggal(now.tanggal)}</p>
      </header>

      {terbuka.length > 1 && (
        <nav aria-label="Pilih sesi" className="flex flex-wrap gap-2">
          {terbuka.map((s) => (
            <Link key={s.id} href={`/?sesi=${s.id}`} className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${s.id === aktif?.id ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}>{labelSesi(s)}</Link>
          ))}
        </nav>
      )}

      {aktif ? (
        <>
          <p className="rounded-2xl bg-hijau-muda px-4 py-2 text-sm font-bold text-hijau-tua">{labelSesi(aktif)}</p>
          {materi.length > 0 && (
            <section aria-label="Materi hari ini" className="rounded-3xl bg-hijau p-5 text-white">
              <p className="text-xs font-bold uppercase tracking-widest">Materi Hari Ini</p>
              <ul className="mt-2 flex flex-col gap-2">
                {materi.map((m) => (
                  <li key={m.jenis}>
                    <p className="text-base font-extrabold">{LABEL_MATERI[m.jenis]}: {m.judul_atau_bagian}{m.halaman ? ` · Hal. ${m.halaman}` : ""}</p>
                    {m.materi_penunjang && <p className="text-sm">Penunjang: {m.materi_penunjang}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <FormAbsen key={aktif.id} sesiId={aktif.id} peserta={peserta} />
        </>
      ) : (
        <div className="flex flex-col gap-2 rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-xl font-extrabold">Absensi belum dibuka</p>
          {berikut.length > 0 ? (
            <ul className="text-redup">
              {berikut.map((s) => <li key={s.id}>Berikutnya: {formatTanggal(s.tanggal)} · {labelSesi(s)} · {jam(s.jam_buka)}</li>)}
            </ul>
          ) : (
            <p className="text-redup">Jadwal berikutnya belum tersedia.</p>
          )}
        </div>
      )}

      <div className="rounded-2xl bg-hijau-muda px-4 py-3 text-center text-sm">Mau bayar uang kas? <Link href="/uang-kas" className="font-extrabold text-hijau-tua underline">Klik aja di sini</Link></div>
      <Link href="/masuk" className="mt-2 text-center text-sm font-extrabold text-hijau-tua">Pengurus? Masuk</Link>
      <Hakcipta />
    </main>
  );
}
