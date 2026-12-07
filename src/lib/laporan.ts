import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { LABEL_MATERI, urutkanMateri, type JenisMateri } from "@/lib/materi";
import { BUCKET_FOTO, tautanFile } from "@/lib/penyimpanan";

export type Kriteria = "Baik" | "Cukup" | "Kurang" | "Sangat kurang" | "-";
export const URUTAN_KRITERIA: Exclude<Kriteria, "-">[] = ["Baik", "Cukup", "Kurang", "Sangat kurang"];

export type BarisPeserta = {
  id: string; nama: string; jk: string; kategori: string;
  H: number; I: number; S: number; A: number; persen: number; kriteria: Kriteria;
};
type Sebaran = Record<Exclude<Kriteria, "-">, number>;
const kosong = (): Sebaran => ({ Baik: 0, Cukup: 0, Kurang: 0, "Sangat kurang": 0 });

export type StatKelompok = {
  kelompok: string; sesi: number; H: number; I: number; S: number; A: number; persen: number;
  peserta: BarisPeserta[]; sebaran: Sebaran; perJk: { L: Sebaran; P: Sebaran };
  perSesi: { tanggal: string; H: number; I: number; S: number; A: number }[];
  perKategori: { kategori: string; H: number; I: number; S: number; A: number; peserta: number }[];
};
export type SensusBaris = { kategori: string; L: number; P: number; total: number; nonaktif: number };
export type EventBaris = { judul: string; tanggal: string; hadir: number; sasaran: number };
export type MateriBaris = { tanggal: string; jenis: JenisMateri; judul: string; halaman: string | null; penunjang: string | null };
export type TargetBaris = { periode: string; quran: string; hadist: string } | null;

export type MustinLaporan = { tanggal: string; poin: { pokok: string; penyelesaian: string; status: string; tindak: string }[] };
export type DokumentasiLaporan = { judul: string; tanggal: string | null; tampilTanggal: boolean; foto: string[] };

export type LaporanBulanan = {
  mustin: MustinLaporan[]; dokumentasi: DokumentasiLaporan[];
  bulan: string; namaBulan: string; ambangBaik: number;
  kelompok: StatKelompok[]; sensus: SensusBaris[]; event: EventBaris[];
  lalu: Record<string, { sesi: number; H: number; I: number; S: number; A: number; persen: number }>;
  materi: Record<string, MateriBaris[]>; target: Record<string, TargetBaris>; catatan: Record<string, string>;
  persenLalu: Record<string, number | null>; ringkasan: Record<string, string[]>;
};

export function namaBulanID(bulan: string): string {
  return new Date(`${bulan}-01T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });
}
export function geserBulan(bulan: string, selisih: number): string {
  const [t, b] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1 + selisih, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

// Aturan kriteria yang disepakati: hanya Hadir yang dihitung, ambang Baik = min(ambang, jumlah sesi).
export function nilaiKriteria(hadir: number, jumlahSesi: number, ambang: number): Kriteria {
  if (jumlahSesi === 0) return "-";
  if (hadir === 0) return "Sangat kurang";
  const baik = Math.min(ambang, jumlahSesi);
  if (hadir >= baik) return "Baik";
  if (baik - 1 >= 1 && hadir >= baik - 1) return "Cukup";
  return "Kurang";
}

async function ambilSemua<T>(buat: (dari: number, sampai: number) => PromiseLike<{ data: unknown[] | null }>): Promise<T[]> {
  const hasil: T[] = [];
  for (let dari = 0; ; dari += 1000) {
    const { data } = await buat(dari, dari + 999);
    const baris = (data ?? []) as T[];
    hasil.push(...baris);
    if (baris.length < 1000) break;
  }
  return hasil;
}

type BarisAbsen = { peserta_id: string; status: string; sesi: { id: string; tanggal: string; kelompok_id: number } };
type MentahAbsen = { peserta_id: string; status: string; sesi: BarisAbsen["sesi"] | BarisAbsen["sesi"][] };

// Absensi sesi rutin yang sudah selesai pada rentang tanggal [mulai, sebelum).
export async function ambilAbsensiRutin(mulai: string, sebelum: string): Promise<BarisAbsen[]> {
  const db = buatClientAdmin();
  const mentah = await ambilSemua<MentahAbsen>((a, b) =>
    db.from("absensi")
      .select("peserta_id, status, sesi:sesi_id!inner(id, tanggal, kelompok_id)")
      .eq("sesi.jenis", "rutin").eq("sesi.status", "selesai")
      .gte("sesi.tanggal", mulai).lt("sesi.tanggal", sebelum)
      .order("id").range(a, b),
  );
  return mentah.map((m) => ({ ...m, sesi: Array.isArray(m.sesi) ? m.sesi[0] : m.sesi })).filter((m) => m.sesi);
}

type Dasar = {
  kelompok: { id: number; nama: string }[];
  peserta: Map<string, { nama: string; jk: string; status: string; kategori: string }>;
  riwayat: Map<string, { tanggal: string; kategori: string }[]>;
};
async function ambilDasar(): Promise<Dasar> {
  const db = buatClientAdmin();
  const [{ data: kel }, peserta, riwayat] = await Promise.all([
    db.from("kelompok").select("id, nama").order("id"),
    ambilSemua<{ id: string; nama_lengkap: string; jenis_kelamin: string; status: string; kategori: { nama: string } | { nama: string }[] | null }>((a, b) =>
      db.from("peserta").select("id, nama_lengkap, jenis_kelamin, status, kategori:kategori_id(nama)").is("dihapus_pada", null).order("id").range(a, b)),
    ambilSemua<{ peserta_id: string; tanggal_berlaku: string; kategori: { nama: string } | { nama: string }[] | null }>((a, b) =>
      db.from("riwayat_kategori").select("peserta_id, tanggal_berlaku, kategori:kategori_id(nama)").order("id").range(a, b)),
  ]);
  const nama = (k: { nama: string } | { nama: string }[] | null) => (Array.isArray(k) ? k[0]?.nama : k?.nama) ?? "";
  const rr = new Map<string, { tanggal: string; kategori: string }[]>();
  riwayat.forEach((r) => rr.set(r.peserta_id, [...(rr.get(r.peserta_id) ?? []), { tanggal: r.tanggal_berlaku, kategori: nama(r.kategori) }]));
  rr.forEach((v) => v.sort((x, y) => x.tanggal.localeCompare(y.tanggal)));
  return {
    kelompok: (kel ?? []) as { id: number; nama: string }[],
    peserta: new Map(peserta.map((p) => [p.id, { nama: p.nama_lengkap, jk: p.jenis_kelamin, status: p.status, kategori: nama(p.kategori) }])),
    riwayat: rr,
  };
}

function kategoriPada(d: Dasar, id: string, tanggal: string): string {
  const daftar = d.riwayat.get(id) ?? [];
  let hasil = d.peserta.get(id)?.kategori ?? "";
  for (const r of daftar) if (r.tanggal <= tanggal) hasil = r.kategori;
  return hasil;
}

function hitungKelompok(d: Dasar, kel: { id: number; nama: string }, baris: BarisAbsen[], ambang: number): StatKelompok {
  const milik = baris.filter((b) => b.sesi.kelompok_id === kel.id);
  const sesiIds = new Set(milik.map((b) => b.sesi.id));
  const terakhir = milik.reduce((m, b) => (b.sesi.tanggal > m ? b.sesi.tanggal : m), "");
  const per = new Map<string, { H: number; I: number; S: number; A: number }>();
  const total = { H: 0, I: 0, S: 0, A: 0 };
  for (const b of milik) {
    const k = b.status === "Hadir" ? "H" : b.status === "Izin" ? "I" : b.status === "Sakit" ? "S" : "A";
    const p = per.get(b.peserta_id) ?? { H: 0, I: 0, S: 0, A: 0 };
    p[k] += 1;
    total[k] += 1;
    per.set(b.peserta_id, p);
  }
  const sebaran = kosong();
  const perJk = { L: kosong(), P: kosong() };
  const peserta: BarisPeserta[] = [...per.entries()].map(([id, c]) => {
    const info = d.peserta.get(id);
    const kriteria = nilaiKriteria(c.H, sesiIds.size, ambang);
    if (kriteria !== "-") {
      sebaran[kriteria] += 1;
      const jk = info?.jk;
      if (jk === "L" || jk === "P") perJk[jk][kriteria] += 1;
    }
    return {
      id, nama: info?.nama ?? "(dihapus)", jk: info?.jk ?? "", kategori: kategoriPada(d, id, terakhir),
      ...c, persen: sesiIds.size ? Math.round((c.H / sesiIds.size) * 100) : 0, kriteria,
    };
  }).sort((a, b) => a.nama.localeCompare(b.nama, "id"));
  const jumlah = total.H + total.I + total.S + total.A;
  const sesiPeta = new Map<string, { tanggal: string; H: number; I: number; S: number; A: number }>();
  for (const b of milik) {
    const t = sesiPeta.get(b.sesi.id) ?? { tanggal: b.sesi.tanggal, H: 0, I: 0, S: 0, A: 0 };
    t[b.status === "Hadir" ? "H" : b.status === "Izin" ? "I" : b.status === "Sakit" ? "S" : "A"] += 1;
    sesiPeta.set(b.sesi.id, t);
  }
  const perSesi = [...sesiPeta.values()].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const katPeta = new Map<string, { kategori: string; H: number; I: number; S: number; A: number; peserta: number }>();
  for (const b of peserta) {
    const k = katPeta.get(b.kategori) ?? { kategori: b.kategori, H: 0, I: 0, S: 0, A: 0, peserta: 0 };
    k.H += b.H; k.I += b.I; k.S += b.S; k.A += b.A; k.peserta += 1;
    katPeta.set(b.kategori, k);
  }
  const perKategori = [...katPeta.values()].sort((a, b) => a.kategori.localeCompare(b.kategori, "id"));
  return { kelompok: kel.nama, sesi: sesiIds.size, ...total, persen: jumlah ? Math.round((total.H / jumlah) * 100) : 0, peserta, sebaran, perJk, perSesi, perKategori };
}

function bulanBerikutnya(bulan: string) { return geserBulan(bulan, 1); }

function buatRingkasan(k: StatKelompok, lalu: number | null): string[] {
  const jumlah = URUTAN_KRITERIA.reduce((a, n) => a + k.sebaran[n], 0);
  if (jumlah === 0) return ["Belum ada data kehadiran sesi rutin yang selesai bulan ini."];
  const [nama, banyak] = URUTAN_KRITERIA.map((n) => [n, k.sebaran[n]] as const).sort((a, b) => b[1] - a[1])[0];
  const hasil = [`Bulan ini mayoritas peserta berkriteria ${nama} (${banyak} dari ${jumlah}).`];
  const l = k.perJk.L.Baik;
  const p = k.perJk.P.Baik;
  if (l !== p) hasil.push(`Kehadiran Baik paling banyak dari ${p > l ? "perempuan" : "laki-laki"}.`);
  if (lalu !== null) {
    const selisih = k.persen - lalu;
    hasil.push(selisih === 0 ? "Persentase hadir sama seperti bulan lalu." : `${selisih > 0 ? "Naik" : "Turun"} ${Math.abs(selisih)} poin dibanding bulan lalu.`);
  }
  return hasil;
}

export async function ambilLaporanBulanan(bulan: string): Promise<LaporanBulanan> {
  const db = buatClientAdmin();
  const mulai = `${bulan}-01`;
  const sebelum = `${bulanBerikutnya(bulan)}-01`;
  const lalu = geserBulan(bulan, -1);

  const [dasar, absen, absenLalu, { data: atur }] = await Promise.all([
    ambilDasar(),
    ambilAbsensiRutin(mulai, sebelum),
    ambilAbsensiRutin(`${lalu}-01`, mulai),
    db.from("pengaturan").select("nilai").eq("kunci", "ambang_baik").maybeSingle(),
  ]);
  const ambang = Number((atur as { nilai: unknown } | null)?.nilai) || 3;

  const kelompok = dasar.kelompok.map((k) => hitungKelompok(dasar, k, absen, ambang));
  const kelompokLalu = dasar.kelompok.map((k) => hitungKelompok(dasar, k, absenLalu, ambang));
  const persenLalu: Record<string, number | null> = {};
  kelompokLalu.forEach((k) => (persenLalu[k.kelompok] = k.sesi > 0 ? k.persen : null));
  const ringkasan: Record<string, string[]> = {};
  kelompok.forEach((k) => (ringkasan[k.kelompok] = buatRingkasan(k, persenLalu[k.kelompok])));

  // Sensus peserta aktif per kategori.
  const petaSensus = new Map<string, SensusBaris>();
  const { data: kat } = await db.from("kategori").select("nama").order("urutan");
  ((kat ?? []) as { nama: string }[]).forEach((k) => petaSensus.set(k.nama, { kategori: k.nama, L: 0, P: 0, total: 0, nonaktif: 0 }));
  dasar.peserta.forEach((p) => {
    const s = petaSensus.get(p.kategori);
    if (!s) return;
    if (p.status !== "aktif") {
      s.nonaktif += 1;
      return;
    }
    if (p.jk === "L") s.L += 1;
    else if (p.jk === "P") s.P += 1;
    s.total += 1;
  });

  // Event bulan ini (dihitung terpisah dari sesi rutin).
  const { data: ev } = await db.from("sesi").select("id, judul, tanggal").eq("jenis", "event").eq("status", "selesai").gte("tanggal", mulai).lt("tanggal", sebelum).order("tanggal");
  const events = (ev ?? []) as { id: string; judul: string | null; tanggal: string }[];
  const event: EventBaris[] = [];
  if (events.length > 0) {
    const { data: abs } = await db.from("absensi").select("sesi_id, status").in("sesi_id", events.map((e) => e.id));
    const baris = (abs ?? []) as { sesi_id: string; status: string }[];
    events.forEach((e) => {
      const milik = baris.filter((b) => b.sesi_id === e.id);
      event.push({ judul: e.judul ?? "Event", tanggal: e.tanggal, hadir: milik.filter((b) => b.status === "Hadir").length, sasaran: milik.length });
    });
  }

  // Materi, target, dan catatan per kelompok.
  const materi: Record<string, MateriBaris[]> = {};
  const target: Record<string, TargetBaris> = {};
  const catatan: Record<string, string> = {};
  for (const k of dasar.kelompok) {
    const [{ data: sesi }, { data: tgt }, { data: cat }] = await Promise.all([
      db.from("sesi").select("tanggal, materi_sesi!inner(jenis, judul_atau_bagian, halaman, materi_penunjang)").eq("kelompok_id", k.id).gte("tanggal", mulai).lt("tanggal", sebelum).order("tanggal"),
      db.from("target_materi").select("periode, jenis, isi_target").eq("kelompok_id", k.id).order("diubah_pada", { ascending: false }).limit(4),
      db.from("catatan_materi").select("isi_catatan").eq("kelompok_id", k.id).eq("bulan", mulai).maybeSingle(),
    ]);
    materi[k.nama] = ((sesi ?? []) as unknown as { tanggal: string; materi_sesi: { jenis: JenisMateri; judul_atau_bagian: string; halaman: string | null; materi_penunjang: string | null }[] }[]).flatMap((s) =>
      urutkanMateri(s.materi_sesi).map((m) => ({ tanggal: s.tanggal, jenis: m.jenis, judul: m.judul_atau_bagian, halaman: m.halaman, penunjang: m.materi_penunjang })),
    );
    const t = (tgt ?? []) as { periode: string; jenis: string; isi_target: string }[];
    target[k.nama] = t.length ? { periode: t[0].periode, quran: t.find((x) => x.periode === t[0].periode && x.jenis === "Quran")?.isi_target ?? "", hadist: t.find((x) => x.periode === t[0].periode && x.jenis === "Hadist")?.isi_target ?? "" } : null;
    catatan[k.nama] = (cat as { isi_catatan: string } | null)?.isi_catatan ?? "";
  }

  // Mustin PH dan dokumentasi bulan ini.
  const { data: mu } = await db.from("mustin").select("tanggal, mustin_poin(urutan, pokok_masalah, penyelesaian, status, tindak_lanjut)").gte("tanggal", mulai).lt("tanggal", sebelum).order("tanggal");
  const mustin: MustinLaporan[] = ((mu ?? []) as unknown as { tanggal: string; mustin_poin: { urutan: number; pokok_masalah: string; penyelesaian: string | null; status: string; tindak_lanjut: string | null }[] }[]).map((m) => ({
    tanggal: m.tanggal,
    poin: m.mustin_poin.slice().sort((a, b) => a.urutan - b.urutan).map((p) => ({ pokok: p.pokok_masalah, penyelesaian: p.penyelesaian ?? "", status: p.status, tindak: p.tindak_lanjut === "Forum besar" ? "Forum besar bersama orang tua" : (p.tindak_lanjut ?? "") })),
  }));

  const { data: dk } = await db
    .from("dokumentasi")
    .select("judul, tanggal_kegiatan, tampilkan_tanggal, dokumentasi_foto(berkas, diunggah_pada, dihapus_pada)")
    .or(`and(tanggal_kegiatan.gte.${mulai},tanggal_kegiatan.lt.${sebelum}),and(tanggal_kegiatan.is.null,dibuat_pada.gte.${mulai},dibuat_pada.lt.${sebelum})`)
    .order("dibuat_pada");
  type BarisDok = { judul: string; tanggal_kegiatan: string | null; tampilkan_tanggal: boolean; dokumentasi_foto: { berkas: string; diunggah_pada: string; dihapus_pada: string | null }[] };
  const barisDok = (dk ?? []) as unknown as BarisDok[];
  const urlFoto = await tautanFile(BUCKET_FOTO, barisDok.flatMap((d) => d.dokumentasi_foto.filter((f) => !f.dihapus_pada).map((f) => f.berkas)), 14400);
  const dokumentasi: DokumentasiLaporan[] = barisDok.map((d) => ({
    judul: d.judul, tanggal: d.tanggal_kegiatan, tampilTanggal: d.tampilkan_tanggal,
    foto: d.dokumentasi_foto.filter((f) => !f.dihapus_pada).sort((a, b) => a.diunggah_pada.localeCompare(b.diunggah_pada)).flatMap((f) => { const u = urlFoto.get(f.berkas); return u ? [u] : []; }),
  }));

  const petaLalu: LaporanBulanan["lalu"] = {};
  kelompokLalu.forEach((k) => (petaLalu[k.kelompok] = { sesi: k.sesi, H: k.H, I: k.I, S: k.S, A: k.A, persen: k.persen }));

  return { lalu: petaLalu, mustin, dokumentasi, bulan, namaBulan: namaBulanID(bulan), ambangBaik: ambang, kelompok, sensus: [...petaSensus.values()], event, materi, target, catatan, persenLalu, ringkasan };
}

export const labelJenisMateri = (j: JenisMateri) => LABEL_MATERI[j];

// ---------- Laporan tahunan (tahun kalender) ----------
export type TahunanKelompok = {
  kelompok: string;
  bulan: { sesi: number; H: number; I: number; S: number; A: number; total: number; persen: number }[];
  H: number; I: number; S: number; A: number; persen: number;
  peserta: { nama: string; H: number; sesi: number; persen: number }[];
};
export type LaporanTahunan = {
  tahun: number; kelompok: TahunanKelompok[];
  lalu: Record<string, { H: number; I: number; S: number; A: number; persen: number } | null>;
};

function ringkasTahun(d: Dasar, baris: BarisAbsen[], tahun: number): TahunanKelompok[] {
  return d.kelompok.map((k) => {
    const milik = baris.filter((b) => b.sesi.kelompok_id === k.id);
    const bulan = Array.from({ length: 12 }, (_, i) => {
      const awal = `${tahun}-${String(i + 1).padStart(2, "0")}`;
      const bm = milik.filter((b) => b.sesi.tanggal.startsWith(awal));
      const H = bm.filter((b) => b.status === "Hadir").length;
      const n = (s: string) => bm.filter((b) => b.status === s).length;
      return { sesi: new Set(bm.map((b) => b.sesi.id)).size, H, I: n("Izin"), S: n("Sakit"), A: n("Alfa"), total: bm.length, persen: bm.length ? Math.round((H / bm.length) * 100) : 0 };
    });
    const hitung = (s: string) => milik.filter((b) => b.status === s).length;
    const H = hitung("Hadir");
    const sesiSetahun = new Set(milik.map((b) => b.sesi.id)).size;
    const per = new Map<string, number>();
    milik.forEach((b) => per.set(b.peserta_id, (per.get(b.peserta_id) ?? 0) + (b.status === "Hadir" ? 1 : 0)));
    return {
      kelompok: k.nama, bulan, H, I: hitung("Izin"), S: hitung("Sakit"), A: hitung("Alfa"),
      persen: milik.length ? Math.round((H / milik.length) * 100) : 0,
      peserta: [...per.entries()].map(([id, h]) => ({ nama: d.peserta.get(id)?.nama ?? "(dihapus)", H: h, sesi: sesiSetahun, persen: sesiSetahun ? Math.round((h / sesiSetahun) * 100) : 0 })).sort((a, b) => a.nama.localeCompare(b.nama, "id")),
    };
  });
}

export async function ambilLaporanTahunan(tahun: number): Promise<LaporanTahunan> {
  const [dasar, ini, lalu] = await Promise.all([
    ambilDasar(),
    ambilAbsensiRutin(`${tahun}-01-01`, `${tahun + 1}-01-01`),
    ambilAbsensiRutin(`${tahun - 1}-01-01`, `${tahun}-01-01`),
  ]);
  const kelompok = ringkasTahun(dasar, ini, tahun);
  const kelompokLalu = ringkasTahun(dasar, lalu, tahun - 1);
  const peta: LaporanTahunan["lalu"] = {};
  kelompokLalu.forEach((k) => (peta[k.kelompok] = k.H + k.I + k.S + k.A > 0 ? { H: k.H, I: k.I, S: k.S, A: k.A, persen: k.persen } : null));
  return { tahun, kelompok, lalu: peta };
}
