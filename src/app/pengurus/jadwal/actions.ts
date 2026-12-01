"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { sasaranSesi, ambilSesi } from "@/lib/sesi-server";
import { sekarangWIB } from "@/lib/sesi";

export type HasilJadwal =
  | { error?: string; sukses?: boolean; dibuat?: number; dilewati?: number; tersimpan?: number }
  | undefined;

const POLA_JAM = /^\d{2}:\d{2}$/;
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const STATUS_ABSEN = ["Hadir", "Izin", "Sakit", "Alfa"];

function segarkan() {
  revalidatePath("/pengurus");
  revalidatePath("/pengurus/jadwal");
}

export async function buatJadwalRutin(_: HasilJadwal, formData: FormData): Promise<HasilJadwal> {
  const pelaku = await wajibLogin();
  const kelompokId = Number(formData.get("kelompok_id"));
  const hari = Number(formData.get("hari"));
  const jamBuka = String(formData.get("jam_buka") ?? "");
  const jamTutup = String(formData.get("jam_tutup") ?? "");
  const mulai = String(formData.get("mulai") ?? "");
  const sampai = String(formData.get("sampai") ?? "");

  if (!Number.isInteger(kelompokId) || kelompokId <= 0) return { error: "Pilih kelompok." };
  if (!Number.isInteger(hari) || hari < 0 || hari > 6) return { error: "Pilih hari pengajian." };
  if (!POLA_JAM.test(jamBuka) || !POLA_JAM.test(jamTutup)) return { error: "Isi jam buka dan jam tutup." };
  if (!POLA_TANGGAL.test(mulai) || !POLA_TANGGAL.test(sampai)) return { error: "Isi tanggal mulai dan sampai." };
  if (sampai < mulai) return { error: "Tanggal sampai harus setelah tanggal mulai." };

  const tanggal: string[] = [];
  const awal = new Date(`${mulai}T00:00:00Z`);
  const akhir = new Date(`${sampai}T00:00:00Z`);
  if ((akhir.getTime() - awal.getTime()) / 86400000 > 400) return { error: "Rentang maksimal sekitar 13 bulan." };
  for (let d = awal; d <= akhir; d = new Date(d.getTime() + 86400000)) {
    if (d.getUTCDay() === hari) tanggal.push(d.toISOString().slice(0, 10));
  }
  if (tanggal.length === 0) return { error: "Tidak ada tanggal dengan hari itu pada rentang tersebut." };

  const db = buatClientAdmin();
  const { data: ada } = await db
    .from("sesi")
    .select("tanggal")
    .eq("jenis", "rutin")
    .eq("kelompok_id", kelompokId)
    .gte("tanggal", mulai)
    .lte("tanggal", sampai);
  const sudah = new Set(((ada ?? []) as { tanggal: string }[]).map((s) => s.tanggal));
  const baru = tanggal.filter((t) => !sudah.has(t));
  if (baru.length === 0) return { error: "Semua tanggal itu sudah punya sesi.", dilewati: tanggal.length };

  const { error } = await db.from("sesi").insert(
    baru.map((t) => ({ kelompok_id: kelompokId, jenis: "rutin", tanggal: t, jam_buka: jamBuka, jam_tutup: jamTutup, dibuat_oleh: pelaku.id })),
  );
  if (error) return { error: "Jadwal belum tersimpan. Coba lagi." };

  await catatLog({ penggunaId: pelaku.id, aksi: "Membuat jadwal rutin", objek: "sesi", sesudah: { kelompokId, jumlah: baru.length, mulai, sampai } });
  segarkan();
  return { sukses: true, dibuat: baru.length, dilewati: tanggal.length - baru.length };
}

export async function buatEvent(_: HasilJadwal, formData: FormData): Promise<HasilJadwal> {
  const pelaku = await wajibLogin();
  const judul = String(formData.get("judul") ?? "").trim();
  const tanggal = String(formData.get("tanggal") ?? "");
  const jamBuka = String(formData.get("jam_buka") ?? "");
  const jamTutup = String(formData.get("jam_tutup") ?? "");
  const pesertaIds = formData.getAll("peserta_id").map(String).filter(Boolean);

  if (!judul) return { error: "Isi judul atau topik event." };
  if (!POLA_TANGGAL.test(tanggal)) return { error: "Isi tanggal event." };
  if (tanggal < sekarangWIB().tanggal) return { error: "Tanggal event tidak boleh sudah lewat." };
  if (!POLA_JAM.test(jamBuka) || !POLA_JAM.test(jamTutup)) return { error: "Isi jam buka dan jam tutup." };
  if (pesertaIds.length === 0) return { error: "Pilih minimal satu peserta sasaran." };

  const db = buatClientAdmin();
  const { data, error } = await db
    .from("sesi")
    .insert({ kelompok_id: null, jenis: "event", judul, tanggal, jam_buka: jamBuka, jam_tutup: jamTutup, dibuat_oleh: pelaku.id })
    .select("id")
    .single();
  if (error || !data) return { error: "Event belum tersimpan. Coba lagi." };
  const id = (data as { id: string }).id;

  const { error: errSasaran } = await db.from("peserta_sesi").insert(pesertaIds.map((p) => ({ sesi_id: id, peserta_id: p })));
  if (errSasaran) {
    await db.from("sesi").delete().eq("id", id);
    return { error: "Peserta sasaran belum tersimpan. Coba lagi." };
  }

  await catatLog({ penggunaId: pelaku.id, aksi: "Membuat event", objek: "sesi", objekId: id, sesudah: { judul, tanggal, sasaran: pesertaIds.length } });
  segarkan();
  redirect(`/pengurus/jadwal/${id}`);
}

export async function bukaSesi(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = buatClientAdmin();
  await db.from("sesi").update({ status: "dibuka" }).eq("id", id).eq("status", "terjadwal");
  await catatLog({ penggunaId: pelaku.id, aksi: "Membuka absensi", objek: "sesi", objekId: id });
  segarkan();
  revalidatePath(`/pengurus/jadwal/${id}`);
}

export async function tutupSesiManual(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = buatClientAdmin();
  const { data } = await db.rpc("tutup_sesi", { p_sesi: id, p_otomatis: false, p_oleh: pelaku.id });
  await catatLog({ penggunaId: pelaku.id, aksi: "Menutup absensi", objek: "sesi", objekId: id, sesudah: { alfa: data } });
  segarkan();
  revalidatePath(`/pengurus/jadwal/${id}`);
}

export async function batalkanSesi(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const db = buatClientAdmin();
  await db.from("sesi").update({ status: "dibatalkan" }).eq("id", id).in("status", ["terjadwal", "dibuka"]);
  await catatLog({ penggunaId: pelaku.id, aksi: "Membatalkan sesi", objek: "sesi", objekId: id });
  segarkan();
  revalidatePath(`/pengurus/jadwal/${id}`);
}

export async function ubahJamSesi(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("id") ?? "");
  const jamBuka = String(formData.get("jam_buka") ?? "");
  const jamTutup = String(formData.get("jam_tutup") ?? "");
  if (!id || !POLA_JAM.test(jamBuka) || !POLA_JAM.test(jamTutup)) return;
  const db = buatClientAdmin();
  await db.from("sesi").update({ jam_buka: jamBuka, jam_tutup: jamTutup }).eq("id", id).in("status", ["terjadwal", "dibuka"]);
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengubah jam sesi", objek: "sesi", objekId: id, sesudah: { jamBuka, jamTutup } });
  revalidatePath(`/pengurus/jadwal/${id}`);
}

export async function koreksiAbsensi(formData: FormData): Promise<void> {
  const pelaku = await wajibLogin();
  const id = String(formData.get("absensi_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !STATUS_ABSEN.includes(status)) return;
  const db = buatClientAdmin();
  const { data: lama } = await db.from("absensi").select("sesi_id, status").eq("id", id).maybeSingle();
  const sebelum = lama as { sesi_id: string; status: string } | null;
  if (!sebelum || sebelum.status === status) return;
  await db.from("absensi").update({ status, dicatat_oleh: pelaku.id, diubah_pada: new Date().toISOString() }).eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Koreksi absensi", objek: "absensi", objekId: id, sebelum: { status: sebelum.status }, sesudah: { status } });
  revalidatePath(`/pengurus/jadwal/${sebelum.sesi_id}`);
  revalidatePath("/pengurus");
}

export async function simpanAbsensiMassal(_: HasilJadwal, formData: FormData): Promise<HasilJadwal> {
  const pelaku = await wajibLogin();
  const sesiId = String(formData.get("sesi_id") ?? "");
  const terpilih = formData.getAll("peserta_id").map(String).filter(Boolean);
  if (!sesiId) return { error: "Sesi tidak ditemukan." };
  if (terpilih.length === 0) return { error: "Centang minimal satu peserta." };

  const sesi = await ambilSesi(sesiId);
  if (!sesi) return { error: "Sesi tidak ditemukan." };
  if (sesi.status === "dibatalkan") return { error: "Sesi ini dibatalkan." };

  const sasaran = new Set((await sasaranSesi(sesi)).map((p) => p.id));
  const db = buatClientAdmin();
  const { data: ada } = await db.from("absensi").select("peserta_id, status").eq("sesi_id", sesiId).in("peserta_id", terpilih);
  const terkunci = new Set(((ada ?? []) as { peserta_id: string; status: string }[]).filter((a) => a.status !== "Alfa").map((a) => a.peserta_id));

  const sekarang = new Date().toISOString();
  const baris = terpilih
    .filter((id) => sasaran.has(id) && !terkunci.has(id))
    .map((id) => ({
      sesi_id: sesiId,
      peserta_id: id,
      status: STATUS_ABSEN.includes(String(formData.get(`status_${id}`))) ? String(formData.get(`status_${id}`)) : "Hadir",
      dicatat_oleh: pelaku.id,
      dicatat_pada: sekarang,
      diubah_pada: sekarang,
    }));
  if (baris.length === 0) return { error: "Semua yang dicentang sudah absen atau bukan peserta sasaran." };

  const { error } = await db.from("absensi").upsert(baris, { onConflict: "sesi_id,peserta_id" });
  if (error) return { error: "Absensi belum tersimpan. Coba lagi." };

  await catatLog({ penggunaId: pelaku.id, aksi: "Absensi massal", objek: "sesi", objekId: sesiId, sesudah: { jumlah: baris.length } });
  segarkan();
  revalidatePath(`/pengurus/jadwal/${sesiId}`);
  return { sukses: true, tersimpan: baris.length, dilewati: terpilih.length - baris.length };
}
