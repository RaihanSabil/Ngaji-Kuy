import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { ambilProfil } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";

export const dynamic = "force-dynamic";

// Tabel yang dicadangkan beserta kolom pengurut agar pembacaan bertahap konsisten.
const TABEL: { nama: string; urut: string[]; kolom?: string }[] = [
  { nama: "kelompok", urut: ["id"] },
  { nama: "kategori", urut: ["id"] },
  { nama: "peserta", urut: ["id"] },
  { nama: "riwayat_kategori", urut: ["id"] },
  { nama: "sesi", urut: ["id"] },
  { nama: "peserta_sesi", urut: ["sesi_id", "peserta_id"] },
  { nama: "absensi", urut: ["id"] },
  { nama: "materi_sesi", urut: ["id"] },
  { nama: "target_materi", urut: ["id"] },
  { nama: "catatan_materi", urut: ["id"] },
  { nama: "mustin", urut: ["id"] },
  { nama: "mustin_poin", urut: ["id"] },
  { nama: "dokumentasi", urut: ["id"] },
  { nama: "kas_transaksi", urut: ["id"] },
  { nama: "kas_iuran_peserta", urut: ["id"] },
  { nama: "tabungan_qurban_transaksi", urut: ["id"] },
  { nama: "pengaturan", urut: ["kunci"] },
  { nama: "profil", urut: ["id"], kolom: "id, nama_pengguna, nama_lengkap, role_id, aktif, wajib_ganti_sandi, login_terakhir, dibuat_pada" },
];

export async function GET() {
  const profil = await ambilProfil();
  if (!profil || !profil.aktif || profil.peran !== "Admin") return new NextResponse("Tidak diizinkan", { status: 401 });

  const db = buatClientAdmin();
  const buku = new ExcelJS.Workbook();
  for (const t of TABEL) {
    const baris: Record<string, unknown>[] = [];
    for (let dari = 0; ; dari += 1000) {
      let kueri = db.from(t.nama).select(t.kolom ?? "*");
      for (const u of t.urut) kueri = kueri.order(u);
      const { data } = await kueri.range(dari, dari + 999);
      const bagian = (data ?? []) as unknown as Record<string, unknown>[];
      baris.push(...bagian);
      if (bagian.length < 1000) break;
    }
    const sheet = buku.addWorksheet(t.nama);
    const kolom = baris.length ? Object.keys(baris[0]) : [];
    sheet.columns = kolom.map((k) => ({ header: k, key: k, width: 22 }));
    baris.forEach((b) => sheet.addRow(kolom.map((k) => (b[k] !== null && typeof b[k] === "object" ? JSON.stringify(b[k]) : b[k]))));
    sheet.getRow(1).font = { bold: true };
    sheet.views = [{ state: "frozen", ySplit: 1 }];
  }

  await catatLog({ penggunaId: profil.id, aksi: "Mengunduh cadangan data" });
  const tanggal = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
  const isi = await buku.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(isi as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="cadangan-absensi-${tanggal}.xlsx"`,
    },
  });
}
