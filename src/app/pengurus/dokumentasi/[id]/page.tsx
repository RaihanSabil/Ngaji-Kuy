import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import TombolHapus from "@/components/TombolHapus";
import { BUCKET_FOTO, MAKS_FOTO, tautanFile } from "@/lib/penyimpanan";
import { hapusDokumentasi, hapusFoto } from "../actions";
import FormDokumentasi from "../FormDokumentasi";
import UnggahFoto from "../UnggahFoto";

export default async function DetailDokumentasi({ params }: { params: Promise<{ id: string }> }) {
  const saya = await wajibLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = buatClientAdmin();
  const { data } = await db.from("dokumentasi").select("id, judul, tanggal_kegiatan, tampilkan_tanggal, dokumentasi_foto(id, berkas, diunggah_pada, dihapus_pada)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const d = data as unknown as { id: string; judul: string; tanggal_kegiatan: string | null; tampilkan_tanggal: boolean; dokumentasi_foto: { id: string; berkas: string; diunggah_pada: string; dihapus_pada: string | null }[] };
  const foto = d.dokumentasi_foto.filter((f) => !f.dihapus_pada).sort((a, b) => a.diunggah_pada.localeCompare(b.diunggah_pada));
  const peta = await tautanFile(BUCKET_FOTO, foto.map((f) => f.berkas));

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/pengurus/dokumentasi" className="text-sm font-bold text-hijau-tua">← Dokumentasi</Link>
      <h1 className="text-3xl font-extrabold">{d.judul}</h1>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Foto ({foto.length} dari {MAKS_FOTO})</h2>
        {foto.length === 0 && <p className="text-sm text-redup">Belum ada foto, atau fotonya sudah dihapus otomatis setelah 3 bulan.</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {foto.map((f) => (
            <li key={f.id} className="flex flex-col gap-1.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={peta.get(f.berkas)} alt={`Foto ${d.judul}`} className="aspect-square w-full rounded-2xl bg-krem object-cover" />
              <div className="flex gap-1.5">
                <a href={`${peta.get(f.berkas)}&download=${encodeURIComponent(d.judul)}.jpg`} className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-hijau-muda text-xs font-extrabold text-hijau-tua">Unduh</a>
                <form action={hapusFoto} className="flex-1"><input type="hidden" name="id" value={f.id} /><button className="h-11 w-full rounded-xl border-[1.5px] border-red-800 text-xs font-extrabold text-red-800">Hapus</button></form>
              </div>
            </li>
          ))}
        </ul>
        <UnggahFoto dokId={d.id} sisa={MAKS_FOTO - foto.length} />
      </div>

      <div className={kartuKelas}>
        <h2 className="mb-3 text-lg font-extrabold">Data kegiatan</h2>
        <FormDokumentasi awal={{ id: d.id, judul: d.judul, tanggal: d.tanggal_kegiatan, tampilkan: d.tampilkan_tanggal }} />
      </div>

      {saya.peran === "Admin" && (
        <div className={`${kartuKelas} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Hapus kegiatan</h2>
          <p className="text-sm text-redup">Khusus Admin. Menghapus kegiatan beserta semua fotonya secara permanen.</p>
          <TombolHapus aksi={hapusDokumentasi} id={d.id} label="Hapus kegiatan permanen" peringatan={`Hapus kegiatan ${d.judul} beserta semua fotonya? Tidak bisa dikembalikan.`} />
        </div>
      )}
    </div>
  );
}
