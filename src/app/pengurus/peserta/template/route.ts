import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { ambilProfil } from "@/lib/auth";

export async function GET() {
  const profil = await ambilProfil();
  if (!profil || !profil.aktif) return new NextResponse("Tidak diizinkan", { status: 401 });

  const buku = new ExcelJS.Workbook();
  const lembar = buku.addWorksheet("Peserta");
  lembar.columns = [
    { header: "nama lengkap", key: "nama", width: 34 },
    { header: "jenis kelamin", key: "jk", width: 16 },
    { header: "tanggal lahir", key: "tgl", width: 16, style: { numFmt: "yyyy-mm-dd" } },
    { header: "kategori", key: "kategori", width: 12 },
    { header: "nama orang tua", key: "ortu", width: 30 },
  ];
  lembar.getRow(1).font = { bold: true };
  lembar.views = [{ state: "frozen", ySplit: 1 }];

  for (let r = 2; r <= 1000; r++) {
    lembar.getCell(`B${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"L,P"'] };
    lembar.getCell(`D${r}`).dataValidation = { type: "list", allowBlank: true, formulae: ['"APR,AR,GPN-A,GPN-B"'] };
  }

  const petunjuk = buku.addWorksheet("Petunjuk");
  petunjuk.getColumn(1).width = 90;
  [
    "Isi data peserta di lembar 'Peserta' mulai dari baris kedua. Jangan ubah judul kolom.",
    "nama lengkap: wajib dan tidak boleh sama dengan peserta lain.",
    "jenis kelamin: L atau P.",
    "tanggal lahir: boleh kosong. Format yyyy-mm-dd, misalnya 2009-05-17.",
    "kategori: APR, AR, GPN-A, atau GPN-B.",
    "nama orang tua: boleh kosong (salah satu, utamanya ayah).",
    "Maksimal 1000 baris per impor.",
  ].forEach((teks) => petunjuk.addRow([teks]));

  const isi = await buku.xlsx.writeBuffer();
  return new NextResponse(new Uint8Array(isi as ArrayBuffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-peserta.xlsx"',
    },
  });
}
