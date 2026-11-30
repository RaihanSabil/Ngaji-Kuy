"use server";

import ExcelJS from "exceljs";
import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { validasiBaris, type BarisImpor } from "@/lib/peserta";
import { hariIniWIB } from "@/lib/waktu";

export type HasilPratinjau = { error?: string; baris?: BarisImpor[] } | undefined;
export type HasilSimpan = { error?: string; sukses?: boolean; jumlah?: number; dilewati?: number } | undefined;

const MAKS_BARIS = 1000;
const MAKS_BYTE = 2 * 1024 * 1024;

// Mengambil nilai teks atau tanggal dari sel Excel (termasuk rumus, teks kaya, dan tautan).
function nilaiSel(sel: ExcelJS.Cell): unknown {
  const v = sel.value as unknown;
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v;
  if (typeof v === "object") {
    const o = v as { richText?: { text: string }[]; result?: unknown; text?: unknown };
    if (Array.isArray(o.richText)) return o.richText.map((r) => r.text).join("");
    if (o.result !== undefined) return o.result;
    if (o.text !== undefined) return o.text;
    return "";
  }
  return v;
}

function cariKolom(judul: string[], ...kata: string[]): number {
  return judul.findIndex((j) => kata.some((k) => j.includes(k)));
}

async function namaTerdaftar(): Promise<Set<string>> {
  const db = buatClientAdmin();
  const { data } = await db.from("peserta").select("nama_lengkap").is("dihapus_pada", null);
  return new Set(((data ?? []) as { nama_lengkap: string }[]).map((p) => p.nama_lengkap.toLowerCase()));
}

export async function pratinjauImpor(_: HasilPratinjau, formData: FormData): Promise<HasilPratinjau> {
  await wajibLogin();
  const berkas = formData.get("berkas");
  if (!(berkas instanceof File) || berkas.size === 0) return { error: "Pilih berkas Excel (.xlsx) dulu." };
  if (berkas.size > MAKS_BYTE) return { error: "Berkas terlalu besar (maksimal 2 MB)." };

  const buku = new ExcelJS.Workbook();
  try {
    await buku.xlsx.load((await berkas.arrayBuffer()) as unknown as ExcelJS.Buffer);
  } catch {
    return { error: "Berkas tidak bisa dibaca. Pastikan formatnya .xlsx dan memakai template." };
  }
  const lembar = buku.worksheets[0];
  if (!lembar) return { error: "Berkas tidak berisi lembar kerja." };

  const judul: string[] = [];
  lembar.getRow(1).eachCell({ includeEmpty: true }, (sel, kolom) => {
    judul[kolom - 1] = String(nilaiSel(sel)).trim().toLowerCase();
  });
  const kNama = cariKolom(judul, "nama lengkap", "nama peserta");
  const kJk = cariKolom(judul, "jenis kelamin", "l/p");
  const kTgl = cariKolom(judul, "tanggal lahir", "tgl lahir");
  const kKat = cariKolom(judul, "kategori");
  const kOrtu = cariKolom(judul, "orang tua", "ortu", "ayah");
  if (kNama < 0 || kJk < 0 || kKat < 0) {
    return { error: "Judul kolom tidak dikenali. Gunakan template: nama lengkap, jenis kelamin, tanggal lahir, kategori, nama orang tua." };
  }

  const ambil = (baris: ExcelJS.Row, k: number) => (k < 0 ? "" : nilaiSel(baris.getCell(k + 1)));
  const hasil: BarisImpor[] = [];
  const ada = await namaTerdaftar();
  const dalamBerkas = new Set<string>();

  for (let r = 2; r <= lembar.rowCount; r++) {
    const baris = lembar.getRow(r);
    const mentah = {
      nama: ambil(baris, kNama),
      jk: ambil(baris, kJk),
      tgl: ambil(baris, kTgl),
      kategori: ambil(baris, kKat),
      ortu: ambil(baris, kOrtu),
    };
    if (Object.values(mentah).every((v) => String(v ?? "").trim() === "")) continue;
    if (hasil.length >= MAKS_BARIS) return { error: `Maksimal ${MAKS_BARIS} baris per impor.` };

    const b = validasiBaris(r, mentah);
    const kunci = b.nama.toLowerCase();
    if (b.nama) {
      if (ada.has(kunci)) b.galat.push("Nama sudah terdaftar");
      else if (dalamBerkas.has(kunci)) b.galat.push("Nama ganda di berkas");
      dalamBerkas.add(kunci);
    }
    hasil.push(b);
  }

  if (hasil.length === 0) return { error: "Tidak ada baris data. Isi data mulai dari baris kedua." };
  return { baris: hasil };
}

export async function simpanImpor(_: HasilSimpan, formData: FormData): Promise<HasilSimpan> {
  const pelaku = await wajibLogin();
  let mentah: BarisImpor[];
  try {
    mentah = JSON.parse(String(formData.get("data") ?? "[]")) as BarisImpor[];
  } catch {
    return { error: "Data pratinjau tidak terbaca. Unggah ulang berkasnya." };
  }
  if (!Array.isArray(mentah) || mentah.length === 0) return { error: "Tidak ada baris yang siap disimpan." };
  if (mentah.length > MAKS_BARIS) return { error: `Maksimal ${MAKS_BARIS} baris per impor.` };

  const db = buatClientAdmin();
  const { data: kat } = await db.from("kategori").select("id, nama");
  const petaKategori = new Map(((kat ?? []) as { id: number; nama: string }[]).map((k) => [k.nama, k.id]));
  const ada = await namaTerdaftar();
  const dalamBerkas = new Set<string>();

  const siap: { nama: string; jk: string; tgl: string | null; ortu: string; kategoriId: number }[] = [];
  for (const m of mentah) {
    const b = validasiBaris(m.nomor, { nama: m.nama, jk: m.jenis_kelamin, tgl: m.tanggal_lahir, kategori: m.kategori, ortu: m.nama_orang_tua });
    const kunci = b.nama.toLowerCase();
    if (b.galat.length > 0 || !b.jenis_kelamin || ada.has(kunci) || dalamBerkas.has(kunci)) continue;
    const kategoriId = petaKategori.get(b.kategori);
    if (!kategoriId) continue;
    dalamBerkas.add(kunci);
    siap.push({ nama: b.nama, jk: b.jenis_kelamin, tgl: b.tanggal_lahir, ortu: b.nama_orang_tua, kategoriId });
  }
  if (siap.length === 0) return { error: "Tidak ada baris valid untuk disimpan." };

  const { data: baru, error } = await db
    .from("peserta")
    .insert(
      siap.map((s) => ({
        nama_lengkap: s.nama,
        jenis_kelamin: s.jk,
        tanggal_lahir: s.tgl,
        nama_orang_tua: s.ortu || null,
        kategori_id: s.kategoriId,
      })),
    )
    .select("id");
  const ids = (baru ?? []) as { id: string }[];
  if (error || ids.length !== siap.length) return { error: "Impor belum tersimpan. Coba lagi." };

  await db.from("riwayat_kategori").insert(
    ids.map((p, i) => ({
      peserta_id: p.id,
      kategori_id: siap[i].kategoriId,
      tanggal_berlaku: hariIniWIB(),
      catatan: "Impor Excel",
      dibuat_oleh: pelaku.id,
    })),
  );
  await catatLog({ penggunaId: pelaku.id, aksi: "Impor peserta dari Excel", objek: "peserta", sesudah: { jumlah: siap.length } });
  revalidatePath("/pengurus/peserta");
  return { sukses: true, jumlah: siap.length, dilewati: mentah.length - siap.length };
}
