import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";

const JENDELA_MS = 15 * 60 * 1000; // percobaan gagal dihitung dalam jendela 15 menit
const KUNCI_MS = 15 * 60 * 1000; // lama penguncian
export const BATAS = { pengguna: 5, ip: 20 };

type Baris = { kunci: string; gagal: number; terkunci_sampai: string | null; diubah_pada: string };

// Mengembalikan sisa menit penguncian (0 jika tidak terkunci).
export async function sisaKunci(kunci: string[]): Promise<number> {
  const db = buatClientAdmin();
  const { data } = await db.from("percobaan_login").select("kunci, terkunci_sampai").in("kunci", kunci);
  const sekarang = Date.now();
  let terlama = 0;
  for (const b of (data ?? []) as Pick<Baris, "kunci" | "terkunci_sampai">[]) {
    if (!b.terkunci_sampai) continue;
    terlama = Math.max(terlama, new Date(b.terkunci_sampai).getTime() - sekarang);
  }
  return terlama > 0 ? Math.ceil(terlama / 60000) : 0;
}

export async function catatGagal(daftar: { kunci: string; batas: number }[]): Promise<void> {
  const db = buatClientAdmin();
  const { data } = await db.from("percobaan_login").select("kunci, gagal, terkunci_sampai, diubah_pada").in("kunci", daftar.map((d) => d.kunci));
  const ada = new Map(((data ?? []) as Baris[]).map((b) => [b.kunci, b]));
  const sekarang = Date.now();
  const baris = daftar.map(({ kunci, batas }) => {
    const lama = ada.get(kunci);
    const segar = lama && sekarang - new Date(lama.diubah_pada).getTime() <= JENDELA_MS;
    const gagal = (segar ? lama.gagal : 0) + 1;
    const kunciSampai = gagal >= batas ? new Date(sekarang + KUNCI_MS).toISOString() : null;
    return { kunci, gagal: kunciSampai ? 0 : gagal, terkunci_sampai: kunciSampai, diubah_pada: new Date(sekarang).toISOString() };
  });
  await db.from("percobaan_login").upsert(baris, { onConflict: "kunci" });
}

export async function bersihkanGagal(kunci: string): Promise<void> {
  const db = buatClientAdmin();
  await db.from("percobaan_login").delete().eq("kunci", kunci);
}
