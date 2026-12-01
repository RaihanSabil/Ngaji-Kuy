import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";
import type { BarisMateri, JenisMateri } from "@/lib/materi";

export type Kelompok = { id: number; nama: string };

export async function pilihKelompok(nama?: string): Promise<{ daftar: Kelompok[]; dipilih: Kelompok }> {
  const db = buatClientAdmin();
  const { data } = await db.from("kelompok").select("id, nama").order("id");
  const daftar = (data ?? []) as Kelompok[];
  const dipilih = daftar.find((k) => k.nama === nama) ?? daftar.find((k) => k.nama === "AR-GPN") ?? daftar[0];
  return { daftar, dipilih };
}

// Materi terakhir per jenis untuk sebuah kelompok, sebelum tanggal tertentu (patokan saat mengisi materi).
export async function materiTerakhir(kelompokId: number, sebelumTanggal?: string): Promise<Partial<Record<JenisMateri, BarisMateri & { tanggal: string }>>> {
  const db = buatClientAdmin();
  let kueri = db.from("sesi").select("id, tanggal").eq("kelompok_id", kelompokId).neq("status", "dibatalkan").order("tanggal", { ascending: false }).limit(12);
  if (sebelumTanggal) kueri = kueri.lt("tanggal", sebelumTanggal);
  const { data: sesi } = await kueri;
  const daftarSesi = (sesi ?? []) as { id: string; tanggal: string }[];
  if (daftarSesi.length === 0) return {};

  const { data } = await db
    .from("materi_sesi")
    .select("sesi_id, jenis, judul_atau_bagian, halaman, materi_penunjang")
    .in("sesi_id", daftarSesi.map((s) => s.id));
  const baris = (data ?? []) as (BarisMateri & { sesi_id: string })[];

  const hasil: Partial<Record<JenisMateri, BarisMateri & { tanggal: string }>> = {};
  for (const s of daftarSesi) {
    for (const b of baris.filter((x) => x.sesi_id === s.id)) {
      if (!hasil[b.jenis]) hasil[b.jenis] = { ...b, tanggal: s.tanggal };
    }
  }
  return hasil;
}
