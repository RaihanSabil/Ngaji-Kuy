import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas } from "@/components/gaya";
import TabMateri from "@/components/TabMateri";
import { LABEL_MATERI, WARNA_MATERI, urutkanMateri, type BarisMateri } from "@/lib/materi";
import { materiTerakhir, pilihKelompok } from "@/lib/materi-server";
import { sekarangWIB } from "@/lib/sesi";
import { formatTanggal } from "@/lib/waktu";

type Param = Promise<{ kelompok?: string; bulan?: string; q?: string }>;
type Baris = { id: string; tanggal: string; jenis: string; judul: string | null; materi_sesi: BarisMateri[] };

function bulanBerikut(bulan: string): string {
  const [t, b] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(t, b, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function RiwayatMateri({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const p = await searchParams;
  const { daftar, dipilih } = await pilihKelompok(p.kelompok);
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const q = (p.q ?? "").trim().toLowerCase();
  const db = buatClientAdmin();

  const [{ data }, terakhir, { data: target }] = await Promise.all([
    db
      .from("sesi")
      .select("id, tanggal, jenis, judul, materi_sesi!inner(jenis, judul_atau_bagian, halaman, materi_penunjang)")
      .or(`kelompok_id.eq.${dipilih.id},jenis.eq.event`)
      .gte("tanggal", `${bulan}-01`)
      .lt("tanggal", `${bulanBerikut(bulan)}-01`)
      .order("tanggal", { ascending: false }),
    materiTerakhir(dipilih.id),
    db.from("target_materi").select("periode, jenis, isi_target").eq("kelompok_id", dipilih.id).order("diubah_pada", { ascending: false }).limit(2),
  ]);

  const riwayat = ((data ?? []) as unknown as Baris[])
    .map((s) => ({ ...s, materi_sesi: urutkanMateri(s.materi_sesi) }))
    .filter((s) => !q || s.materi_sesi.some((m) => `${m.judul_atau_bagian} ${m.materi_penunjang ?? ""}`.toLowerCase().includes(q)));
  const targetTerbaru = (target ?? []) as { periode: string; jenis: string; isi_target: string }[];

  return (
    <div className="flex flex-col gap-4">
      <TabMateri aktif="riwayat" daftar={daftar} dipilih={dipilih} />

      <div className="grid gap-3 sm:grid-cols-2">
        {(["Quran", "Hadist"] as const).map((j) => (
          <div key={j} className={`rounded-2xl p-4 ${WARNA_MATERI[j]}`}>
            <p className="text-xs font-extrabold uppercase tracking-wide">{LABEL_MATERI[j]} terakhir</p>
            <p className="text-lg font-extrabold">{terakhir[j]?.judul_atau_bagian ?? "-"}</p>
            <p className="text-sm">{terakhir[j]?.halaman ? `Hal. ${terakhir[j]?.halaman}` : ""}</p>
          </div>
        ))}
      </div>

      <Link href={`/pengurus/materi/target?kelompok=${dipilih.nama}`} className="flex min-h-12 items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2 text-sm font-bold shadow-sm">
        <span>
          {targetTerbaru.length ? `Target ${targetTerbaru[0].periode}: ${targetTerbaru.map((t) => `${t.jenis === "Quran" ? "Qur’an" : "Hadist"} ${t.isi_target}`).join(" · ")}` : "Belum ada target semester."}
        </span>
        <span className="shrink-0 font-extrabold text-hijau-tua">Atur</span>
      </Link>

      <form className="flex flex-wrap gap-2">
        <input type="hidden" name="kelompok" value={dipilih.nama} />
        <input type="month" name="bulan" defaultValue={bulan} aria-label="Bulan" className={`${inputKelas} sm:w-52`} />
        <input name="q" defaultValue={p.q ?? ""} placeholder="Cari materi" aria-label="Cari materi" className={`${inputKelas} min-w-0 flex-1`} />
        <button type="submit" className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Tampilkan</button>
      </form>

      {riwayat.length === 0 ? (
        <div className={kartuKelas}><p className="text-redup">Belum ada materi tercatat di bulan ini.</p></div>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {riwayat.map((s) => (
            <li key={s.id}>
              <Link href={`/pengurus/materi?kelompok=${dipilih.nama}&sesi=${s.id}`} className="flex flex-col gap-1.5 rounded-2xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold">{formatTanggal(s.tanggal)}</span>
                  <span className="flex gap-1">
                    {s.materi_sesi.map((m) => <span key={m.jenis} className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${WARNA_MATERI[m.jenis]}`}>{LABEL_MATERI[m.jenis]}</span>)}
                  </span>
                </div>
                {s.materi_sesi.map((m) => (
                  <p key={m.jenis} className="text-sm">
                    {m.judul_atau_bagian}{m.halaman ? ` · Hal. ${m.halaman}` : ""}
                    {m.materi_penunjang && <span className="block text-xs text-redup">Penunjang: {m.materi_penunjang}</span>}
                  </p>
                ))}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
