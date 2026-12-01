import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import TabMateri from "@/components/TabMateri";
import { LABEL_MATERI, urutkanMateri, type BarisMateri } from "@/lib/materi";
import { materiTerakhir, pilihKelompok } from "@/lib/materi-server";
import { KOLOM_SESI, jam, labelSesi, sekarangWIB, type Sesi } from "@/lib/sesi";
import { ambilSesi } from "@/lib/sesi-server";
import { formatTanggal } from "@/lib/waktu";
import FormMateri from "./FormMateri";

type Param = Promise<{ kelompok?: string; sesi?: string }>;

export default async function MateriHariIni({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const { kelompok, sesi: sesiParam } = await searchParams;
  const { daftar, dipilih } = await pilihKelompok(kelompok);
  const now = sekarangWIB();
  const db = buatClientAdmin();

  const { data } = await db
    .from("sesi")
    .select(KOLOM_SESI)
    .or(`kelompok_id.eq.${dipilih.id},jenis.eq.event`)
    .gte("tanggal", now.tanggal)
    .neq("status", "dibatalkan")
    .order("tanggal")
    .order("jam_buka")
    .limit(8);
  const mendatang = (data ?? []) as unknown as Sesi[];
  const terpilih = sesiParam && /^[0-9a-f-]{36}$/i.test(sesiParam) ? await ambilSesi(sesiParam) : (mendatang[0] ?? null);
  const pilihan = terpilih && !mendatang.some((s) => s.id === terpilih.id) ? [terpilih, ...mendatang] : mendatang;

  const [{ data: ada }, patokan] = await Promise.all([
    terpilih ? db.from("materi_sesi").select("jenis, judul_atau_bagian, halaman, materi_penunjang").eq("sesi_id", terpilih.id) : Promise.resolve({ data: [] }),
    materiTerakhir(dipilih.id, terpilih?.tanggal),
  ]);
  const awal = urutkanMateri((ada ?? []) as BarisMateri[]);

  return (
    <div className="flex flex-col gap-4">
      <TabMateri aktif="hari-ini" daftar={daftar} dipilih={dipilih} />

      {pilihan.length === 0 ? (
        <div className={kartuKelas}>
          <p className="text-redup">Belum ada sesi mendatang untuk {dipilih.nama}.</p>
          <Link href="/pengurus/jadwal/rutin" className="mt-2 inline-block text-sm font-extrabold text-hijau-tua underline">Buat jadwal rutin</Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Pilih sesi">
            {pilihan.map((s) => (
              <Link key={s.id} href={`/pengurus/materi?kelompok=${dipilih.nama}&sesi=${s.id}`} className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${terpilih?.id === s.id ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}>
                {formatTanggal(s.tanggal)} · {s.jenis === "event" ? "Event" : jam(s.jam_buka)}
              </Link>
            ))}
          </div>

          {terpilih && (
            <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
              <div className={kartuKelas}>
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-lg font-extrabold">{formatTanggal(terpilih.tanggal)}</p>
                    <p className="text-sm text-redup">{terpilih.jenis === "event" ? "Event" : "Rutin"} · {labelSesi(terpilih)}</p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${awal.length ? "bg-hijau-muda text-hijau-tua" : "bg-kuning-muda text-kuning-tua"}`}>{awal.length ? "Sudah diisi" : "Belum diisi"}</span>
                </div>
                <FormMateri key={terpilih.id} sesiId={terpilih.id} awal={awal} />
              </div>

              <aside className="h-fit rounded-3xl bg-hijau-muda p-5">
                <h2 className="text-sm font-extrabold uppercase tracking-wide text-hijau-tua">Patokan: materi terakhir</h2>
                {Object.keys(patokan).length === 0 && <p className="mt-2 text-sm text-redup">Belum ada materi sebelumnya.</p>}
                <ul className="mt-2 flex flex-col gap-2">
                  {urutkanMateri(Object.values(patokan).flatMap((m) => (m ? [m] : []))).map((m) => (
                    <li key={m.jenis} className="text-sm">
                      <p className="font-extrabold">{LABEL_MATERI[m.jenis]}: {m.judul_atau_bagian}{m.halaman ? ` · Hal. ${m.halaman}` : ""}</p>
                      <p className="text-xs text-redup">{formatTanggal(m.tanggal)}</p>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>
          )}
        </>
      )}
    </div>
  );
}
