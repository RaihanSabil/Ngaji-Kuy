// Palet warna data. Tiap kelompok data punya keluarga warna sendiri agar tidak tertukar saat dibaca.

// Kehadiran: hijau, biru, kuning, merah.
export const WARNA_HADIR = { Hadir: "#1E9E63", Izin: "#2F7DD1", Sakit: "#E6A417", Alfa: "#D64545" } as const;
export const URUTAN_HADIR = ["Hadir", "Izin", "Sakit", "Alfa"] as const;
export type StatusHadir = (typeof URUTAN_HADIR)[number];

// Kriteria bulanan: cyan, ungu, magenta, cokelat tua.
export const WARNA_KRITERIA = { Baik: "#0891B2", Cukup: "#7C3AED", Kurang: "#DB2777", "Sangat kurang": "#7C2D12", "-": "#9CA3AF" } as const;

// Kategori peserta: warna tanah dari logo.
export const WARNA_KATEGORI: Record<string, string> = { APR: "#C8A060", AR: "#B4502A", "GPN-A": "#0F4A39", "GPN-B": "#5B6B64" };
export const warnaKategori = (k: string) => WARNA_KATEGORI[k] ?? "#8A948E";

// Jenis kelamin dan status keaktifan.
export const WARNA_JK = { Laki: "#355C7D", Perempuan: "#C06C84" } as const;
export const WARNA_AKTIF = { Aktif: "#0F4A39", Nonaktif: "#A8B0AB" } as const;

// Teks di atas warna tertentu (kontras).
export const TEKS_DI_ATAS: Record<string, string> = { "#E6A417": "#3B2A00", "#C8A060": "#2B1F08" };
export const teksDiAtas = (warna: string) => TEKS_DI_ATAS[warna] ?? "#FFFFFF";
