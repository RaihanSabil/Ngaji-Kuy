import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";

type Isian = {
  penggunaId: string | null;
  aksi: string;
  objek?: string;
  objekId?: string;
  sebelum?: unknown;
  sesudah?: unknown;
};

// Mencatat tindakan penting ke activity log.
export async function catatLog(isian: Isian) {
  const db = buatClientAdmin();
  await db.from("activity_log").insert({
    pengguna_id: isian.penggunaId,
    aksi: isian.aksi,
    objek: isian.objek ?? null,
    objek_id: isian.objekId ?? null,
    data_sebelum: isian.sebelum ?? null,
    data_sesudah: isian.sesudah ?? null,
  });
}
