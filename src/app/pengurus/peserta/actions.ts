"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibAdmin, wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { bacaJenisKelamin, bacaTanggal } from "@/lib/peserta";
import { hariIniWIB } from "@/lib/waktu";

export type HasilPeserta = { error?: string; sukses?: boolean; jumlah?: number } | undefined;

function bacaForm(formData: FormData) {
  const nama = String(formData.get("nama_lengkap") ?? "").trim().replace(/\s+/g, " ");
  const jk = bacaJenisKelamin(formData.get("jenis_kelamin"));
  const tgl = bacaTanggal(formData.get("tanggal_lahir"));
  const ortu = String(formData.get("nama_orang_tua") ?? "").trim();
  const kategoriId = Number(formData.get("kategori_id"));
  let error: string | undefined;
  if (!nama) error = "Isi nama lengkap.";
  else if (!jk) error = "Pilih jenis kelamin.";
  else if (!tgl.ok) error = "Tanggal lahir tidak valid.";
  return { nama, jk, tanggalLahir: tgl.ok ? tgl.nilai : null, ortu, kategoriId, error };
}

export async function tambahPeserta(_: HasilPeserta, formData: FormData): Promise<HasilPeserta> {
  const pelaku = await wajibLogin();
  const f = bacaForm(formData);
  if (f.error) return { error: f.error };
  if (!Number.isInteger(f.kategoriId) || f.kategoriId <= 0) return { error: "Pilih kategori." };

  const db = buatClientAdmin();
  const { data, error } = await db
    .from("peserta")
    .insert({
      nama_lengkap: f.nama,
      jenis_kelamin: f.jk,
      tanggal_lahir: f.tanggalLahir,
      nama_orang_tua: f.ortu || null,
      kategori_id: f.kategoriId,
    })
    .select("id")
    .single();
  if (error || !data) {
    return { error: error?.code === "23505" ? "Nama itu sudah terdaftar." : "Peserta belum tersimpan. Coba lagi." };
  }
  const id = (data as { id: string }).id;

  await db.from("riwayat_kategori").insert({
    peserta_id: id,
    kategori_id: f.kategoriId,
    tanggal_berlaku: hariIniWIB(),
    catatan: "Peserta baru",
    dibuat_oleh: pelaku.id,
  });
  await catatLog({ penggunaId: pelaku.id, aksi: "Menambah peserta", objek: "peserta", objekId: id, sesudah: { nama: f.nama } });
  revalidatePath("/pengurus/peserta");
  redirect("/pengurus/peserta");
}

export async function ubahPeserta(_: HasilPeserta, formData: FormData): Promise<HasilPeserta> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  const f = bacaForm(formData);
  if (!id) return { error: "Peserta tidak ditemukan." };
  if (f.error) return { error: f.error };

  const db = buatClientAdmin();
  const { data: sebelum } = await db
    .from("peserta")
    .select("nama_lengkap, jenis_kelamin, tanggal_lahir, nama_orang_tua")
    .eq("id", id)
    .single();

  const { error } = await db
    .from("peserta")
    .update({
      nama_lengkap: f.nama,
      jenis_kelamin: f.jk,
      tanggal_lahir: f.tanggalLahir,
      nama_orang_tua: f.ortu || null,
      diubah_pada: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    return { error: error.code === "23505" ? "Nama itu sudah dipakai peserta lain." : "Perubahan belum tersimpan. Coba lagi." };
  }

  await catatLog({
    penggunaId: pelaku.id,
    aksi: "Mengubah peserta",
    objek: "peserta",
    objekId: id,
    sebelum,
    sesudah: { nama_lengkap: f.nama, jenis_kelamin: f.jk, tanggal_lahir: f.tanggalLahir, nama_orang_tua: f.ortu || null },
  });
  revalidatePath("/pengurus/peserta");
  redirect("/pengurus/peserta");
}

export async function ubahStatusPeserta(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  const aktifBaru = String(formData.get("aktif_baru") ?? "") === "true";
  if (!id) return;

  const db = buatClientAdmin();
  await db
    .from("peserta")
    .update({
      status: aktifBaru ? "aktif" : "nonaktif",
      tanggal_nonaktif: aktifBaru ? null : hariIniWIB(),
      diubah_pada: new Date().toISOString(),
    })
    .eq("id", id);
  await catatLog({
    penggunaId: pelaku.id,
    aksi: aktifBaru ? "Mengaktifkan peserta" : "Menonaktifkan peserta",
    objek: "peserta",
    objekId: id,
  });
  revalidatePath("/pengurus/peserta");
  redirect("/pengurus/peserta");
}

export async function pindahKategori(_: HasilPeserta, formData: FormData): Promise<HasilPeserta> {
  const pelaku = await wajibLogin();
  const ids = formData.getAll("peserta_id").map(String).filter(Boolean);
  const kategoriId = Number(formData.get("kategori_id"));
  const tanggal = bacaTanggal(formData.get("tanggal_berlaku"));
  const catatan = String(formData.get("catatan") ?? "").trim();

  if (ids.length === 0) return { error: "Pilih minimal satu peserta." };
  if (!Number.isInteger(kategoriId) || kategoriId <= 0) return { error: "Pilih kategori tujuan." };
  if (!tanggal.ok || !tanggal.nilai) return { error: "Isi tanggal berlaku yang valid." };
  if (tanggal.nilai > hariIniWIB()) return { error: "Tanggal berlaku tidak boleh di masa depan." };

  const db = buatClientAdmin();
  const { error } = await db.from("peserta").update({ kategori_id: kategoriId, diubah_pada: new Date().toISOString() }).in("id", ids);
  if (error) return { error: "Perpindahan belum tersimpan. Coba lagi." };

  await db.from("riwayat_kategori").insert(
    ids.map((id) => ({
      peserta_id: id,
      kategori_id: kategoriId,
      tanggal_berlaku: tanggal.nilai,
      catatan: catatan || null,
      dibuat_oleh: pelaku.id,
    })),
  );
  await catatLog({
    penggunaId: pelaku.id,
    aksi: "Pindah kategori",
    objek: "peserta",
    sesudah: { jumlah: ids.length, kategori_id: kategoriId, tanggal_berlaku: tanggal.nilai },
  });
  revalidatePath("/pengurus/peserta");
  return { sukses: true, jumlah: ids.length };
}

// Hanya Admin. Menghapus peserta beserta riwayat kategori (dan nanti riwayat absensinya).
export async function hapusPeserta(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const db = buatClientAdmin();
  const { data } = await db.from("peserta").select("nama_lengkap").eq("id", id).maybeSingle();
  const nama = (data as { nama_lengkap: string } | null)?.nama_lengkap;
  await db.from("peserta").delete().eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Menghapus peserta permanen", objek: "peserta", objekId: id, sebelum: { nama } });
  revalidatePath("/pengurus/peserta");
  redirect("/pengurus/peserta");
}
