export type JenisMateri = "Quran" | "Hadist" | "Lainnya";
export const JENIS_MATERI: JenisMateri[] = ["Quran", "Hadist", "Lainnya"];

export const LABEL_MATERI: Record<JenisMateri, string> = {
  Quran: "Qur’an",
  Hadist: "Hadist",
  Lainnya: "Materi lainnya",
};

export const LABEL_BAGIAN: Record<JenisMateri, string> = {
  Quran: "Surah atau bagian",
  Hadist: "Bab atau bagian",
  Lainnya: "Judul materi",
};

export const WARNA_MATERI: Record<JenisMateri, string> = {
  Quran: "bg-hijau-muda text-hijau-tua",
  Hadist: "bg-sky-100 text-sky-900",
  Lainnya: "bg-kuning-muda text-kuning-tua",
};

export type BarisMateri = {
  jenis: JenisMateri;
  judul_atau_bagian: string;
  halaman: string | null;
  materi_penunjang: string | null;
};

export function urutkanMateri<T extends { jenis: JenisMateri }>(daftar: T[]): T[] {
  return daftar.slice().sort((a, b) => JENIS_MATERI.indexOf(a.jenis) - JENIS_MATERI.indexOf(b.jenis));
}
