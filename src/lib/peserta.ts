// Aturan data peserta yang dipakai form dan impor Excel.
export const KATEGORI = ["APR", "AR", "GPN-A", "GPN-B"] as const;
export type JenisKelamin = "L" | "P";

export function bacaJenisKelamin(nilai: unknown): JenisKelamin | null {
  const s = String(nilai ?? "").trim().toLowerCase();
  if (["l", "laki-laki", "laki laki", "pria"].includes(s)) return "L";
  if (["p", "perempuan", "wanita"].includes(s)) return "P";
  return null;
}

export function bacaKategori(nilai: unknown): string | null {
  const s = String(nilai ?? "").trim().toUpperCase().replace(/\s+/g, "-");
  return (KATEGORI as readonly string[]).includes(s) ? s : null;
}

export type HasilTanggal = { ok: true; nilai: string | null } | { ok: false };

// Menerima Date, angka serial Excel, atau teks (yyyy-mm-dd, dd/mm/yyyy). Kosong dianggap sah.
export function bacaTanggal(nilai: unknown): HasilTanggal {
  if (nilai === null || nilai === undefined || nilai === "") return { ok: true, nilai: null };
  let y = 0;
  let m = 0;
  let d = 0;

  if (nilai instanceof Date) {
    if (isNaN(nilai.getTime())) return { ok: false };
    y = nilai.getUTCFullYear();
    m = nilai.getUTCMonth() + 1;
    d = nilai.getUTCDate();
  } else if (typeof nilai === "number") {
    const tgl = new Date(Date.UTC(1899, 11, 30) + Math.round(nilai) * 86400000);
    y = tgl.getUTCFullYear();
    m = tgl.getUTCMonth() + 1;
    d = tgl.getUTCDate();
  } else {
    const s = String(nilai).trim();
    if (!s) return { ok: true, nilai: null };
    const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
    const lokal = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
    if (iso) {
      y = +iso[1];
      m = +iso[2];
      d = +iso[3];
    } else if (lokal) {
      d = +lokal[1];
      m = +lokal[2];
      y = +lokal[3];
    } else {
      return { ok: false };
    }
  }

  const uji = new Date(Date.UTC(y, m - 1, d));
  if (uji.getUTCFullYear() !== y || uji.getUTCMonth() !== m - 1 || uji.getUTCDate() !== d) return { ok: false };
  if (y < 1940 || uji.getTime() > Date.now()) return { ok: false };
  return { ok: true, nilai: `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}` };
}

export type BarisImpor = {
  nomor: number;
  nama: string;
  jenis_kelamin: JenisKelamin | null;
  tanggal_lahir: string | null;
  kategori: string;
  nama_orang_tua: string;
  galat: string[];
};

export type BarisMentah = { nama: unknown; jk: unknown; tgl: unknown; kategori: unknown; ortu: unknown };

export function validasiBaris(nomor: number, m: BarisMentah): BarisImpor {
  const galat: string[] = [];
  const nama = String(m.nama ?? "").trim().replace(/\s+/g, " ");
  if (!nama) galat.push("Nama lengkap kosong");

  const jk = bacaJenisKelamin(m.jk);
  if (!jk) galat.push("Jenis kelamin harus L atau P");

  const tgl = bacaTanggal(m.tgl);
  if (!tgl.ok) galat.push("Tanggal lahir tidak valid");

  const kategori = bacaKategori(m.kategori);
  if (!kategori) galat.push("Kategori tidak dikenal");

  return {
    nomor,
    nama,
    jenis_kelamin: jk,
    tanggal_lahir: tgl.ok ? tgl.nilai : null,
    kategori: kategori ?? String(m.kategori ?? "").trim(),
    nama_orang_tua: String(m.ortu ?? "").trim(),
    galat,
  };
}
