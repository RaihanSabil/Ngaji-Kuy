import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";

export const BUCKET_FOTO = "dokumentasi";
export const BUCKET_KAS = "kas";
export const MAKS_FOTO = 5;
export const HARI_SIMPAN_FOTO = 91; // sekitar 3 bulan

// Tautan sementara untuk menampilkan file privat. Mengembalikan peta jalur -> tautan.
export async function tautanFile(bucket: string, jalur: string[], detik = 3600): Promise<Map<string, string>> {
  const peta = new Map<string, string>();
  if (jalur.length === 0) return peta;
  const db = buatClientAdmin();
  const { data } = await db.storage.from(bucket).createSignedUrls(jalur, detik);
  (data ?? []).forEach((d) => {
    if (d.path && d.signedUrl) peta.set(d.path, d.signedUrl);
  });
  return peta;
}

// Menghapus foto yang sudah lebih dari 3 bulan. Hanya fotonya; judul kegiatan tetap tersimpan.
export async function hapusFotoKedaluwarsa(): Promise<number> {
  const db = buatClientAdmin();
  const batas = new Date(Date.now() - HARI_SIMPAN_FOTO * 86400000).toISOString();
  const { data } = await db.from("dokumentasi_foto").select("id, berkas").is("dihapus_pada", null).lt("diunggah_pada", batas).limit(50);
  const daftar = (data ?? []) as { id: string; berkas: string }[];
  if (daftar.length === 0) return 0;
  await db.storage.from(BUCKET_FOTO).remove(daftar.map((f) => f.berkas));
  await db.from("dokumentasi_foto").update({ dihapus_pada: new Date().toISOString() }).in("id", daftar.map((f) => f.id));
  return daftar.length;
}
