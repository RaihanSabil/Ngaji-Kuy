"use server";

import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { JENIS_MATERI, type JenisMateri } from "@/lib/materi";

export type HasilMateri = { error?: string; sukses?: boolean } | undefined;

const teks = (v: FormDataEntryValue | null) => String(v ?? "").trim();

export async function simpanMateri(_: HasilMateri, formData: FormData): Promise<HasilMateri> {
  const pelaku = await wajibLogin();
  const sesiId = teks(formData.get("sesi_id"));
  const dipilih = formData.getAll("jenis").map(String).filter((j): j is JenisMateri => (JENIS_MATERI as string[]).includes(j));
  if (!sesiId) return { error: "Sesi tidak ditemukan." };
  if (dipilih.length === 0) return { error: "Pilih minimal satu jenis materi." };

  const db = buatClientAdmin();
  const { data: sesi } = await db.from("sesi").select("id, status").eq("id", sesiId).maybeSingle();
  const barisSesi = sesi as { id: string; status: string } | null;
  if (!barisSesi) return { error: "Sesi tidak ditemukan." };
  if (barisSesi.status === "dibatalkan") return { error: "Sesi ini dibatalkan." };

  const sekarang = new Date().toISOString();
  const baris = [];
  for (const j of dipilih) {
    const bagian = teks(formData.get(`bagian_${j}`));
    if (!bagian) return { error: "Isi surah, bab, atau judul untuk setiap materi yang dipilih." };
    const adaPenunjang = j !== "Lainnya" && formData.get(`ada_penunjang_${j}`) === "on";
    baris.push({
      sesi_id: sesiId,
      jenis: j,
      judul_atau_bagian: bagian,
      halaman: teks(formData.get(`halaman_${j}`)) || null,
      materi_penunjang: adaPenunjang ? teks(formData.get(`penunjang_${j}`)) || null : null,
      diisi_oleh: pelaku.id,
      diubah_pada: sekarang,
    });
  }

  const { error } = await db.from("materi_sesi").upsert(baris, { onConflict: "sesi_id,jenis" });
  if (error) return { error: "Materi belum tersimpan. Coba lagi." };
  await db.from("materi_sesi").delete().eq("sesi_id", sesiId).not("jenis", "in", `(${dipilih.join(",")})`);

  await catatLog({ penggunaId: pelaku.id, aksi: "Menyimpan materi sesi", objek: "sesi", objekId: sesiId, sesudah: { jenis: dipilih } });
  revalidatePath("/pengurus/materi");
  revalidatePath("/");
  return { sukses: true };
}

export async function simpanTarget(_: HasilMateri, formData: FormData): Promise<HasilMateri> {
  const pelaku = await wajibLogin();
  const kelompokId = Number(formData.get("kelompok_id"));
  const periode = teks(formData.get("periode"));
  if (!Number.isInteger(kelompokId) || kelompokId <= 0) return { error: "Kelompok tidak valid." };
  if (!periode || periode.length > 60) return { error: "Isi periode (misalnya Semester 1 2026/2027)." };

  const db = buatClientAdmin();
  for (const jenis of ["Quran", "Hadist"] as const) {
    const isi = teks(formData.get(`target_${jenis}`));
    if (isi) {
      const { error } = await db.from("target_materi").upsert(
        { kelompok_id: kelompokId, periode, jenis, isi_target: isi, diubah_oleh: pelaku.id, diubah_pada: new Date().toISOString() },
        { onConflict: "kelompok_id,periode,jenis" },
      );
      if (error) return { error: "Target belum tersimpan. Coba lagi." };
    } else {
      await db.from("target_materi").delete().eq("kelompok_id", kelompokId).eq("periode", periode).eq("jenis", jenis);
    }
  }
  await catatLog({ penggunaId: pelaku.id, aksi: "Menyimpan target materi", objek: "target_materi", sesudah: { kelompokId, periode } });
  revalidatePath("/pengurus/materi/target");
  revalidatePath("/pengurus/materi/riwayat");
  return { sukses: true };
}

export async function simpanCatatan(_: HasilMateri, formData: FormData): Promise<HasilMateri> {
  const pelaku = await wajibLogin();
  const kelompokId = Number(formData.get("kelompok_id"));
  const bulan = teks(formData.get("bulan"));
  const isi = teks(formData.get("isi_catatan"));
  if (!Number.isInteger(kelompokId) || kelompokId <= 0) return { error: "Kelompok tidak valid." };
  if (!/^\d{4}-\d{2}$/.test(bulan)) return { error: "Pilih bulan." };

  const db = buatClientAdmin();
  if (!isi) {
    await db.from("catatan_materi").delete().eq("kelompok_id", kelompokId).eq("bulan", `${bulan}-01`);
  } else {
    const { error } = await db.from("catatan_materi").upsert(
      { kelompok_id: kelompokId, bulan: `${bulan}-01`, isi_catatan: isi, diubah_oleh: pelaku.id, diubah_pada: new Date().toISOString() },
      { onConflict: "kelompok_id,bulan" },
    );
    if (error) return { error: "Catatan belum tersimpan. Coba lagi." };
  }
  await catatLog({ penggunaId: pelaku.id, aksi: "Menyimpan catatan materi", objek: "catatan_materi", sesudah: { kelompokId, bulan } });
  revalidatePath("/pengurus/materi/catatan");
  return { sukses: true };
}
