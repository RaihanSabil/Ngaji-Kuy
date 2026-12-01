// Aturan waktu dan status sesi. Semua jam dalam WIB.
export type StatusSesi = "terjadwal" | "dibuka" | "selesai" | "dibatalkan";

export type Sesi = {
  id: string;
  kelompok_id: number | null;
  jenis: "rutin" | "event";
  judul: string | null;
  tanggal: string; // yyyy-mm-dd
  jam_buka: string; // HH:mm:ss
  jam_tutup: string;
  batas_dispensasi: string;
  status: StatusSesi;
  ditutup_otomatis: boolean;
  kelompok: { nama: string } | { nama: string }[] | null;
};

export const KOLOM_SESI =
  "id, kelompok_id, jenis, judul, tanggal, jam_buka, jam_tutup, batas_dispensasi, status, ditutup_otomatis, kelompok:kelompok_id(nama)";

export type SasaranPeserta = { id: string; nama_lengkap: string; jenis_kelamin: string; kategori: string };

export function sekarangWIB(): { tanggal: string; jam: string } {
  const bagian = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const ambil = (jenis: string) => bagian.find((b) => b.type === jenis)?.value ?? "00";
  return {
    tanggal: `${ambil("year")}-${ambil("month")}-${ambil("day")}`,
    jam: `${ambil("hour")}:${ambil("minute")}:${ambil("second")}`,
  };
}

const gabung = (tanggal: string, jam: string) => `${tanggal}T${jam.slice(0, 8)}`;

// Sudah lewat batas dispensasi (24.00) pada tanggal sesi?
export function lewatBatas(s: Pick<Sesi, "tanggal" | "batas_dispensasi">, now = sekarangWIB()): boolean {
  return gabung(now.tanggal, now.jam) > gabung(s.tanggal, s.batas_dispensasi);
}

// Apakah peserta boleh absen sekarang?
export function terbukaSekarang(s: Sesi, now = sekarangWIB()): boolean {
  if (s.status === "dibuka") return !lewatBatas(s, now);
  if (s.status !== "terjadwal") return false;
  if (s.tanggal !== now.tanggal) return false;
  return now.jam >= s.jam_buka.slice(0, 8) && !lewatBatas(s, now);
}

export function namaKelompok(s: Pick<Sesi, "kelompok">): string {
  return (Array.isArray(s.kelompok) ? s.kelompok[0]?.nama : s.kelompok?.nama) ?? "";
}

export function labelSesi(s: Sesi): string {
  return s.jenis === "event" ? s.judul || "Event" : namaKelompok(s);
}

export function jam(nilai: string): string {
  return nilai.slice(0, 5).replace(":", ".");
}

export const LABEL_STATUS: Record<StatusSesi, string> = {
  terjadwal: "Terjadwal",
  dibuka: "Dibuka",
  selesai: "Selesai",
  dibatalkan: "Dibatalkan",
};

export const WARNA_STATUS: Record<StatusSesi, string> = {
  terjadwal: "bg-sky-100 text-sky-900",
  dibuka: "bg-hijau-muda text-hijau-tua",
  selesai: "bg-neutral-200 text-redup",
  dibatalkan: "bg-red-100 text-red-800",
};
