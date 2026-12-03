"use server";

import { revalidatePath } from "next/cache";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";

export type HasilAtur = { error?: string; sukses?: boolean } | undefined;

export async function simpanAmbang(_: HasilAtur, formData: FormData): Promise<HasilAtur> {
  const pelaku = await wajibAdmin();
  const nilai = Number(formData.get("ambang_baik"));
  if (!Number.isInteger(nilai) || nilai < 1 || nilai > 10) return { error: "Isi angka bulat antara 1 dan 10." };
  const db = buatClientAdmin();
  const { error } = await db.from("pengaturan").upsert({ kunci: "ambang_baik", nilai }, { onConflict: "kunci" });
  if (error) return { error: "Pengaturan belum tersimpan. Coba lagi." };
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengubah ambang kriteria", objek: "pengaturan", sesudah: { ambang_baik: nilai } });
  revalidatePath("/admin/pengaturan");
  return { sukses: true };
}
