import { wajibAdmin } from "@/lib/auth";
import { kartuKelas } from "@/components/gaya";

export default async function Cadangan() {
  await wajibAdmin();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-extrabold">Cadangan data</h1>
      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <p className="text-sm">Paket gratis Supabase tidak membuat cadangan otomatis. Unduh berkas ini secara berkala (misalnya awal setiap bulan) dan simpan di tempat aman seperti Google Drive.</p>
        <ul className="list-disc pl-5 text-sm text-redup">
          <li>Berisi peserta, riwayat kategori, sesi, absensi, materi, target, catatan, Mustin, judul dokumentasi, rekening kas, dan daftar akun (tanpa kata sandi).</li>
          <li>Foto dokumentasi dan gambar QRIS tidak termasuk.</li>
          <li>Berkas ini memuat data pribadi peserta. Jangan dibagikan sembarangan.</li>
        </ul>
        <a href="/admin/cadangan/unduh" className="inline-flex h-13 items-center justify-center self-start rounded-2xl bg-hijau px-6 text-base font-extrabold text-white">Unduh cadangan (Excel)</a>
      </div>
    </div>
  );
}
