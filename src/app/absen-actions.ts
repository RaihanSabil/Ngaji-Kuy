"use server";

import { buatClientAdmin } from "@/lib/supabase/admin";
import { KOLOM_SESI, terbukaSekarang, type Sesi } from "@/lib/sesi";
import { sasaranSesi } from "@/lib/sesi-server";

export type HasilAbsen = { error?: string; sukses?: boolean; sudahAbsen?: boolean; nama?: string } | undefined;

// Dipakai halaman absensi peserta (tanpa login). Semua pemeriksaan dilakukan di server.
export async function kirimAbsen(_: HasilAbsen, formData: FormData): Promise<HasilAbsen> {
  const sesiId = String(formData.get("sesi_id") ?? "");
  const pesertaId = String(formData.get("peserta_id") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!pesertaId) return { error: "Pilih namamu dulu." };
  if (!["Hadir", "Izin", "Sakit"].includes(status)) return { error: "Pilih keterangan kehadiran." };

  const db = buatClientAdmin();
  const { data } = await db.from("sesi").select(KOLOM_SESI).eq("id", sesiId).maybeSingle();
  const sesi = data as unknown as Sesi | null;
  if (!sesi || !terbukaSekarang(sesi)) return { error: "Absensi sudah ditutup atau belum dibuka." };

  const sasaran = await sasaranSesi(sesi);
  const peserta = sasaran.find((p) => p.id === pesertaId);
  if (!peserta) return { error: "Namamu tidak ada di daftar sesi ini." };

  const { error } = await db.from("absensi").insert({ sesi_id: sesiId, peserta_id: pesertaId, status });
  if (error) {
    if (error.code === "23505") return { sudahAbsen: true, nama: peserta.nama_lengkap };
    return { error: "Absensi belum tersimpan. Coba lagi." };
  }
  return { sukses: true, nama: peserta.nama_lengkap };
}
