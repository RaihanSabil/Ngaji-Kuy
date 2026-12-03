import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { BUCKET_FOTO, HARI_SIMPAN_FOTO, tautanFile } from "@/lib/penyimpanan";
import { formatTanggal } from "@/lib/waktu";

type Baris = { id: string; judul: string; tanggal_kegiatan: string | null; dokumentasi_foto: { berkas: string; diunggah_pada: string; dihapus_pada: string | null }[] };

export default async function DaftarDokumentasi() {
  await wajibLogin();
  const db = buatClientAdmin();
  const { data } = await db.from("dokumentasi").select("id, judul, tanggal_kegiatan, dokumentasi_foto(berkas, diunggah_pada, dihapus_pada)").order("dibuat_pada", { ascending: false }).limit(60);
  const daftar = (data ?? []) as unknown as Baris[];
  const aktif = (d: Baris) => d.dokumentasi_foto.filter((f) => !f.dihapus_pada);
  const peta = await tautanFile(BUCKET_FOTO, daftar.flatMap((d) => aktif(d).slice(0, 3).map((f) => f.berkas)));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Dokumentasi</h1>
        <Link href="/pengurus/dokumentasi/baru" className="inline-flex h-11 items-center rounded-xl bg-hijau px-5 text-sm font-extrabold text-white">+ Kegiatan</Link>
      </div>
      <p className="rounded-2xl bg-kuning-muda px-4 py-2 text-sm text-kuning-tua">Foto otomatis dihapus setelah 3 bulan. Judul kegiatan tetap tersimpan.</p>
      {daftar.length === 0 && <div className={kartuKelas}><p className="text-redup">Belum ada dokumentasi.</p></div>}
      <ul className="grid gap-3 md:grid-cols-2">
        {daftar.map((d) => {
          const foto = aktif(d);
          const sisaHari = foto.length ? Math.max(0, Math.ceil(Math.min(...foto.map((f) => new Date(f.diunggah_pada).getTime() + HARI_SIMPAN_FOTO * 86400000)) / 86400000 - Date.now() / 86400000)) : null;
          return (
            <li key={d.id}>
              <Link href={`/pengurus/dokumentasi/${d.id}`} className="flex flex-col gap-2 rounded-3xl bg-white p-4 shadow-sm">
                {foto.length > 0 && (
                  <div className="grid grid-cols-3 gap-1.5">
                    {foto.slice(0, 3).map((f) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={f.berkas} src={peta.get(f.berkas)} alt="" className="aspect-square w-full rounded-xl bg-krem object-cover" />
                    ))}
                  </div>
                )}
                <div className="flex items-start justify-between gap-2">
                  <div><p className="font-extrabold">{d.judul}</p><p className="text-sm text-redup">{d.tanggal_kegiatan ? formatTanggal(d.tanggal_kegiatan) : "Tanpa tanggal"} · {foto.length} foto</p></div>
                  {sisaHari !== null ? <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${sisaHari <= 14 ? "bg-kuning-muda text-kuning-tua" : "bg-neutral-100 text-redup"}`}>Dihapus dalam {sisaHari} hari</span> : <span className="shrink-0 rounded-full bg-neutral-100 px-3 py-1 text-xs font-extrabold text-redup">Arsip</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
