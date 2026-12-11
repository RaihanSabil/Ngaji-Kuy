// Perhitungan minggu kalender otomatis berdasarkan hari pengajian rutin (default: Selasa = 2)

export const NAMA_BULAN_PENDEK = [
  "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
  "Jul", "Agt", "Sep", "Okt", "Nov", "Des",
] as const;

export const NAMA_BULAN_PANJANG = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
] as const;

// 0 = Minggu, 1 = Senin, 2 = Selasa, 3 = Rabu, 4 = Kamis, 5 = Jumat, 6 = Sabtu
export const HARI_RUTIN_DEFAULT = 2; // Selasa

export type KalenderTahunKas = {
  tahun: number;
  hariRutin: number;
  mingguPerBulan: number[]; // panjang 12 (indeks 0 = Jan ... 11 = Des), nilai 4 atau 5
  totalMinggu: number; // 52 atau 53
};

/**
 * Menghitung berapa kali hari tertentu (0=Minggu .. 6=Sabtu) muncul pada setiap bulan di tahun tersebut.
 * Menggunakan kalender UTC murni agar konsisten di server maupun browser tanpa pergeseran zona waktu.
 */
export function hitungKalenderKasTahun(
  tahun: number,
  hariRutin: number = HARI_RUTIN_DEFAULT,
): KalenderTahunKas {
  const th = Number.isInteger(tahun) && tahun >= 2000 && tahun <= 2100 ? tahun : 2026;
  const hariTarget = Number.isInteger(hariRutin) && hariRutin >= 0 && hariRutin <= 6 ? hariRutin : HARI_RUTIN_DEFAULT;

  const mingguPerBulan: number[] = [];
  let totalMinggu = 0;

  for (let bulan = 0; bulan < 12; bulan++) {
    const jumlahHari = new Date(Date.UTC(th, bulan + 1, 0)).getUTCDate();
    let count = 0;
    for (let tgl = 1; tgl <= jumlahHari; tgl++) {
      const dow = new Date(Date.UTC(th, bulan, tgl)).getUTCDay();
      if (dow === hariTarget) count++;
    }
    mingguPerBulan.push(count);
    totalMinggu += count;
  }

  return {
    tahun: th,
    hariRutin: hariTarget,
    mingguPerBulan,
    totalMinggu,
  };
}

/**
 * Memecah total minggu terbayar pada suatu tahun ke masing-masing bulan (Jan..Des)
 * sesuai kapasitas minggu kalender tiap bulan (4 atau 5 minggu).
 */
export function rincianTerbayarPerBulan(
  mingguTerbayar: number,
  mingguPerBulan: number[],
): { bulanIdx: number; terbayar: number; kapasitas: number; penuh: boolean; sebagian: boolean }[] {
  let sisa = Math.max(0, Math.floor(mingguTerbayar));
  return mingguPerBulan.map((kapasitas, bulanIdx) => {
    const terbayar = Math.min(kapasitas, sisa);
    sisa = Math.max(0, sisa - terbayar);
    const penuh = kapasitas > 0 && terbayar >= kapasitas;
    const sebagian = terbayar > 0 && !penuh;
    return { bulanIdx, terbayar, kapasitas, penuh, sebagian };
  });
}
