"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { BUCKET_KAS } from "@/lib/penyimpanan";

export type HasilKas = { error?: string; sukses?: boolean } | undefined;

const POLA_ID = /^[0-9a-f-]{36}$/i;
const segarkan = () => { revalidatePath("/admin/pengaturan/kas"); revalidatePath("/uang-kas"); };

export async function simpanNominal(_: HasilKas, formData: FormData): Promise<HasilKas> {
  const pelaku = await wajibAdmin();
  const ar = Number(formData.get("kas_AR"));
  const gpn = Number(formData.get("kas_GPN"));
  if (![ar, gpn].every((n) => Number.isInteger(n) && n >= 0 && n <= 10000000)) return { error: "Isi nominal berupa angka bulat (rupiah)." };
  const db = buatClientAdmin();
  const { error } = await db.from("pengaturan").upsert([{ kunci: "kas_AR", nilai: ar }, { kunci: "kas_GPN", nilai: gpn }], { onConflict: "kunci" });
  if (error) return { error: "Nominal belum tersimpan. Coba lagi." };
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengubah nominal kas", objek: "pengaturan", sesudah: { ar, gpn } });
  segarkan();
  return { sukses: true };
}

export async function unggahQris(_: HasilKas, formData: FormData): Promise<HasilKas> {
  const pelaku = await wajibAdmin();
  const berkas = formData.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) return { error: "Pilih gambar QRIS dulu." };
  const ekstensi: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
  const ext = ekstensi[berkas.type];
  if (!ext) return { error: "Format harus PNG, JPG, atau WEBP." };
  if (berkas.size > 3 * 1024 * 1024) return { error: "Ukuran gambar maksimal 3 MB." };

  const db = buatClientAdmin();
  const { data: lama } = await db.from("pengaturan").select("nilai").eq("kunci", "kas_qris").maybeSingle();
  const jalurBaru = `qris-${Date.now()}.${ext}`;
  const { error } = await db.storage.from(BUCKET_KAS).upload(jalurBaru, Buffer.from(await berkas.arrayBuffer()), { contentType: berkas.type });
  if (error) return { error: "Gambar belum terunggah. Coba lagi." };
  await db.from("pengaturan").upsert({ kunci: "kas_qris", nilai: jalurBaru }, { onConflict: "kunci" });
  const jalurLama = (lama as { nilai: unknown } | null)?.nilai;
  if (typeof jalurLama === "string" && jalurLama) await db.storage.from(BUCKET_KAS).remove([jalurLama]);

  await catatLog({ penggunaId: pelaku.id, aksi: "Mengganti gambar QRIS", objek: "pengaturan" });
  segarkan();
  return { sukses: true };
}

function bacaRekening(formData: FormData) {
  const jenis = String(formData.get("jenis") ?? "");
  const nama = String(formData.get("nama") ?? "").trim();
  const nomor = String(formData.get("nomor") ?? "").trim();
  const atas = String(formData.get("atas_nama") ?? "").trim();
  const urutan = Number(formData.get("urutan")) || 0;
  const sah = (jenis === "Bank" || jenis === "E-wallet") && nama && nomor && atas;
  return { sah, nilai: { jenis, nama, nomor, atas_nama: atas, urutan, aktif: formData.get("aktif") !== "tidak" } };
}

export async function tambahRekening(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const r = bacaRekening(formData);
  if (!r.sah) return;
  const db = buatClientAdmin();
  await db.from("kas_rekening").insert(r.nilai);
  await catatLog({ penggunaId: pelaku.id, aksi: "Menambah rekening kas", objek: "kas_rekening", sesudah: { nama: r.nilai.nama } });
  segarkan();
  redirect("/admin/pengaturan/kas");
}

export async function ubahRekening(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  const r = bacaRekening(formData);
  if (!POLA_ID.test(id) || !r.sah) return;
  const db = buatClientAdmin();
  await db.from("kas_rekening").update(r.nilai).eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengubah rekening kas", objek: "kas_rekening", objekId: id, sesudah: { nama: r.nilai.nama } });
  segarkan();
  redirect("/admin/pengaturan/kas");
}

export async function hapusRekening(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  if (!POLA_ID.test(id)) return;
  const db = buatClientAdmin();
  await db.from("kas_rekening").delete().eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Menghapus rekening kas", objek: "kas_rekening", objekId: id });
  segarkan();
  redirect("/admin/pengaturan/kas");
}
