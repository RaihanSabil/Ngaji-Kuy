import "server-only";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { sekarangWIB } from "@/lib/sesi";
import {
  HARI_RUTIN_DEFAULT,
  NAMA_BULAN_PANJANG,
  NAMA_BULAN_PENDEK,
  hitungKalenderKasTahun,
} from "@/lib/kalender-kas";

export { NAMA_BULAN_PENDEK, NAMA_BULAN_PANJANG };

export type ItemTarifKategori = {
  kategori: string;
  nominal: number;
  tampilPublik: boolean;
};

export type RekeningTransfer = {
  id: string;
  bank: string;
  nomor: string;
  atasNama: string;
};

export type TargetQurban = {
  judul: string;
  nominalTarget: number;
};

export type PengaturanKeuangan = {
  tarif: Record<string, ItemTarifKategori>;
  qrisUrl: string | null;
  rekening: RekeningTransfer[];
  targetQurban: TargetQurban;
};

export type RingkasanIuranTahun = {
  mingguTerbayar: number;
  totalNominal: number;
};

export type PesertaKeuangan = {
  id: string;
  nama: string;
  kategori: string;
  kelompok: string;
  tarifMingguan: number;
  perTahun: Record<number, RingkasanIuranTahun>;
};

export type TransaksiKas = {
  id: string;
  tanggal: string;
  tahun: number;
  tipe: "masuk" | "keluar";
  sumber: "umum" | "iuran";
  kategori_transaksi: string;
  keterangan: string;
  nominal: number;
  peserta_id: string | null;
  jumlah_minggu: number;
};

export type TransaksiQurban = {
  id: string;
  tanggal: string;
  tahun: number;
  tipe: "setor" | "keluar";
  peserta_id: string | null;
  nama_penyetor: string | null;
  keterangan: string;
  nominal: number;
};

export type DataKeuangan = {
  tahunAktif: number;
  tahunSekarang: number;
  daftarTahun: number[];
  hariRutinKas: number;
  mingguPerBulanAktif: number[];
  totalMingguTahunAktif: number;
  pengaturan: PengaturanKeuangan;
  peserta: PesertaKeuangan[];
  transaksiKasTahun: TransaksiKas[];
  saldoKasKeseluruhan: number;
  pemasukanTahunIni: number;
  pemasukanIuranTahunIni: number;
  pengeluaranTahunIni: number;
  transaksiQurban: TransaksiQurban[];
  totalSetorQurban: number;
  totalKeluarQurban: number;
  saldoQurbanBersama: number;
};

export const KATEGORI_TARIF_UTAMA = ["APR", "AR", "GPN"] as const;

export function normalkanKategoriTarif(kategori: string): "APR" | "AR" | "GPN" {
  const atas = kategori.trim().toUpperCase();
  if (atas === "APR") return "APR";
  if (atas.startsWith("GPN")) return "GPN";
  return "AR";
}

const TARIF_DEFAULT: Record<string, ItemTarifKategori> = {
  APR: { kategori: "APR", nominal: 1000, tampilPublik: false },
  AR: { kategori: "AR", nominal: 2000, tampilPublik: true },
  GPN: { kategori: "GPN", nominal: 3000, tampilPublik: true },
};

const TARGET_QURBAN_DEFAULT: TargetQurban = {
  judul: "1 Ekor Sapi Qurban Bersama",
  nominalTarget: 21000000,
};

function parseJsonAman<T>(nilai: unknown, fallback: T): T {
  if (nilai === null || nilai === undefined) return fallback;
  if (typeof nilai === "object") return nilai as T;
  if (typeof nilai === "string") {
    try {
      return JSON.parse(nilai) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export async function ambilPengaturanKeuangan(): Promise<PengaturanKeuangan> {
  const db = buatClientAdmin();
  const { data } = await db.from("pengaturan").select("kunci, nilai");
  const peta = new Map<string, unknown>(
    ((data ?? []) as { kunci: string; nilai: unknown }[]).map((r) => [r.kunci, r.nilai]),
  );

  // Bangun daftar tarif hanya untuk 3 kategori utama (APR, AR, GPN)
  const tarif: Record<string, ItemTarifKategori> = {};
  for (const k of KATEGORI_TARIF_UTAMA) {
    tarif[k] = { ...TARIF_DEFAULT[k] };
  }

  // Baca format baru `keuangan_tarif`
  const rawTarif = parseJsonAman<Record<string, Partial<ItemTarifKategori>> | null>(
    peta.get("keuangan_tarif"),
    null,
  );
  if (rawTarif && typeof rawTarif === "object") {
    for (const k of KATEGORI_TARIF_UTAMA) {
      const v = rawTarif[k];
      if (!v) continue;
      tarif[k] = {
        kategori: k,
        nominal: Math.max(0, Number(v.nominal) || 0),
        tampilPublik: Boolean(v.tampilPublik),
      };
    }
  } else {
    // Fallback baca kunci lama jika masih ada sebelum migrasi dijalankan
    const legacyNom = parseJsonAman<Record<string, unknown> | null>(peta.get("kas_nominal"), null);
    if (legacyNom && typeof legacyNom === "object") {
      for (const [k, v] of Object.entries(legacyNom)) {
        const up = k.toUpperCase();
        if (tarif[up]) {
          tarif[up].nominal = Math.max(0, Number(v) || 0);
        }
      }
    }
    if (peta.has("kas_AR") && tarif.AR) tarif.AR.nominal = Math.max(0, Number(peta.get("kas_AR")) || 0);
    if (peta.has("kas_ar") && tarif.AR) tarif.AR.nominal = Math.max(0, Number(peta.get("kas_ar")) || 0);
    if (peta.has("kas_GPN") && tarif.GPN) tarif.GPN.nominal = Math.max(0, Number(peta.get("kas_GPN")) || 0);
    if (peta.has("kas_gpn") && tarif.GPN) tarif.GPN.nominal = Math.max(0, Number(peta.get("kas_gpn")) || 0);
  }

  // QRIS URL
  let qrisUrl: string | null = null;
  const rawQris = peta.get("keuangan_qris") ?? peta.get("kas_qris");
  if (typeof rawQris === "string" && rawQris.trim()) {
    qrisUrl = rawQris.replace(/^"|"$/g, "").trim();
  } else if (rawQris && typeof rawQris === "object" && "url" in (rawQris as Record<string, unknown>)) {
    const u = (rawQris as { url?: unknown }).url;
    if (typeof u === "string" && u.trim()) qrisUrl = u.trim();
  }

  // Multi-rekening transfer
  let rekening: RekeningTransfer[] = [];
  const rawRek = parseJsonAman<unknown>(peta.get("keuangan_rekening") ?? peta.get("kas_rekening"), []);
  if (Array.isArray(rawRek)) {
    rekening = rawRek
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
      .map((r, idx) => ({
        id: String(r.id ?? `rek-${idx + 1}`),
        bank: String(r.bank ?? r.nama_bank ?? "").trim(),
        nomor: String(r.nomor ?? r.no_rekening ?? "").trim(),
        atasNama: String(r.atasNama ?? r.atas_nama ?? "").trim(),
      }))
      .filter((r) => r.bank && r.nomor);
  } else if (rawRek && typeof rawRek === "object") {
    const r = rawRek as Record<string, unknown>;
    if (r.bank || r.nomor || r.no_rekening) {
      rekening = [
        {
          id: "rek-1",
          bank: String(r.bank ?? r.nama_bank ?? "").trim(),
          nomor: String(r.nomor ?? r.no_rekening ?? "").trim(),
          atasNama: String(r.atasNama ?? r.atas_nama ?? "").trim(),
        },
      ];
    }
  }

  // Target tabungan qurban bersama
  const rawTarget = parseJsonAman<Partial<TargetQurban> | null>(peta.get("keuangan_qurban_target"), null);
  const targetQurban: TargetQurban = {
    judul:
      rawTarget?.judul && String(rawTarget.judul).trim()
        ? String(rawTarget.judul).trim()
        : TARGET_QURBAN_DEFAULT.judul,
    nominalTarget:
      rawTarget?.nominalTarget !== undefined && Number(rawTarget.nominalTarget) > 0
        ? Number(rawTarget.nominalTarget)
        : TARGET_QURBAN_DEFAULT.nominalTarget,
  };

  return { tarif, qrisUrl, rekening, targetQurban };
}

type MentahKategori = {
  nama: string;
  kelompok?: { nama: string } | { nama: string }[] | null;
};

type MentahPeserta = {
  id: string;
  nama_lengkap: string;
  status: string;
  kategori: MentahKategori | MentahKategori[] | null;
};

export async function ambilDataKeuangan(tahunDipilih?: number): Promise<DataKeuangan> {
  const db = buatClientAdmin();
  const tahunSekarang = Number(sekarangWIB().tanggal.slice(0, 4)) || 2026;
  const tahunAktif =
    tahunDipilih && Number.isInteger(tahunDipilih) && tahunDipilih >= 2020 && tahunDipilih <= 2100
      ? tahunDipilih
      : tahunSekarang;

  const kalenderAktif = hitungKalenderKasTahun(tahunAktif, HARI_RUTIN_DEFAULT);

  // Ambil peserta aktif & transaksi keuangan dari database
  const [{ data: pesertaRows }, { data: semuaIuran }, { data: semuaKas }, { data: semuaQurban }] =
    await Promise.all([
      db
        .from("peserta")
        .select("id, nama_lengkap, status, kategori:kategori_id(nama, kelompok:kelompok_id(nama))")
        .is("dihapus_pada", null)
        .eq("status", "aktif")
        .order("nama_lengkap"),
      db.from("kas_iuran_peserta").select("peserta_id, tahun, minggu_terbayar, total_nominal"),
      db
        .from("kas_transaksi")
        .select("id, tanggal, tahun, tipe, sumber, kategori_transaksi, keterangan, nominal, peserta_id, jumlah_minggu")
        .order("tanggal", { ascending: false })
        .order("dibuat_pada", { ascending: false }),
      db
        .from("tabungan_qurban_transaksi")
        .select("id, tanggal, tahun, tipe, peserta_id, nama_penyetor, keterangan, nominal")
        .order("tanggal", { ascending: false })
        .order("dibuat_pada", { ascending: false }),
    ]);

  const pengaturan = await ambilPengaturanKeuangan();

  // Petakan iuran per peserta per tahun
  const petaIuran = new Map<string, Record<number, RingkasanIuranTahun>>();
  const himpunanTahun = new Set<number>([tahunSekarang - 2, tahunSekarang - 1, tahunSekarang, tahunSekarang + 1, tahunAktif]);

  for (const row of (semuaIuran ?? []) as {
    peserta_id: string;
    tahun: number;
    minggu_terbayar: number;
    total_nominal: number;
  }[]) {
    himpunanTahun.add(row.tahun);
    if (!petaIuran.has(row.peserta_id)) petaIuran.set(row.peserta_id, {});
    petaIuran.get(row.peserta_id)![row.tahun] = {
      mingguTerbayar: Number(row.minggu_terbayar) || 0,
      totalNominal: Number(row.total_nominal) || 0,
    };
  }

  const peserta: PesertaKeuangan[] = ((pesertaRows ?? []) as unknown as MentahPeserta[]).map((p) => {
    const katObj = Array.isArray(p.kategori) ? p.kategori[0] : p.kategori;
    const kelRaw = katObj?.kelompok ?? null;
    const kelObj = Array.isArray(kelRaw) ? kelRaw[0] : kelRaw;
    const katNama = (katObj?.nama ?? "AR").toUpperCase();
    const kelNama = kelObj?.nama ?? "Pengajian Remaja";
    const katTarif = normalkanKategoriTarif(katNama);
    const tarifMingguan = pengaturan.tarif[katTarif]?.nominal ?? 2000;

    return {
      id: p.id,
      nama: p.nama_lengkap,
      kategori: katNama,
      kelompok: kelNama,
      tarifMingguan,
      perTahun: petaIuran.get(p.id) ?? {},
    };
  });

  const kasList = (semuaKas ?? []) as TransaksiKas[];
  let saldoKasKeseluruhan = 0;
  let pemasukanTahunIni = 0;
  let pemasukanIuranTahunIni = 0;
  let pengeluaranTahunIni = 0;
  const transaksiKasTahun: TransaksiKas[] = [];

  for (const t of kasList) {
    himpunanTahun.add(t.tahun);
    const nom = Number(t.nominal) || 0;
    if (t.tipe === "masuk") saldoKasKeseluruhan += nom;
    else saldoKasKeseluruhan -= nom;

    if (t.tahun === tahunAktif) {
      transaksiKasTahun.push(t);
      if (t.tipe === "masuk") {
        pemasukanTahunIni += nom;
        if (t.sumber === "iuran") pemasukanIuranTahunIni += nom;
      } else {
        pengeluaranTahunIni += nom;
      }
    }
  }

  const transaksiQurban = (semuaQurban ?? []) as TransaksiQurban[];
  let totalSetorQurban = 0;
  let totalKeluarQurban = 0;
  for (const q of transaksiQurban) {
    const nom = Number(q.nominal) || 0;
    if (q.tipe === "setor") totalSetorQurban += nom;
    else totalKeluarQurban += nom;
  }

  const daftarTahun = Array.from(himpunanTahun).sort((a, b) => b - a);

  return {
    tahunAktif,
    tahunSekarang,
    daftarTahun,
    hariRutinKas: HARI_RUTIN_DEFAULT,
    mingguPerBulanAktif: kalenderAktif.mingguPerBulan,
    totalMingguTahunAktif: kalenderAktif.totalMinggu,
    pengaturan,
    peserta,
    transaksiKasTahun,
    saldoKasKeseluruhan,
    pemasukanTahunIni,
    pemasukanIuranTahunIni,
    pengeluaranTahunIni,
    transaksiQurban,
    totalSetorQurban,
    totalKeluarQurban,
    saldoQurbanBersama: totalSetorQurban - totalKeluarQurban,
  };
}
