import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { KOLOM_SESI, lewatBatas, sekarangWIB, type SasaranPeserta, type Sesi } from "@/lib/sesi";

type DasarSesi = Pick<Sesi, "id" | "jenis" | "kelompok_id" | "tanggal">;

// Daftar peserta yang menjadi sasaran sebuah sesi.
export async function sasaranSesi(s: DasarSesi): Promise<SasaranPeserta[]> {
  const db = buatClientAdmin();
  if (s.jenis === "rutin" && s.kelompok_id) {
    const { data } = await db.rpc("peserta_sasaran_rutin", { p_kelompok: s.kelompok_id, p_tanggal: s.tanggal });
    return ((data ?? []) as SasaranPeserta[]).slice().sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap, "id"));
  }
  const { data } = await db
    .from("peserta_sesi")
    .select("peserta:peserta_id(id, nama_lengkap, jenis_kelamin, kategori:kategori_id(nama))")
    .eq("sesi_id", s.id);
  type Baris = {
    peserta: { id: string; nama_lengkap: string; jenis_kelamin: string; kategori: { nama: string } | { nama: string }[] | null } | null;
  };
  return ((data ?? []) as unknown as Baris[])
    .flatMap((b) => (b.peserta ? [b.peserta] : []))
    .map((p) => ({
      id: p.id,
      nama_lengkap: p.nama_lengkap,
      jenis_kelamin: p.jenis_kelamin,
      kategori: (Array.isArray(p.kategori) ? p.kategori[0]?.nama : p.kategori?.nama) ?? "",
    }))
    .sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap, "id"));
}

// Menutup sesi yang sudah lewat batas dispensasi (24.00). Aman dipanggil berulang.
// Sesi yang tidak pernah dibuka dan tanpa satu pun absensi dibiarkan (kemungkinan tidak berlangsung).
export async function tutupSesiLewat(): Promise<{ ditutup: number; dilewati: number }> {
  const db = buatClientAdmin();
  const now = sekarangWIB();
  const { data } = await db
    .from("sesi")
    .select("id, status, tanggal, batas_dispensasi")
    .in("status", ["terjadwal", "dibuka"])
    .lte("tanggal", now.tanggal)
    .limit(200);
  const kandidat = ((data ?? []) as Pick<Sesi, "id" | "status" | "tanggal" | "batas_dispensasi">[]).filter((s) => lewatBatas(s, now));
  if (kandidat.length === 0) return { ditutup: 0, dilewati: 0 };

  const belumDibuka = kandidat.filter((s) => s.status === "terjadwal").map((s) => s.id);
  const adaAbsen = new Set<string>();
  if (belumDibuka.length > 0) {
    const { data: abs } = await db.from("absensi").select("sesi_id").in("sesi_id", belumDibuka);
    ((abs ?? []) as { sesi_id: string }[]).forEach((a) => adaAbsen.add(a.sesi_id));
  }

  let ditutup = 0;
  let dilewati = 0;
  for (const s of kandidat) {
    if (s.status === "terjadwal" && !adaAbsen.has(s.id)) {
      dilewati++;
      continue;
    }
    const { error } = await db.rpc("tutup_sesi", { p_sesi: s.id, p_otomatis: true, p_oleh: null });
    if (!error) ditutup++;
  }
  return { ditutup, dilewati };
}

export async function ambilSesi(id: string): Promise<Sesi | null> {
  const db = buatClientAdmin();
  const { data } = await db.from("sesi").select(KOLOM_SESI).eq("id", id).maybeSingle();
  return (data as unknown as Sesi | null) ?? null;
}
