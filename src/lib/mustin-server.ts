import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";

export type StatusPoin = "Selesai" | "Belum selesai" | "Diskusi lanjut";
export type PoinTerbuka = {
  id: string; pokok_masalah: string; penyelesaian: string | null; status: StatusPoin;
  tindak_lanjut: string | null; tanggal: string;
};

// Permasalahan yang belum selesai dan belum dibawa ke Mustin berikutnya.
export async function poinTerbuka(): Promise<PoinTerbuka[]> {
  const db = buatClientAdmin();
  const [{ data }, { data: dibawa }] = await Promise.all([
    db.from("mustin_poin").select("id, pokok_masalah, penyelesaian, status, tindak_lanjut, mustin:mustin_id(tanggal)").neq("status", "Selesai"),
    db.from("mustin_poin").select("dibawa_dari_poin_id").not("dibawa_dari_poin_id", "is", null),
  ]);
  const sudah = new Set(((dibawa ?? []) as { dibawa_dari_poin_id: string }[]).map((d) => d.dibawa_dari_poin_id));
  type Baris = Omit<PoinTerbuka, "tanggal"> & { mustin: { tanggal: string } | { tanggal: string }[] | null };
  return ((data ?? []) as unknown as Baris[])
    .filter((p) => !sudah.has(p.id))
    .map((p) => ({ ...p, tanggal: (Array.isArray(p.mustin) ? p.mustin[0]?.tanggal : p.mustin?.tanggal) ?? "" }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

// Mustin yang tersimpan masih bisa diedit selama 1 bulan sejak dibuat.
export function masihBisaDiedit(dibuatPada: string): boolean {
  return Date.now() - new Date(dibuatPada).getTime() <= 31 * 86400000;
}
