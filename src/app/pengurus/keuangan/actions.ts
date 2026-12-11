"use server";

import { revalidatePath } from "next/cache";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { sekarangWIB } from "@/lib/sesi";
import {
  ambilPengaturanKeuangan,
  type ItemTarifKategori,
  type RekeningTransfer,
} from "@/lib/keuangan";
import { HARI_RUTIN_DEFAULT, hitungKalenderKasTahun } from "@/lib/kalender-kas";

export type HasilKeuangan = { ok?: boolean; pesan?: string; error?: string };

const BUCKET_KEUANGAN = "keuangan";

function segarkan() {
  revalidatePath("/pengurus/keuangan");
  revalidatePath("/uang-kas");
}

// 1. Catat Pemasukan / Pengeluaran Buku Kas Umum
export async function catatKasUmum(data: {
  tipe: "masuk" | "keluar";
  tanggal: string;
  kategoriTransaksi: string;
  keterangan: string;
  nominal: number;
}): Promise<HasilKeuangan> {
  const profil = await wajibLogin();
  const nominal = Math.round(Number(data.nominal));
  const keterangan = String(data.keterangan ?? "").trim();
  const kategori = String(data.kategoriTransaksi ?? "").trim() || (data.tipe === "masuk" ? "Pemasukan Umum" : "Pengeluaran Umum");
  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(data.tanggal) ? data.tanggal : sekarangWIB().tanggal;
  const tahun = Number(tanggal.slice(0, 4));

  if (!keterangan) return { error: "Keterangan transaksi wajib diisi." };
  if (!Number.isFinite(nominal) || nominal <= 0) return { error: "Nominal harus lebih dari Rp 0." };

  const db = buatClientAdmin();
  const { error } = await db.from("kas_transaksi").insert({
    tanggal,
    tahun,
    tipe: data.tipe,
    sumber: "umum",
    kategori_transaksi: kategori,
    keterangan,
    nominal,
    dicatat_oleh: profil.id,
  });

  if (error) return { error: `Gagal menyimpan transaksi kas: ${error.message}` };
  segarkan();
  return { ok: true, pesan: data.tipe === "masuk" ? "Pemasukan kas dicatat." : "Pengeluaran kas dicatat." };
}

// 2. Bayar Iuran Mingguan Peserta (otomatis menyesuaikan jumlah hari Selasa pada kalender tiap tahun)
export async function bayarIuranPeserta(data: {
  pesertaId: string;
  pesertaNama: string;
  kategori: string;
  tahunMulai: number;
  jumlahMinggu: number;
  tarifMingguan: number;
  tanggal: string;
}): Promise<HasilKeuangan> {
  const profil = await wajibLogin();
  const jumlahMinggu = Math.round(Number(data.jumlahMinggu));
  const tarifMingguan = Math.round(Number(data.tarifMingguan));
  const tahunMulai = Math.round(Number(data.tahunMulai));
  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(data.tanggal) ? data.tanggal : sekarangWIB().tanggal;

  if (!data.pesertaId) return { error: "Peserta tidak valid." };
  if (!Number.isFinite(jumlahMinggu) || jumlahMinggu < 1 || jumlahMinggu > 144) {
    return { error: "Jumlah minggu harus antara 1 sampai 144 minggu." };
  }
  if (!Number.isFinite(tarifMingguan) || tarifMingguan <= 0) {
    return { error: "Tarif mingguan kategori belum diatur." };
  }

  const db = buatClientAdmin();

  // Ambil progres minggu peserta mulai dari tahunMulai ke depan
  const { data: rowsIuran, error: errAmbil } = await db
    .from("kas_iuran_peserta")
    .select("id, tahun, minggu_terbayar, total_nominal")
    .eq("peserta_id", data.pesertaId)
    .gte("tahun", tahunMulai)
    .order("tahun", { ascending: true });

  if (errAmbil) return { error: `Gagal membaca buku kas peserta: ${errAmbil.message}` };

  const petaTahun = new Map<number, { id?: string; minggu_terbayar: number; total_nominal: number }>();
  for (const r of (rowsIuran ?? []) as { id: string; tahun: number; minggu_terbayar: number; total_nominal: number }[]) {
    petaTahun.set(r.tahun, {
      id: r.id,
      minggu_terbayar: Number(r.minggu_terbayar) || 0,
      total_nominal: Number(r.total_nominal) || 0,
    });
  }

  let sisaMinggu = jumlahMinggu;
  let tahunCursor = tahunMulai;
  const upsertList: {
    peserta_id: string;
    tahun: number;
    minggu_terbayar: number;
    total_nominal: number;
    diubah_pada: string;
  }[] = [];

  while (sisaMinggu > 0) {
    const saatIni = petaTahun.get(tahunCursor) ?? { minggu_terbayar: 0, total_nominal: 0 };
    const kapasitasTahun = hitungKalenderKasTahun(tahunCursor, HARI_RUTIN_DEFAULT).totalMinggu;
    const slotTersisa = Math.max(0, kapasitasTahun - saatIni.minggu_terbayar);

    if (slotTersisa > 0) {
      const alokasi = Math.min(sisaMinggu, slotTersisa);
      upsertList.push({
        peserta_id: data.pesertaId,
        tahun: tahunCursor,
        minggu_terbayar: saatIni.minggu_terbayar + alokasi,
        total_nominal: saatIni.total_nominal + alokasi * tarifMingguan,
        diubah_pada: new Date().toISOString(),
      });
      sisaMinggu -= alokasi;
    }
    tahunCursor += 1;
  }

  const { error: errUpsert } = await db
    .from("kas_iuran_peserta")
    .upsert(upsertList, { onConflict: "peserta_id,tahun" });

  if (errUpsert) return { error: `Gagal memperbarui progres minggu peserta: ${errUpsert.message}` };

  const totalBayar = jumlahMinggu * tarifMingguan;
  const rincianTahun = upsertList.map((u) => `${u.tahun}`).join("/");

  const { error: errKas } = await db.from("kas_transaksi").insert({
    tanggal,
    tahun: tahunMulai,
    tipe: "masuk",
    sumber: "iuran",
    kategori_transaksi: "Iuran Kas Peserta",
    keterangan: `Iuran kas ${data.pesertaNama} (${data.kategori}) — ${jumlahMinggu} minggu (Buku ${rincianTahun})`,
    nominal: totalBayar,
    peserta_id: data.pesertaId,
    jumlah_minggu: jumlahMinggu,
    dicatat_oleh: profil.id,
  });

  if (errKas) return { error: `Progres tercatat, namun gagal masuk ke buku kas umum: ${errKas.message}` };

  segarkan();
  return {
    ok: true,
    pesan: `Pembayaran ${data.pesertaNama} (${jumlahMinggu} minggu = Rp ${totalBayar.toLocaleString("id-ID")}) berhasil dicatat.`,
  };
}

// 3. Hapus Transaksi Kas (jika sumber = 'iuran', otomatis kurangi minggu terbayar peserta)
export async function hapusKasTransaksi(id: string): Promise<HasilKeuangan> {
  await wajibLogin();
  if (!id) return { error: "ID transaksi tidak valid." };

  const db = buatClientAdmin();
  const { data: trx } = await db
    .from("kas_transaksi")
    .select("id, sumber, peserta_id, tahun, jumlah_minggu, nominal")
    .eq("id", id)
    .maybeSingle();

  if (!trx) return { error: "Transaksi tidak ditemukan." };

  const baris = trx as {
    id: string;
    sumber: string;
    peserta_id: string | null;
    tahun: number;
    jumlah_minggu: number;
    nominal: number;
  };

  if (baris.sumber === "iuran" && baris.peserta_id && baris.jumlah_minggu > 0) {
    const { data: rowsIuran } = await db
      .from("kas_iuran_peserta")
      .select("tahun, minggu_terbayar, total_nominal")
      .eq("peserta_id", baris.peserta_id)
      .gte("tahun", baris.tahun)
      .order("tahun", { ascending: false });

    let sisaKurang = baris.jumlah_minggu;
    let sisaNominal = baris.nominal;

    for (const r of (rowsIuran ?? []) as { tahun: number; minggu_terbayar: number; total_nominal: number }[]) {
      if (sisaKurang <= 0) break;
      const potongMinggu = Math.min(r.minggu_terbayar, sisaKurang);
      const potongNominal = Math.min(r.total_nominal, sisaNominal);
      await db
        .from("kas_iuran_peserta")
        .update({
          minggu_terbayar: Math.max(0, r.minggu_terbayar - potongMinggu),
          total_nominal: Math.max(0, r.total_nominal - potongNominal),
          diubah_pada: new Date().toISOString(),
        })
        .eq("peserta_id", baris.peserta_id)
        .eq("tahun", r.tahun);
      sisaKurang -= potongMinggu;
      sisaNominal -= potongNominal;
    }
  }

  const { error } = await db.from("kas_transaksi").delete().eq("id", id);
  if (error) return { error: `Gagal menghapus transaksi: ${error.message}` };

  segarkan();
  return { ok: true, pesan: "Transaksi kas berhasil dihapus." };
}

// 3b. Edit Transaksi Kas (baik kas umum maupun iuran peserta)
export async function editKasTransaksi(data: {
  id: string;
  tanggal: string;
  kategoriTransaksi: string;
  keterangan: string;
  nominal: number;
  jumlahMinggu?: number;
}): Promise<HasilKeuangan> {
  await wajibLogin();
  if (!data.id) return { error: "ID transaksi tidak valid." };

  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(data.tanggal) ? data.tanggal : sekarangWIB().tanggal;
  const keterangan = String(data.keterangan ?? "").trim();
  if (!keterangan) return { error: "Keterangan transaksi wajib diisi." };

  const db = buatClientAdmin();
  const { data: trx } = await db
    .from("kas_transaksi")
    .select("id, tipe, sumber, peserta_id, tahun, jumlah_minggu, nominal, kategori_transaksi")
    .eq("id", data.id)
    .maybeSingle();

  if (!trx) return { error: "Transaksi tidak ditemukan." };

  const baris = trx as {
    id: string;
    tipe: "masuk" | "keluar";
    sumber: string;
    peserta_id: string | null;
    tahun: number;
    jumlah_minggu: number;
    nominal: number;
    kategori_transaksi: string;
  };

  if (baris.sumber === "iuran" && baris.peserta_id && baris.jumlah_minggu > 0) {
    const mingguBaru = Math.round(Number(data.jumlahMinggu ?? baris.jumlah_minggu));
    if (!Number.isFinite(mingguBaru) || mingguBaru < 1 || mingguBaru > 144) {
      return { error: "Jumlah minggu harus antara 1 sampai 144 minggu." };
    }

    const tarifSatuan = Math.round(baris.nominal / baris.jumlah_minggu);
    const nominalBaru = mingguBaru * tarifSatuan;
    const selisihMinggu = mingguBaru - baris.jumlah_minggu;

    if (selisihMinggu > 0) {
      const { data: rowsIuran } = await db
        .from("kas_iuran_peserta")
        .select("tahun, minggu_terbayar, total_nominal")
        .eq("peserta_id", baris.peserta_id)
        .gte("tahun", baris.tahun)
        .order("tahun", { ascending: true });

      const petaTahun = new Map<number, { minggu_terbayar: number; total_nominal: number }>();
      for (const r of (rowsIuran ?? []) as { tahun: number; minggu_terbayar: number; total_nominal: number }[]) {
        petaTahun.set(r.tahun, {
          minggu_terbayar: Number(r.minggu_terbayar) || 0,
          total_nominal: Number(r.total_nominal) || 0,
        });
      }

      let sisaTambah = selisihMinggu;
      let tahunCursor = baris.tahun;
      const upsertList: {
        peserta_id: string;
        tahun: number;
        minggu_terbayar: number;
        total_nominal: number;
        diubah_pada: string;
      }[] = [];

      while (sisaTambah > 0) {
        const saatIni = petaTahun.get(tahunCursor) ?? { minggu_terbayar: 0, total_nominal: 0 };
        const kapasitasTahun = hitungKalenderKasTahun(tahunCursor, HARI_RUTIN_DEFAULT).totalMinggu;
        const slotTersisa = Math.max(0, kapasitasTahun - saatIni.minggu_terbayar);
        if (slotTersisa > 0) {
          const alokasi = Math.min(sisaTambah, slotTersisa);
          upsertList.push({
            peserta_id: baris.peserta_id,
            tahun: tahunCursor,
            minggu_terbayar: saatIni.minggu_terbayar + alokasi,
            total_nominal: saatIni.total_nominal + alokasi * tarifSatuan,
            diubah_pada: new Date().toISOString(),
          });
          sisaTambah -= alokasi;
        }
        tahunCursor += 1;
      }

      const { error: errUpsert } = await db
        .from("kas_iuran_peserta")
        .upsert(upsertList, { onConflict: "peserta_id,tahun" });
      if (errUpsert) return { error: `Gagal menyesuaikan progres minggu: ${errUpsert.message}` };
    } else if (selisihMinggu < 0) {
      const { data: rowsIuran } = await db
        .from("kas_iuran_peserta")
        .select("tahun, minggu_terbayar, total_nominal")
        .eq("peserta_id", baris.peserta_id)
        .gte("tahun", baris.tahun)
        .order("tahun", { ascending: false });

      let sisaKurang = Math.abs(selisihMinggu);
      let sisaNominal = Math.abs(nominalBaru - baris.nominal);

      for (const r of (rowsIuran ?? []) as { tahun: number; minggu_terbayar: number; total_nominal: number }[]) {
        if (sisaKurang <= 0) break;
        const potongMinggu = Math.min(r.minggu_terbayar, sisaKurang);
        const potongNominal = Math.min(r.total_nominal, sisaNominal);
        await db
          .from("kas_iuran_peserta")
          .update({
            minggu_terbayar: Math.max(0, r.minggu_terbayar - potongMinggu),
            total_nominal: Math.max(0, r.total_nominal - potongNominal),
            diubah_pada: new Date().toISOString(),
          })
          .eq("peserta_id", baris.peserta_id)
          .eq("tahun", r.tahun);
        sisaKurang -= potongMinggu;
        sisaNominal -= potongNominal;
      }
    }

    const { error } = await db
      .from("kas_transaksi")
      .update({
        tanggal,
        keterangan,
        jumlah_minggu: mingguBaru,
        nominal: nominalBaru,
      })
      .eq("id", data.id);

    if (error) return { error: `Gagal memperbarui transaksi iuran: ${error.message}` };
    segarkan();
    return { ok: true, pesan: "Catatan iuran kas berhasil diperbarui." };
  }

  const nominal = Math.round(Number(data.nominal));
  if (!Number.isFinite(nominal) || nominal <= 0) return { error: "Nominal harus lebih dari Rp 0." };

  const kategori =
    String(data.kategoriTransaksi ?? "").trim() ||
    baris.kategori_transaksi ||
    (baris.tipe === "masuk" ? "Pemasukan Umum" : "Pengeluaran Umum");
  const tahun = Number(tanggal.slice(0, 4));

  const { error } = await db
    .from("kas_transaksi")
    .update({
      tanggal,
      tahun,
      kategori_transaksi: kategori,
      keterangan,
      nominal,
    })
    .eq("id", data.id);

  if (error) return { error: `Gagal memperbarui transaksi kas: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Catatan transaksi kas berhasil diperbarui." };
}

// 4. Catat Setoran / Pengeluaran Pembelian Hewan pada Tabungan Qurban Bersama
export async function catatQurbanTransaksi(data: {
  tipe: "setor" | "keluar";
  tanggal: string;
  pesertaId?: string | null;
  namaPenyetor?: string;
  keterangan: string;
  nominal: number;
}): Promise<HasilKeuangan> {
  const profil = await wajibLogin();
  const nominal = Math.round(Number(data.nominal));
  const keterangan = String(data.keterangan ?? "").trim();
  const namaPenyetor = String(data.namaPenyetor ?? "").trim();
  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(data.tanggal) ? data.tanggal : sekarangWIB().tanggal;
  const tahun = Number(tanggal.slice(0, 4));

  if (!Number.isFinite(nominal) || nominal <= 0) {
    return { error: "Nominal harus lebih dari Rp 0." };
  }
  if (data.tipe === "keluar" && !keterangan) {
    return { error: "Keterangan pembelian hewan qurban wajib diisi." };
  }

  const ketFinal =
    keterangan ||
    (data.tipe === "setor"
      ? `Setoran Tabungan Qurban Bersama${namaPenyetor ? ` — ${namaPenyetor}` : ""}`
      : "Pembelian Hewan Qurban Bersama");

  const db = buatClientAdmin();
  const { error } = await db.from("tabungan_qurban_transaksi").insert({
    tanggal,
    tahun,
    tipe: data.tipe,
    peserta_id: data.tipe === "setor" && data.pesertaId ? data.pesertaId : null,
    nama_penyetor: data.tipe === "setor" ? namaPenyetor || "Hamba Allah" : null,
    keterangan: ketFinal,
    nominal,
    dicatat_oleh: profil.id,
  });

  if (error) return { error: `Gagal mencatat transaksi qurban: ${error.message}` };
  segarkan();
  return {
    ok: true,
    pesan:
      data.tipe === "setor"
        ? "Setoran Tabungan Qurban Bersama berhasil dicatat."
        : "Pengeluaran pembelian hewan qurban berhasil dicatat.",
  };
}

export async function hapusQurbanTransaksi(id: string): Promise<HasilKeuangan> {
  await wajibLogin();
  if (!id) return { error: "ID transaksi tidak valid." };
  const db = buatClientAdmin();
  const { error } = await db.from("tabungan_qurban_transaksi").delete().eq("id", id);
  if (error) return { error: `Gagal menghapus data tabungan qurban: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Catatan tabungan qurban dihapus." };
}

// 4b. Edit Catatan Tabungan Qurban Bersama
export async function editQurbanTransaksi(data: {
  id: string;
  tanggal: string;
  pesertaId?: string | null;
  namaPenyetor?: string;
  keterangan: string;
  nominal: number;
}): Promise<HasilKeuangan> {
  await wajibLogin();
  if (!data.id) return { error: "ID transaksi tidak valid." };

  const nominal = Math.round(Number(data.nominal));
  if (!Number.isFinite(nominal) || nominal <= 0) {
    return { error: "Nominal harus lebih dari Rp 0." };
  }

  const tanggal = /^\d{4}-\d{2}-\d{2}$/.test(data.tanggal) ? data.tanggal : sekarangWIB().tanggal;
  const tahun = Number(tanggal.slice(0, 4));
  const keterangan = String(data.keterangan ?? "").trim();
  const namaPenyetor = String(data.namaPenyetor ?? "").trim();

  const db = buatClientAdmin();
  const { data: existing } = await db
    .from("tabungan_qurban_transaksi")
    .select("id, tipe")
    .eq("id", data.id)
    .maybeSingle();

  if (!existing) return { error: "Catatan tabungan qurban tidak ditemukan." };
  const tipe = (existing as { tipe: "setor" | "keluar" }).tipe;

  if (tipe === "keluar" && !keterangan) {
    return { error: "Keterangan pembelian hewan qurban wajib diisi." };
  }

  const ketFinal =
    keterangan ||
    (tipe === "setor"
      ? `Setoran Tabungan Qurban Bersama${namaPenyetor ? ` — ${namaPenyetor}` : ""}`
      : "Pembelian Hewan Qurban Bersama");

  const { error } = await db
    .from("tabungan_qurban_transaksi")
    .update({
      tanggal,
      tahun,
      peserta_id: tipe === "setor" && data.pesertaId ? data.pesertaId : null,
      nama_penyetor: tipe === "setor" ? namaPenyetor || "Hamba Allah" : null,
      keterangan: ketFinal,
      nominal,
    })
    .eq("id", data.id);

  if (error) return { error: `Gagal memperbarui catatan qurban: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Catatan tabungan qurban berhasil diperbarui." };
}

// 5. Pengaturan Keuangan Terpadu
export async function simpanTarifKas(
  daftarTarif: Record<string, ItemTarifKategori>,
): Promise<HasilKeuangan> {
  await wajibLogin();
  const bersih: Record<string, ItemTarifKategori> = {};
  const legacyMap: Record<string, number> = {};

  for (const [k, v] of Object.entries(daftarTarif)) {
    const key = k.trim().toUpperCase();
    if (!key) continue;
    const nom = Math.max(0, Math.round(Number(v.nominal) || 0));
    bersih[key] = {
      kategori: key,
      nominal: nom,
      tampilPublik: Boolean(v.tampilPublik),
    };
    if (v.tampilPublik) {
      legacyMap[key] = nom;
    }
  }

  const db = buatClientAdmin();
  const { error } = await db.from("pengaturan").upsert(
    { kunci: "keuangan_tarif", nilai: bersih },
    { onConflict: "kunci" },
  );

  if (error) return { error: `Gagal menyimpan tarif kas: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Tarif mingguan & visibilitas halaman Bayar Uang Kas disimpan." };
}

export async function simpanTargetQurban(data: {
  judul: string;
  nominalTarget: number;
}): Promise<HasilKeuangan> {
  await wajibLogin();
  const judul = String(data.judul ?? "").trim() || "1 Ekor Sapi Qurban Bersama";
  const nominalTarget = Math.max(100000, Math.round(Number(data.nominalTarget) || 0));

  const db = buatClientAdmin();
  const { error } = await db.from("pengaturan").upsert(
    {
      kunci: "keuangan_qurban_target",
      nilai: { judul, nominalTarget },
    },
    { onConflict: "kunci" },
  );

  if (error) return { error: `Gagal menyimpan target qurban: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Target Tabungan Qurban Bersama berhasil diperbarui." };
}

export async function unggahQrisKeuangan(formData: FormData): Promise<HasilKeuangan & { url?: string }> {
  await wajibLogin();
  const berkas = formData.get("qris") as File | null;
  if (!berkas || berkas.size === 0) return { error: "Pilih file gambar QRIS terlebih dahulu." };
  if (berkas.size > 4 * 1024 * 1024) return { error: "Ukuran gambar QRIS maksimal 4 MB." };

  const tipe = berkas.type;
  if (!["image/png", "image/jpeg", "image/webp"].includes(tipe)) {
    return { error: "Format gambar harus PNG, JPG, atau WebP." };
  }

  const ext = tipe === "image/png" ? "png" : tipe === "image/webp" ? "webp" : "jpg";
  const namaObjek = `qris-merchant-${Date.now()}.${ext}`;
  const buffer = Buffer.from(await berkas.arrayBuffer());

  const db = buatClientAdmin();

  // Pastikan bucket publik 'keuangan' tersedia
  const { data: buckets } = await db.storage.listBuckets();
  if (!buckets?.some((b) => b.name === BUCKET_KEUANGAN)) {
    await db.storage.createBucket(BUCKET_KEUANGAN, { public: true });
  }

  const { error: errUpload } = await db.storage.from(BUCKET_KEUANGAN).upload(namaObjek, buffer, {
    contentType: tipe,
    upsert: true,
  });

  if (errUpload) return { error: `Gagal mengunggah gambar QRIS: ${errUpload.message}` };

  const { data: pub } = db.storage.from(BUCKET_KEUANGAN).getPublicUrl(namaObjek);
  const url = pub.publicUrl;

  const { error: errSet } = await db.from("pengaturan").upsert(
    { kunci: "keuangan_qris", nilai: url },
    { onConflict: "kunci" },
  );

  if (errSet) return { error: `Gambar terunggah, namun gagal menyimpan tautan QRIS: ${errSet.message}` };
  segarkan();
  return { ok: true, url, pesan: "Gambar QRIS merchant utama berhasil diperbarui." };
}

export async function hapusQrisKeuangan(): Promise<HasilKeuangan> {
  await wajibLogin();
  const db = buatClientAdmin();
  await db.from("pengaturan").upsert(
    { kunci: "keuangan_qris", nilai: "" },
    { onConflict: "kunci" },
  );
  segarkan();
  return { ok: true, pesan: "Gambar QRIS dikosongkan." };
}

export async function simpanRekeningKeuangan(daftar: RekeningTransfer[]): Promise<HasilKeuangan> {
  await wajibLogin();
  const bersih = daftar
    .map((r, i) => ({
      id: r.id || `rek-${Date.now()}-${i}`,
      bank: String(r.bank ?? "").trim(),
      nomor: String(r.nomor ?? "").trim(),
      atasNama: String(r.atasNama ?? "").trim(),
    }))
    .filter((r) => r.bank && r.nomor);

  const db = buatClientAdmin();
  const { error } = await db.from("pengaturan").upsert(
    { kunci: "keuangan_rekening", nilai: bersih },
    { onConflict: "kunci" },
  );

  if (error) return { error: `Gagal menyimpan daftar rekening: ${error.message}` };
  segarkan();
  return { ok: true, pesan: "Daftar rekening transfer berhasil disimpan." };
}
