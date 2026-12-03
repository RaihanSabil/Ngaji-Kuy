import ExcelJS from "exceljs";
import { NextResponse, type NextRequest } from "next/server";
import { ambilProfil } from "@/lib/auth";
import { ambilLaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI } from "@/lib/materi";
import { sekarangWIB } from "@/lib/sesi";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const profil = await ambilProfil();
  if (!profil || !profil.aktif) return new NextResponse("Tidak diizinkan", { status: 401 });
  const param = request.nextUrl.searchParams.get("bulan") ?? "";
  const bulan = /^\d{4}-\d{2}$/.test(param) ? param : sekarangWIB().tanggal.slice(0, 7);
  const lap = await ambilLaporanBulanan(bulan);

  const buku = new ExcelJS.Workbook();
  const tebal = (sheet: ExcelJS.Worksheet) => { sheet.getRow(1).font = { bold: true }; sheet.views = [{ state: "frozen", ySplit: 1 }]; };

  const ring = buku.addWorksheet("Ringkasan");
  ring.columns = [{ header: "Kelompok", width: 14 }, { header: "Sesi", width: 8 }, { header: "Hadir", width: 8 }, { header: "Izin", width: 8 }, { header: "Sakit", width: 8 }, { header: "Alfa", width: 8 }, { header: "% Hadir", width: 10 }, { header: "Baik", width: 8 }, { header: "Cukup", width: 8 }, { header: "Kurang", width: 8 }, { header: "Sangat kurang", width: 14 }];
  lap.kelompok.forEach((k) => ring.addRow([k.kelompok, k.sesi, k.H, k.I, k.S, k.A, k.persen / 100, k.sebaran.Baik, k.sebaran.Cukup, k.sebaran.Kurang, k.sebaran["Sangat kurang"]]));
  ring.getColumn(7).numFmt = "0%";
  tebal(ring);
  ring.addRow([]);
  ring.addRow(["Sensus aktif", "Laki-laki", "Perempuan", "Total"]).font = { bold: true };
  lap.sensus.forEach((s) => ring.addRow([s.kategori, s.L, s.P, s.total]));

  lap.kelompok.forEach((k) => {
    const sh = buku.addWorksheet(k.kelompok.slice(0, 30));
    sh.columns = [{ header: "No", width: 6 }, { header: "Nama", width: 34 }, { header: "L/P", width: 6 }, { header: "Kategori", width: 12 }, { header: "Hadir", width: 8 }, { header: "Izin", width: 8 }, { header: "Sakit", width: 8 }, { header: "Alfa", width: 8 }, { header: "% Hadir", width: 10 }, { header: "Kriteria", width: 16 }];
    k.peserta.forEach((b, i) => sh.addRow([i + 1, b.nama, b.jk, b.kategori, b.H, b.I, b.S, b.A, b.persen / 100, b.kriteria]));
    sh.getColumn(9).numFmt = "0%";
    tebal(sh);
  });

  const ev = buku.addWorksheet("Event");
  ev.columns = [{ header: "Tanggal", width: 14 }, { header: "Judul", width: 40 }, { header: "Hadir", width: 8 }, { header: "Sasaran", width: 10 }];
  lap.event.forEach((e) => ev.addRow([e.tanggal, e.judul, e.hadir, e.sasaran]));
  tebal(ev);

  const mat = buku.addWorksheet("Materi");
  mat.columns = [{ header: "Kelompok", width: 12 }, { header: "Tanggal", width: 14 }, { header: "Jenis", width: 16 }, { header: "Judul atau bagian", width: 40 }, { header: "Halaman", width: 10 }, { header: "Penunjang", width: 30 }];
  Object.entries(lap.materi).forEach(([kel, daftar]) => daftar.forEach((m) => mat.addRow([kel, m.tanggal, LABEL_MATERI[m.jenis], m.judul, m.halaman ?? "", m.penunjang ?? ""])));
  mat.addRow([]);
  Object.entries(lap.target).forEach(([kel, t]) => { if (t) mat.addRow([kel, "Target " + t.periode, "", `Qur'an: ${t.quran || "-"} | Hadist: ${t.hadist || "-"}`]); });
  Object.entries(lap.catatan).forEach(([kel, c]) => { if (c) mat.addRow([kel, "Catatan tambahan", "", c]); });
  tebal(mat);

  const mus = buku.addWorksheet("Mustin PH");
  mus.columns = [{ header: "Tanggal", width: 14 }, { header: "Pokok masalah", width: 50 }, { header: "Penyelesaian", width: 50 }, { header: "Status", width: 16 }, { header: "Tindak lanjut", width: 30 }];
  lap.mustin.forEach((m) => m.poin.forEach((p) => mus.addRow([m.tanggal, p.pokok, p.penyelesaian, p.status, p.tindak])));
  tebal(mus);

  const isi = await buku.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(isi as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="laporan-${bulan}.xlsx"`,
    },
  });
}
