"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibAdmin, wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { BUCKET_FOTO, MAKS_FOTO } from "@/lib/penyimpanan";

export type HasilDok = { error?: string; sukses?: boolean } | undefined;
export type Tiket = { path: string; token: string };
export type HasilTiket = { error?: string; tiket?: Tiket[] };

const POLA_ID = /^[0-9a-f-]{36}$/i;
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

function bacaForm(formData: FormData) {
  const judul = String(formData.get("judul") ?? "").trim();
  const tgl = String(formData.get("tanggal_kegiatan") ?? "");
  return {
    judul,
    tanggal: POLA_TANGGAL.test(tgl) ? tgl : null,
    tampilkan: formData.get("tampilkan_tanggal") === "on",
  };
}

export async function buatDokumentasi(_: HasilDok, formData: FormData): Promise<HasilDok> {
  const pelaku = await wajibLogin();
  const f = bacaForm(formData);
  if (!f.judul) return { error: "Isi judul kegiatan." };
  const db = buatClientAdmin();
  const { data, error } = await db
    .from("dokumentasi")
    .insert({ judul: f.judul, tanggal_kegiatan: f.tanggal, tampilkan_tanggal: f.tampilkan && Boolean(f.tanggal), dibuat_oleh: pelaku.id })
    .select("id")
    .single();
  if (error || !data) return { error: "Kegiatan belum tersimpan. Coba lagi." };
  const id = (data as { id: string }).id;
  await catatLog({ penggunaId: pelaku.id, aksi: "Menambah dokumentasi", objek: "dokumentasi", objekId: id, sesudah: { judul: f.judul } });
  revalidatePath("/pengurus/dokumentasi");
  redirect(`/pengurus/dokumentasi/${id}`);
}

export async function ubahDokumentasi(_: HasilDok, formData: FormData): Promise<HasilDok> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  const f = bacaForm(formData);
  if (!POLA_ID.test(id)) return { error: "Kegiatan tidak ditemukan." };
  if (!f.judul) return { error: "Isi judul kegiatan." };
  const db = buatClientAdmin();
  const { error } = await db.from("dokumentasi").update({ judul: f.judul, tanggal_kegiatan: f.tanggal, tampilkan_tanggal: f.tampilkan && Boolean(f.tanggal) }).eq("id", id);
  if (error) return { error: "Perubahan belum tersimpan. Coba lagi." };
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengubah dokumentasi", objek: "dokumentasi", objekId: id, sesudah: { judul: f.judul } });
  revalidatePath(`/pengurus/dokumentasi/${id}`);
  revalidatePath("/pengurus/dokumentasi");
  return { sukses: true };
}

// Langkah 1 unggah: server membuat tiket unggah. Foto lalu dikirim browser langsung ke penyimpanan.
export async function siapkanUnggah(dokId: string, jumlah: number): Promise<HasilTiket> {
  await wajibLogin();
  if (!POLA_ID.test(dokId) || !Number.isInteger(jumlah) || jumlah < 1) return { error: "Permintaan tidak valid." };
  const db = buatClientAdmin();
  const { count } = await db.from("dokumentasi_foto").select("id", { count: "exact", head: true }).eq("dokumentasi_id", dokId).is("dihapus_pada", null);
  if ((count ?? 0) + jumlah > MAKS_FOTO) return { error: `Maksimal ${MAKS_FOTO} foto per kegiatan.` };

  const tiket: Tiket[] = [];
  for (let i = 0; i < jumlah; i++) {
    const path = `${dokId}/${randomUUID()}.jpg`;
    const { data, error } = await db.storage.from(BUCKET_FOTO).createSignedUploadUrl(path);
    if (error || !data) return { error: "Tiket unggah belum bisa dibuat. Coba lagi." };
    tiket.push({ path, token: data.token });
  }
  return { tiket };
}

// Langkah 3 unggah: mencatat foto yang sudah terunggah.
export async function catatFoto(dokId: string, daftar: { path: string; ukuran: number }[]): Promise<HasilDok> {
  const pelaku = await wajibLogin();
  if (!POLA_ID.test(dokId) || daftar.length === 0) return { error: "Permintaan tidak valid." };
  if (daftar.some((f) => !f.path.startsWith(`${dokId}/`) || !f.path.endsWith(".jpg"))) return { error: "Jalur foto tidak valid." };
  const db = buatClientAdmin();
  const { error } = await db.from("dokumentasi_foto").insert(daftar.map((f) => ({ dokumentasi_id: dokId, berkas: f.path, ukuran: Math.round(f.ukuran) })));
  if (error) return { error: "Foto terunggah tetapi belum tercatat. Coba lagi." };
  await catatLog({ penggunaId: pelaku.id, aksi: "Menambah foto dokumentasi", objek: "dokumentasi", objekId: dokId, sesudah: { jumlah: daftar.length } });
  revalidatePath(`/pengurus/dokumentasi/${dokId}`);
  revalidatePath("/pengurus/dokumentasi");
  return { sukses: true };
}

export async function hapusFoto(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  if (!POLA_ID.test(id)) return;
  const db = buatClientAdmin();
  const { data } = await db.from("dokumentasi_foto").select("berkas, dokumentasi_id").eq("id", id).maybeSingle();
  const foto = data as { berkas: string; dokumentasi_id: string } | null;
  if (!foto) return;
  await db.storage.from(BUCKET_FOTO).remove([foto.berkas]);
  await db.from("dokumentasi_foto").update({ dihapus_pada: new Date().toISOString() }).eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Menghapus foto dokumentasi", objek: "dokumentasi", objekId: foto.dokumentasi_id });
  revalidatePath(`/pengurus/dokumentasi/${foto.dokumentasi_id}`);
  revalidatePath("/pengurus/dokumentasi");
}

// Khusus Admin: menghapus kegiatan beserta semua fotonya.
export async function hapusDokumentasi(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  if (!POLA_ID.test(id)) return;
  const db = buatClientAdmin();
  const { data } = await db.from("dokumentasi_foto").select("berkas").eq("dokumentasi_id", id).is("dihapus_pada", null);
  const jalur = ((data ?? []) as { berkas: string }[]).map((f) => f.berkas);
  if (jalur.length) await db.storage.from(BUCKET_FOTO).remove(jalur);
  await db.from("dokumentasi").delete().eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Menghapus dokumentasi permanen", objek: "dokumentasi", objekId: id });
  revalidatePath("/pengurus/dokumentasi");
  redirect("/pengurus/dokumentasi");
}
