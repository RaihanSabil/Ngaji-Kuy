"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { inputKelas, tombolSekunder, tombolUtama } from "@/components/gaya";
import type {
  DataKeuangan,
  ItemTarifKategori,
  PesertaKeuangan,
  RekeningTransfer,
  TransaksiKas,
  TransaksiQurban,
} from "@/lib/keuangan";
import {
  HARI_RUTIN_DEFAULT,
  NAMA_BULAN_PANJANG,
  NAMA_BULAN_PENDEK,
  hitungKalenderKasTahun,
  rincianTerbayarPerBulan,
} from "@/lib/kalender-kas";
import {
  bayarIuranPeserta,
  catatKasUmum,
  catatQurbanTransaksi,
  editKasTransaksi,
  editQurbanTransaksi,
  hapusKasTransaksi,
  hapusQrisKeuangan,
  hapusQurbanTransaksi,
  simpanRekeningKeuangan,
  simpanTargetQurban,
  simpanTarifKas,
  unggahQrisKeuangan,
} from "./actions";

function rp(angka: number): string {
  return `Rp ${Math.round(angka).toLocaleString("id-ID")}`;
}

function formatRibuanInput(nilai: string | number): string {
  const digit = String(nilai).replace(/\D/g, "");
  if (!digit) return "";
  const tanpaNolDepan = digit.replace(/^0+(?=\d)/, "");
  return tanpaNolDepan.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function parseRibuanInput(teks: string): number {
  const digit = String(teks).replace(/\D/g, "");
  return digit ? Number(digit) : 0;
}

function tanggalIndo(iso: string): string {
  if (!iso) return "-";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("id-ID", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function ringkasanProgresKalender(mingguTerbayar: number, mingguPerBulan: number[]) {
  const rincian = rincianTerbayarPerBulan(mingguTerbayar, mingguPerBulan);
  let bulanPenuh = 0;
  let mggParsial = 0;
  for (const item of rincian) {
    if (item.penuh) {
      bulanPenuh++;
    } else {
      mggParsial = item.terbayar;
      break;
    }
  }
  return { rincian, bulanPenuh, mggParsial };
}

function hitungStatusIuranPeserta(
  peserta: PesertaKeuangan,
  tahun: number,
  hariRutin: number = HARI_RUTIN_DEFAULT,
) {
  const kalTahunIni = hitungKalenderKasTahun(tahun, hariRutin);
  const kalTahunDepan = hitungKalenderKasTahun(tahun + 1, hariRutin);
  const targetTahunIni = kalTahunIni.totalMinggu;

  const mggTahunIni = peserta.perTahun[tahun]?.mingguTerbayar ?? 0;
  const mggTahunDepan = peserta.perTahun[tahun + 1]?.mingguTerbayar ?? 0;
  const totalSetorTahunIni = peserta.perTahun[tahun]?.totalNominal ?? 0;

  // Hitung total setor seluruh tahun
  const totalSetorSemuaTahun = Object.values(peserta.perTahun).reduce(
    (acc, cur) => acc + (cur?.totalNominal ?? 0),
    0,
  );

  const progresTahunIni = ringkasanProgresKalender(mggTahunIni, kalTahunIni.mingguPerBulan);

  if (mggTahunIni >= targetTahunIni && mggTahunDepan > 0) {
    const progresDepan = ringkasanProgresKalender(mggTahunDepan, kalTahunDepan.mingguPerBulan);
    const idxBulan = Math.min(11, progresDepan.bulanPenuh);
    const labelLunas =
      progresDepan.mggParsial === 0 && progresDepan.bulanPenuh > 0
        ? `Lunas s/d ${NAMA_BULAN_PANJANG[progresDepan.bulanPenuh - 1]} ${tahun + 1}`
        : `Lunas s/d Mgg ${progresDepan.mggParsial} ${NAMA_BULAN_PENDEK[idxBulan]} ${tahun + 1}`;
    return {
      jenis: "dimuka" as const,
      mggTahunIni,
      mggTahunDepan,
      targetTahunIni,
      mingguPerBulan: kalTahunIni.mingguPerBulan,
      rincianBulan: progresTahunIni.rincian,
      kurangMinggu: 0,
      labelPil: labelLunas,
      labelDimuka:
        progresDepan.bulanPenuh > 0 && progresDepan.mggParsial === 0
          ? `+${mggTahunDepan} minggu (${progresDepan.bulanPenuh} bln)`
          : `+${mggTahunDepan} minggu`,
      totalSetorTahunIni,
      totalSetorSemuaTahun,
    };
  }

  if (mggTahunIni >= targetTahunIni) {
    return {
      jenis: "lunas" as const,
      mggTahunIni,
      mggTahunDepan: 0,
      targetTahunIni,
      mingguPerBulan: kalTahunIni.mingguPerBulan,
      rincianBulan: progresTahunIni.rincian,
      kurangMinggu: 0,
      labelPil: `Lunas s/d Desember ${tahun}`,
      labelDimuka: null,
      totalSetorTahunIni,
      totalSetorSemuaTahun,
    };
  }

  const kurang = Math.max(0, targetTahunIni - mggTahunIni);
  if (mggTahunIni === 0) {
    return {
      jenis: "belum" as const,
      mggTahunIni: 0,
      mggTahunDepan: 0,
      targetTahunIni,
      mingguPerBulan: kalTahunIni.mingguPerBulan,
      rincianBulan: progresTahunIni.rincian,
      kurangMinggu: kurang,
      labelPil: `Belum Bayar (Kurang ${kurang} mgg)`,
      labelDimuka: null,
      totalSetorTahunIni,
      totalSetorSemuaTahun,
    };
  }

  const { bulanPenuh, mggParsial } = progresTahunIni;
  const labelPil =
    mggParsial === 0 && bulanPenuh > 0
      ? `Lunas s/d ${NAMA_BULAN_PANJANG[bulanPenuh - 1]} ${tahun} (Kurang ${kurang} mgg)`
      : `Lunas s/d Mgg ${mggParsial} ${NAMA_BULAN_PENDEK[Math.min(11, bulanPenuh)]} ${tahun} (Kurang ${kurang} mgg)`;

  return {
    jenis: "cicil" as const,
    mggTahunIni,
    mggTahunDepan: 0,
    targetTahunIni,
    mingguPerBulan: kalTahunIni.mingguPerBulan,
    rincianBulan: progresTahunIni.rincian,
    kurangMinggu: kurang,
    labelPil,
    labelDimuka: null,
    totalSetorTahunIni,
    totalSetorSemuaTahun,
  };
}

export default function KeuanganClient({ data }: { data: DataKeuangan }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Tab utama: 'kas' | 'qurban' | 'pengaturan'
  const [tabUtama, setTabUtama] = useState<"kas" | "qurban" | "pengaturan">("kas");
  // Sub-tab Uang Kas: 'peserta' | 'umum'
  const [subTabKas, setSubTabKas] = useState<"peserta" | "umum">("peserta");

  // Notifikasi toast ringan
  const [notif, setNotif] = useState<{ tipe: "sukses" | "error"; teks: string } | null>(null);
  const tampilNotif = (tipe: "sukses" | "error", teks: string) => {
    setNotif({ tipe, teks });
    setTimeout(() => setNotif(null), 4000);
  };

  // Filter Uang Kas Peserta
  const [filterKategori, setFilterKategori] = useState<string>("SEMUA");
  const [filterStatus, setFilterStatus] = useState<string>("SEMUA");
  const [cariPeserta, setCariPeserta] = useState<string>("");

  // Filter Buku Kas Umum
  const [filterTipeKas, setFilterTipeKas] = useState<"semua" | "masuk" | "keluar">("semua");
  const [cariKasUmum, setCariKasUmum] = useState<string>("");

  // Filter Tabungan Qurban
  const [filterTipeQurban, setFilterTipeQurban] = useState<"semua" | "setor" | "keluar">("semua");

  // Modal states
  const [modalBayar, setModalBayar] = useState<PesertaKeuangan | null>(null);
  const [bayarMingguStr, setBayarMingguStr] = useState<string>("1");
  const [bayarTanggal, setBayarTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));

  const [modalKartu, setModalKartu] = useState<PesertaKeuangan | null>(null);
  const [tahunKartu, setTahunKartu] = useState<number>(data.tahunAktif);
  const [rekeningTersalin, setRekeningTersalin] = useState<string | null>(null);

  const [modalKasUmum, setModalKasUmum] = useState<"masuk" | "keluar" | null>(null);
  const [editKasItem, setEditKasItem] = useState<TransaksiKas | null>(null);
  const [kasTanggal, setKasTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [kasKategori, setKasKategori] = useState<string>("");
  const [kasKeterangan, setKasKeterangan] = useState<string>("");
  const [kasNominalStr, setKasNominalStr] = useState<string>("");
  const [kasEditMingguStr, setKasEditMingguStr] = useState<string>("1");

  const [modalQurban, setModalQurban] = useState<"setor" | "keluar" | null>(null);
  const [editQurbanItem, setEditQurbanItem] = useState<TransaksiQurban | null>(null);
  const [qurbanTanggal, setQurbanTanggal] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [qurbanPesertaId, setQurbanPesertaId] = useState<string>("");
  const [qurbanNamaPenyetor, setQurbanNamaPenyetor] = useState<string>("");
  const [qurbanKeterangan, setQurbanKeterangan] = useState<string>("");
  const [qurbanNominalStr, setQurbanNominalStr] = useState<string>("");

  // Pengaturan Keuangan states
  const [formTarif, setFormTarif] = useState<Record<string, ItemTarifKategori>>(data.pengaturan.tarif);
  const [formTargetJudul, setFormTargetJudul] = useState<string>(data.pengaturan.targetQurban.judul);
  const [formTargetNominalStr, setFormTargetNominalStr] = useState<string>(
    formatRibuanInput(data.pengaturan.targetQurban.nominalTarget),
  );
  const [daftarRekening, setDaftarRekening] = useState<RekeningTransfer[]>(data.pengaturan.rekening);
  const [modalRekening, setModalRekening] = useState<RekeningTransfer | null>(null);
  const [rekBank, setRekBank] = useState<string>("");
  const [rekNomor, setRekNomor] = useState<string>("");
  const [rekAtasNama, setRekAtasNama] = useState<string>("");

  // Filter hanya 3 kategori tarif utama: APR, AR, GPN
  const daftarKategori = ["APR", "AR", "GPN"] as const;

  // Filter peserta
  const pesertaTersaring = useMemo(() => {
    return data.peserta.filter((p) => {
      const katNorm = p.kategori.toUpperCase() === "APR" ? "APR" : p.kategori.toUpperCase().startsWith("GPN") ? "GPN" : "AR";
      if (filterKategori !== "SEMUA" && katNorm !== filterKategori) return false;
      if (cariPeserta.trim() && !p.nama.toLowerCase().includes(cariPeserta.trim().toLowerCase())) {
        return false;
      }
      if (filterStatus !== "SEMUA") {
        const st = hitungStatusIuranPeserta(p, data.tahunAktif, data.hariRutinKas);
        const sudahLunas = st.jenis === "lunas" || st.jenis === "dimuka";
        if (filterStatus === "LUNAS" && !sudahLunas) return false;
        if (filterStatus === "BELUM_LUNAS" && sudahLunas) return false;
      }
      return true;
    });
  }, [data.peserta, data.tahunAktif, filterKategori, filterStatus, cariPeserta]);

  // Filter buku kas umum
  const kasUmumTersaring = useMemo(() => {
    return data.transaksiKasTahun.filter((t) => {
      if (filterTipeKas !== "semua" && t.tipe !== filterTipeKas) return false;
      if (
        cariKasUmum.trim() &&
        !t.keterangan.toLowerCase().includes(cariKasUmum.trim().toLowerCase()) &&
        !t.kategori_transaksi.toLowerCase().includes(cariKasUmum.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [data.transaksiKasTahun, filterTipeKas, cariKasUmum]);

  // Filter qurban
  const qurbanTersaring = useMemo(() => {
    return data.transaksiQurban.filter((q) => {
      if (filterTipeQurban !== "semua" && q.tipe !== filterTipeQurban) return false;
      return true;
    });
  }, [data.transaksiQurban, filterTipeQurban]);

  // Persentase progres tabungan qurban
  const persenQurban = useMemo(() => {
    const target = data.pengaturan.targetQurban.nominalTarget || 1;
    return Math.min(100, Math.round((data.totalSetorQurban / target) * 100));
  }, [data.totalSetorQurban, data.pengaturan.targetQurban.nominalTarget]);

  // Kategori yang dicentang tampil di halaman publik Bayar Uang Kas (urutan APR - AR - GPN)
  const kategoriPublikTampil = useMemo(() => {
    return (["APR", "AR", "GPN"] as const)
      .map((k) => formTarif[k])
      .filter((t): t is ItemTarifKategori => Boolean(t && t.tampilPublik));
  }, [formTarif]);

  const gantiTahunBuku = (tahunBaru: number) => {
    startTransition(() => {
      router.push(`/pengurus/keuangan?tahun=${tahunBaru}`);
    });
  };

  // Handlers
  const bukaModalBayar = (p: PesertaKeuangan) => {
    setModalBayar(p);
    setBayarMingguStr("1");
    setBayarTanggal(new Date().toISOString().slice(0, 10));
  };

  const bayarMingguAngka = parseRibuanInput(bayarMingguStr);

  const prosesBayarIuran = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalBayar) return;
    if (bayarMingguAngka < 1) {
      tampilNotif("error", "Jumlah minggu minimal 1.");
      return;
    }
    const target = modalBayar;
    startTransition(async () => {
      const res = await bayarIuranPeserta({
        pesertaId: target.id,
        pesertaNama: target.nama,
        kategori: target.kategori,
        tahunMulai: data.tahunAktif,
        jumlahMinggu: bayarMingguAngka,
        tarifMingguan: target.tarifMingguan,
        tanggal: bayarTanggal,
      });
      if (res.error) {
        tampilNotif("error", res.error);
      } else {
        setModalBayar(null);
        tampilNotif("sukses", res.pesan ?? "Iuran kas berhasil dicatat.");
        router.refresh();
      }
    });
  };

  const bukaModalKasUmum = (tipe: "masuk" | "keluar") => {
    setEditKasItem(null);
    setModalKasUmum(tipe);
    setKasTanggal(new Date().toISOString().slice(0, 10));
    setKasKategori(tipe === "masuk" ? "Infaq / Kotak Amal" : "Konsumsi Pengajian");
    setKasKeterangan("");
    setKasNominalStr("");
  };

  const bukaModalEditKas = (t: TransaksiKas) => {
    setEditKasItem(t);
    setModalKasUmum(t.tipe);
    setKasTanggal(t.tanggal);
    setKasKategori(t.kategori_transaksi);
    setKasKeterangan(t.keterangan);
    setKasNominalStr(formatRibuanInput(t.nominal));
    setKasEditMingguStr(formatRibuanInput(t.jumlah_minggu || 1));
  };

  const prosesKasUmum = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalKasUmum) return;
    startTransition(async () => {
      if (editKasItem) {
        const res = await editKasTransaksi({
          id: editKasItem.id,
          tanggal: kasTanggal,
          kategoriTransaksi: kasKategori,
          keterangan: kasKeterangan,
          nominal: parseRibuanInput(kasNominalStr),
          jumlahMinggu:
            editKasItem.sumber === "iuran" ? parseRibuanInput(kasEditMingguStr) : undefined,
        });
        if (res.error) {
          tampilNotif("error", res.error);
        } else {
          setModalKasUmum(null);
          setEditKasItem(null);
          tampilNotif("sukses", res.pesan ?? "Catatan kas diperbarui.");
          router.refresh();
        }
        return;
      }

      const res = await catatKasUmum({
        tipe: modalKasUmum,
        tanggal: kasTanggal,
        kategoriTransaksi: kasKategori,
        keterangan: kasKeterangan,
        nominal: parseRibuanInput(kasNominalStr),
      });
      if (res.error) {
        tampilNotif("error", res.error);
      } else {
        setModalKasUmum(null);
        tampilNotif("sukses", res.pesan ?? "Transaksi kas disimpan.");
        router.refresh();
      }
    });
  };

  const prosesHapusKas = (id: string) => {
    if (!window.confirm("Hapus catatan transaksi kas ini? Jika berasal dari iuran peserta, progres minggunya akan ikut dikurangi.")) {
      return;
    }
    startTransition(async () => {
      const res = await hapusKasTransaksi(id);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "Transaksi dihapus.");
        router.refresh();
      }
    });
  };

  const bukaModalQurban = (tipe: "setor" | "keluar") => {
    setEditQurbanItem(null);
    setModalQurban(tipe);
    setQurbanTanggal(new Date().toISOString().slice(0, 10));
    setQurbanPesertaId("");
    setQurbanNamaPenyetor("");
    setQurbanKeterangan("");
    setQurbanNominalStr("");
  };

  const bukaModalEditQurban = (q: TransaksiQurban) => {
    setEditQurbanItem(q);
    setModalQurban(q.tipe);
    setQurbanTanggal(q.tanggal);
    setQurbanPesertaId(q.peserta_id ?? "");
    setQurbanNamaPenyetor(q.nama_penyetor ?? "");
    setQurbanKeterangan(q.keterangan);
    setQurbanNominalStr(formatRibuanInput(q.nominal));
  };

  const prosesQurban = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalQurban) return;
    startTransition(async () => {
      if (editQurbanItem) {
        const res = await editQurbanTransaksi({
          id: editQurbanItem.id,
          tanggal: qurbanTanggal,
          pesertaId: qurbanPesertaId || null,
          namaPenyetor: qurbanNamaPenyetor,
          keterangan: qurbanKeterangan,
          nominal: parseRibuanInput(qurbanNominalStr),
        });
        if (res.error) {
          tampilNotif("error", res.error);
        } else {
          setModalQurban(null);
          setEditQurbanItem(null);
          tampilNotif("sukses", res.pesan ?? "Catatan tabungan qurban diperbarui.");
          router.refresh();
        }
        return;
      }

      const res = await catatQurbanTransaksi({
        tipe: modalQurban,
        tanggal: qurbanTanggal,
        pesertaId: qurbanPesertaId || null,
        namaPenyetor: qurbanNamaPenyetor,
        keterangan: qurbanKeterangan,
        nominal: parseRibuanInput(qurbanNominalStr),
      });
      if (res.error) {
        tampilNotif("error", res.error);
      } else {
        setModalQurban(null);
        tampilNotif("sukses", res.pesan ?? "Transaksi qurban tercatat.");
        router.refresh();
      }
    });
  };

  const prosesHapusQurban = (id: string) => {
    if (!window.confirm("Hapus catatan transaksi tabungan qurban ini?")) return;
    startTransition(async () => {
      const res = await hapusQurbanTransaksi(id);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "Catatan dihapus.");
        router.refresh();
      }
    });
  };

  const simpanPengaturanTarif = () => {
    startTransition(async () => {
      const tarifTiga: Record<string, ItemTarifKategori> = {
        APR: formTarif.APR ?? { kategori: "APR", nominal: 1000, tampilPublik: false },
        AR: formTarif.AR ?? { kategori: "AR", nominal: 2000, tampilPublik: true },
        GPN: formTarif.GPN ?? { kategori: "GPN", nominal: 3000, tampilPublik: true },
      };
      const res = await simpanTarifKas(tarifTiga);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "Tarif disimpan.");
        router.refresh();
      }
    });
  };

  const simpanPengaturanTargetQurban = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await simpanTargetQurban({
        judul: formTargetJudul,
        nominalTarget: parseRibuanInput(formTargetNominalStr),
      });
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "Target qurban disimpan.");
        router.refresh();
      }
    });
  };

  const handleUploadQris = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append("qris", file);
    startTransition(async () => {
      const res = await unggahQrisKeuangan(fd);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "QRIS diperbarui.");
        router.refresh();
      }
    });
  };

  const handleHapusQris = () => {
    if (!window.confirm("Hapus gambar QRIS saat ini?")) return;
    startTransition(async () => {
      const res = await hapusQrisKeuangan();
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "QRIS dihapus.");
        router.refresh();
      }
    });
  };

  const bukaModalTambahRekening = () => {
    setModalRekening({ id: "", bank: "", nomor: "", atasNama: "" });
    setRekBank("");
    setRekNomor("");
    setRekAtasNama("");
  };

  const bukaModalEditRekening = (r: RekeningTransfer) => {
    setModalRekening(r);
    setRekBank(r.bank);
    setRekNomor(r.nomor);
    setRekAtasNama(r.atasNama);
  };

  const simpanModalRekening = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rekBank.trim() || !rekNomor.trim()) return;
    const baru: RekeningTransfer[] = modalRekening?.id
      ? daftarRekening.map((item) =>
          item.id === modalRekening.id
            ? { ...item, bank: rekBank.trim(), nomor: rekNomor.trim(), atasNama: rekAtasNama.trim() }
            : item,
        )
      : [
          ...daftarRekening,
          {
            id: `rek-${Date.now()}`,
            bank: rekBank.trim(),
            nomor: rekNomor.trim(),
            atasNama: rekAtasNama.trim(),
          },
        ];

    setDaftarRekening(baru);
    setModalRekening(null);
    startTransition(async () => {
      const res = await simpanRekeningKeuangan(baru);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", res.pesan ?? "Rekening disimpan.");
        router.refresh();
      }
    });
  };

  const hapusRekeningItem = (id: string) => {
    if (!window.confirm("Hapus rekening tujuan ini?")) return;
    const baru = daftarRekening.filter((r) => r.id !== id);
    setDaftarRekening(baru);
    startTransition(async () => {
      const res = await simpanRekeningKeuangan(baru);
      if (res.error) tampilNotif("error", res.error);
      else {
        tampilNotif("sukses", "Rekening berhasil dihapus.");
        router.refresh();
      }
    });
  };

  const salinTeks = async (id: string, teks: string) => {
    try {
      await navigator.clipboard.writeText(teks);
      setRekeningTersalin(id);
      setTimeout(() => setRekeningTersalin(null), 2000);
    } catch {
      // Abaikan jika diblokir browser
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toast Notifikasi */}
      {notif && (
        <div
          role="status"
          className={`fixed right-4 top-4 z-50 rounded-2xl px-4 py-3 text-sm font-extrabold shadow-lg transition-all ${
            notif.tipe === "sukses"
              ? "bg-hijau text-white"
              : "bg-terakota text-white"
          }`}
        >
          {notif.teks}
        </div>
      )}

      {/* Header Halaman & Navigasi 3 Tab Utama */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-teks">Keuangan</h1>
          <p className="text-sm text-redup">
            Buku kas mingguan peserta, kas operasional, tabungan qurban bersama & pengaturan pembayaran
          </p>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 overflow-x-auto rounded-full bg-white p-1.5">
          <button
            type="button"
            onClick={() => setTabUtama("kas")}
            className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-extrabold transition xl:px-5 xl:text-sm ${
              tabUtama === "kas" ? "bg-hijau text-white" : "text-redup hover:text-teks"
            }`}
          >
            Uang Kas
          </button>
          <button
            type="button"
            onClick={() => setTabUtama("qurban")}
            className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-extrabold transition xl:px-5 xl:text-sm ${
              tabUtama === "qurban" ? "bg-hijau text-white" : "text-redup hover:text-teks"
            }`}
          >
            Tabungan Qurban
          </button>
          <button
            type="button"
            onClick={() => setTabUtama("pengaturan")}
            className={`min-h-10 shrink-0 whitespace-nowrap rounded-full px-4 text-xs font-extrabold transition xl:px-5 xl:text-sm ${
              tabUtama === "pengaturan" ? "bg-hijau text-white" : "text-redup hover:text-teks"
            }`}
          >
            Pengaturan Keuangan
          </button>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: UANG KAS (TERPISAH MUTLAK DARI TABUNGAN QURBAN)                */}
      {/* ===================================================================== */}
      {tabUtama === "kas" && (
        <div className="flex flex-col gap-5">
          {/* Bar Pemilih Tahun Buku (Dropdown) */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl bg-white px-5 py-3.5">
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-block size-2.5 rounded-full bg-hijau" />
              <span className="font-bold text-teks">
                Buku Kas & Iuran Mingguan (Kalender Selasa {data.tahunAktif} = {data.totalMingguTahunAktif} Minggu)
              </span>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-extrabold text-teks">
              <span>Tahun Buku:</span>
              <select
                value={data.tahunAktif}
                disabled={isPending}
                onChange={(e) => gantiTahunBuku(Number(e.target.value))}
                className="h-10 rounded-full border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua outline-none focus:border-hijau"
              >
                {data.daftarTahun.map((th) => (
                  <option key={th} value={th}>
                    {th}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* 3 Kartu Statistik Utama (Sesuai Referensi Gambar) */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Kartu 1: Total Saldo Kas Aktif (Hijau Zamrud Glossy) */}
            <div className="flex flex-col justify-between rounded-3xl bg-hijau p-6 text-white">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-white/80">
                  TOTAL SALDO KAS AKTIF
                </p>
                <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-white">
                  Tahun {data.tahunAktif}
                </span>
              </div>
              <p className="my-3 text-3xl font-extrabold tabular-nums tracking-tight">
                {rp(data.saldoKasKeseluruhan)}
              </p>
              <div className="flex items-center gap-2 text-xs text-white/85">
                <span className="inline-block size-2 rounded-full bg-emerald-300" />
                <span>Otomatis terhitung dari pemasukan & pengeluaran kas</span>
              </div>
            </div>

            {/* Kartu 2: Pemasukan Tahun Ini */}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-redup">
                  PEMASUKAN TAHUN {data.tahunAktif}
                </p>
                <span className="flex size-8 items-center justify-center rounded-xl bg-hijau-muda text-sm font-extrabold text-hijau-tua">
                  ↑
                </span>
              </div>
              <p className="my-3 text-3xl font-extrabold tabular-nums text-hijau">
                {rp(data.pemasukanTahunIni)}
              </p>
              <p className="text-xs text-redup">
                Termasuk <strong className="text-teks">{rp(data.pemasukanIuranTahunIni)}</strong> dari iuran peserta
              </p>
            </div>

            {/* Kartu 3: Pengeluaran Tahun Ini */}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-redup">
                  PENGELUARAN TAHUN {data.tahunAktif}
                </p>
                <span className="flex size-8 items-center justify-center rounded-xl bg-terakota-muda text-sm font-extrabold text-terakota">
                  ↓
                </span>
              </div>
              <p className="my-3 text-3xl font-extrabold tabular-nums text-terakota">
                {rp(data.pengeluaranTahunIni)}
              </p>
              <p className="text-xs text-redup">
                Konsumsi kajian, perlengkapan materi & operasional
              </p>
            </div>
          </div>

          {/* Sub-Tab Uang Kas & Tombol Aksi Cepat */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex gap-1.5 rounded-full bg-white p-1.5">
              <button
                type="button"
                onClick={() => setSubTabKas("peserta")}
                className={`min-h-10 rounded-full px-4 text-xs font-extrabold transition sm:text-sm ${
                  subTabKas === "peserta" ? "bg-hijau text-white" : "text-redup hover:text-teks"
                }`}
              >
                Buku Iuran Kas Peserta ({data.peserta.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTabKas("umum")}
                className={`min-h-10 rounded-full px-4 text-xs font-extrabold transition sm:text-sm ${
                  subTabKas === "umum" ? "bg-hijau text-white" : "text-redup hover:text-teks"
                }`}
              >
                Buku Kas Umum ({data.transaksiKasTahun.length})
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => bukaModalKasUmum("masuk")}
                className="inline-flex h-11 items-center rounded-full bg-hijau px-5 text-sm font-extrabold text-white"
              >
                + Catat Pemasukan
              </button>
              <button
                type="button"
                onClick={() => bukaModalKasUmum("keluar")}
                className={tombolSekunder}
              >
                - Catat Pengeluaran
              </button>
            </div>
          </div>

          {/* SUB-TAB A: BUKU IURAN KAS PESERTA (PER MINGGU) */}
          {subTabKas === "peserta" && (
            <div className="flex flex-col gap-4">
              {/* Filter Bar & Legenda Status */}
              <div className="flex flex-col gap-3 rounded-3xl bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-wrap gap-2.5">
                  <select
                    value={filterKategori}
                    onChange={(e) => setFilterKategori(e.target.value)}
                    className="h-11 rounded-full border-[1.5px] border-garis bg-white px-4 text-sm font-bold text-teks outline-none focus:border-hijau"
                  >
                    <option value="SEMUA">Semua Kategori</option>
                    {daftarKategori.map((k) => (
                      <option key={k} value={k}>
                        Kategori {k}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="h-11 rounded-full border-[1.5px] border-garis bg-white px-4 text-sm font-bold text-teks outline-none focus:border-hijau"
                  >
                    <option value="SEMUA">Semua Status Bayar</option>
                    <option value="LUNAS">Lunas</option>
                    <option value="BELUM_LUNAS">Belum Lunas</option>
                  </select>

                  <input
                    type="search"
                    value={cariPeserta}
                    onChange={(e) => setCariPeserta(e.target.value)}
                    placeholder="Cari nama peserta..."
                    className="h-11 min-w-[200px] flex-1 rounded-full border-[1.5px] border-garis bg-white px-4 text-sm outline-none focus:border-hijau"
                  />
                </div>

                {/* Legenda Warna */}
                <div className="flex flex-wrap items-center gap-3 px-1 text-xs font-bold text-redup">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-emerald-600" /> Lunas
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-amber-400" /> Cicil
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm border border-garis bg-white" /> Belum
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-sm bg-sky-500" /> Dimuka
                  </span>
                </div>
              </div>

              {/* Grid Kartu Peserta */}
              {pesertaTersaring.length === 0 ? (
                <div className="rounded-3xl bg-white p-8 text-center text-sm text-redup">
                  Tidak ada peserta aktif yang sesuai dengan filter pencarian.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  {pesertaTersaring.map((p) => {
                    const st = hitungStatusIuranPeserta(p, data.tahunAktif, data.hariRutinKas);
                    const warnaPil =
                      st.jenis === "dimuka"
                        ? "bg-sky-50 text-sky-800 border-sky-200"
                        : st.jenis === "lunas"
                          ? "bg-hijau-muda text-hijau-tua border-emerald-200"
                          : st.jenis === "cicil"
                            ? "bg-kuning-muda text-kuning-tua border-amber-200"
                            : "bg-terakota-muda text-terakota border-rose-200";

                    return (
                      <article
                        key={p.id}
                        className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5"
                      >
                        {/* Baris Atas: Nama, Kategori Tarif & Pil Status */}
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-lg font-extrabold leading-snug text-teks">
                              {p.nama}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-kuning-muda px-3 py-0.5 text-xs font-extrabold text-kuning-tua">
                                {p.kategori} · {rp(p.tarifMingguan)}/mgg
                              </span>
                              <span className="text-xs font-semibold text-redup">{p.kelompok}</span>
                            </div>
                          </div>

                          <span
                            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-extrabold ${warnaPil}`}
                          >
                            {st.labelPil}
                          </span>
                        </div>

                        {/* Baris Tengah: Progres 12 Bulan sesuai Kalender Selasa */}
                        <div>
                          <div className="mb-2 flex items-center justify-between text-xs font-bold">
                            <span className="text-redup">
                              Buku Kas Tahun {data.tahunAktif} (Kalender Selasa)
                            </span>
                            <span className="font-extrabold tabular-nums text-hijau-tua">
                              {st.mggTahunIni}/{st.targetTahunIni} mgg
                            </span>
                          </div>

                          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                            {NAMA_BULAN_PENDEK.map((bln, idx) => {
                              const infoBulan = st.rincianBulan[idx];
                              const terbayarBulanIni = infoBulan?.terbayar ?? 0;
                              const kapasitasBulanIni = infoBulan?.kapasitas ?? 4;
                              const penuh = infoBulan?.penuh ?? false;
                              const sebagian = infoBulan?.sebagian ?? false;

                              return (
                                <div
                                  key={bln}
                                  title={`${NAMA_BULAN_PANJANG[idx]} ${data.tahunAktif}: ${terbayarBulanIni}/${kapasitasBulanIni} minggu (Selasa)`}
                                  className={`flex flex-col items-center justify-center rounded-2xl py-1.5 text-center ${
                                    penuh
                                      ? "bg-emerald-600 text-white"
                                      : sebagian
                                        ? "bg-amber-400 text-slate-900"
                                        : "border border-garis/80 bg-white/60 text-redup"
                                  }`}
                                >
                                  <span className="text-[11px] font-extrabold leading-tight">
                                    {bln}
                                  </span>
                                  <span className="mt-0.5 text-[10px] font-bold leading-none">
                                    {penuh ? "✓" : `${terbayarBulanIni}/${kapasitasBulanIni}`}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {/* Banner Bayar Dimuka jika sudah melunasi tahun berikutnya */}
                          {st.labelDimuka && (
                            <div className="mt-2.5 flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50/80 px-3.5 py-2 text-xs font-extrabold text-sky-900">
                              <span>Saldo Bayar Dimuka ({data.tahunAktif + 1})</span>
                              <span>{st.labelDimuka}</span>
                            </div>
                          )}
                        </div>

                        {/* Baris Bawah: Total Setor & Tombol Kartu / + Bayar */}
                        <div className="flex items-center justify-between gap-2 border-t border-garis/50 pt-3">
                          <div className="text-xs text-redup">
                            Total setor kas:{" "}
                            <strong className="text-sm font-extrabold text-teks">
                              {rp(st.totalSetorSemuaTahun)}
                            </strong>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setModalKartu(p);
                                setTahunKartu(data.tahunAktif);
                              }}
                              className="inline-flex h-10 items-center rounded-full border-[1.5px] border-garis bg-white px-4 text-xs font-extrabold text-hijau-tua hover:border-hijau"
                            >
                              Kartu
                            </button>
                            <button
                              type="button"
                              onClick={() => bukaModalBayar(p)}
                              className="inline-flex h-10 items-center rounded-full bg-hijau px-4 text-xs font-extrabold text-white"
                            >
                              + Bayar
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB B: BUKU KAS UMUM (PEMASUKAN & PENGELUARAN) */}
          {subTabKas === "umum" && (
            <div className="flex flex-col gap-4 rounded-3xl bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ["semua", "Semua Mutasi"],
                      ["masuk", "Pemasukan"],
                      ["keluar", "Pengeluaran"],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setFilterTipeKas(val)}
                      className={`h-9 rounded-full px-4 text-xs font-extrabold transition ${
                        filterTipeKas === val
                          ? "bg-hijau text-white"
                          : "border border-garis bg-white text-redup"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>

                <input
                  type="search"
                  value={cariKasUmum}
                  onChange={(e) => setCariKasUmum(e.target.value)}
                  placeholder="Cari keterangan mutasi kas..."
                  className="h-10 w-full rounded-full border-[1.5px] border-garis bg-white px-4 text-sm outline-none focus:border-hijau sm:w-72"
                />
              </div>

              {kasUmumTersaring.length === 0 ? (
                <p className="py-8 text-center text-sm text-redup">
                  Belum ada catatan transaksi kas pada tahun buku {data.tahunAktif}.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-garis/60 text-xs uppercase text-redup">
                        <th className="px-3 py-3">Tanggal</th>
                        <th className="px-3 py-3">Kategori</th>
                        <th className="px-3 py-3">Keterangan</th>
                        <th className="px-3 py-3 text-right">Nominal</th>
                        <th className="px-3 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-garis/40">
                      {kasUmumTersaring.map((t) => (
                        <tr key={t.id} className="hover:bg-white/60">
                          <td className="whitespace-nowrap px-3 py-3.5 text-xs font-bold text-redup">
                            {tanggalIndo(t.tanggal)}
                          </td>
                          <td className="px-3 py-3.5">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                                t.tipe === "masuk"
                                  ? "bg-hijau-muda text-hijau-tua"
                                  : "bg-terakota-muda text-terakota"
                              }`}
                            >
                              {t.kategori_transaksi}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 font-semibold text-teks">{t.keterangan}</td>
                          <td
                            className={`whitespace-nowrap px-3 py-3.5 text-right font-extrabold tabular-nums ${
                              t.tipe === "masuk" ? "text-hijau" : "text-terakota"
                            }`}
                          >
                            {t.tipe === "masuk" ? "+" : "-"} {rp(t.nominal)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-right">
                            <div className="inline-flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() => bukaModalEditKas(t)}
                                className="text-xs font-extrabold text-hijau-tua hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => prosesHapusKas(t.id)}
                                className="text-xs font-extrabold text-terakota hover:underline"
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: TABUNGAN QURBAN BERSAMA (TERPISAH MUTLAK DARI UANG KAS)         */}
      {/* ===================================================================== */}
      {tabUtama === "qurban" && (
        <div className="flex flex-col gap-5">
          {/* 3 Kartu Ringkasan Tabungan Qurban Bersama */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Kartu 1: Sisa Saldo Tabungan Qurban Bersama */}
            <div className="flex flex-col justify-between rounded-3xl bg-hijau p-6 text-white">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-white/80">
                  SISA SALDO TABUNGAN QURBAN BERSAMA
                </p>
                <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold">
                  Kolektif
                </span>
              </div>

              <p className="my-3 text-3xl font-extrabold tabular-nums">
                {rp(data.saldoQurbanBersama)}
              </p>

              {/* Progress Bar Target Hewan Qurban */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-white/90">
                  <span className="font-bold">{data.pengaturan.targetQurban.judul}</span>
                  <span className="font-extrabold">{persenQurban}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-emerald-300 transition-all"
                    style={{ width: `${persenQurban}%` }}
                  />
                </div>
                <p className="text-[11px] text-white/80">
                  Target dana: {rp(data.pengaturan.targetQurban.nominalTarget)} (dapat diatur di Pengaturan Keuangan)
                </p>
              </div>
            </div>

            {/* Kartu 2: Total Terkumpul Bersama */}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-redup">
                  TOTAL TERKUMPUL BERSAMA
                </p>
                <span className="flex size-8 items-center justify-center rounded-xl bg-hijau-muda text-sm font-extrabold text-hijau-tua">
                  ↑
                </span>
              </div>
              <p className="my-3 text-3xl font-extrabold tabular-nums text-hijau">
                {rp(data.totalSetorQurban)}
              </p>
              <p className="text-xs text-redup">
                Tabungan sukarela bersama tanpa patokan mingguan/bulanan
              </p>
            </div>

            {/* Kartu 3: Terpakai Beli Hewan Qurban */}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-redup">
                  TERPAKAI BELI HEWAN QURBAN
                </p>
                <span className="flex size-8 items-center justify-center rounded-xl bg-kuning-muda text-sm font-extrabold text-kuning-tua">
                  🐄
                </span>
              </div>
              <p className="my-3 text-3xl font-extrabold tabular-nums text-kuning-tua">
                {rp(data.totalKeluarQurban)}
              </p>
              <p className="text-xs text-redup">
                Realisasi dana tabungan untuk pembelian hewan qurban bersama
              </p>
            </div>
          </div>

          {/* Tombol Aksi Tabungan Qurban Bersama */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5 rounded-full bg-white p-1.5">
              {(
                [
                  ["semua", "Semua Riwayat"],
                  ["setor", "Setoran Tabungan"],
                  ["keluar", "Pembelian Hewan Qurban"],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilterTipeQurban(val)}
                  className={`h-9 rounded-full px-4 text-xs font-extrabold transition ${
                    filterTipeQurban === val ? "bg-hijau text-white" : "text-redup hover:text-teks"
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => bukaModalQurban("setor")}
                className="inline-flex h-11 items-center rounded-full bg-hijau px-5 text-sm font-extrabold text-white"
              >
                + Catat Setoran Tabungan
              </button>
              <button
                type="button"
                onClick={() => bukaModalQurban("keluar")}
                className={tombolSekunder}
              >
                - Catat Pengeluaran Hewan Qurban
              </button>
            </div>
          </div>

          {/* Tabel Riwayat Tabungan Qurban Bersama */}
          <div className="rounded-3xl bg-white p-5">
            {qurbanTersaring.length === 0 ? (
              <p className="py-8 text-center text-sm text-redup">
                Belum ada transaksi pada Tabungan Qurban Bersama.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-garis/60 text-xs uppercase text-redup">
                      <th className="px-3 py-3">Tanggal</th>
                      <th className="px-3 py-3">Jenis</th>
                      <th className="px-3 py-3">Penyetor / Keterangan</th>
                      <th className="px-3 py-3 text-right">Nominal</th>
                      <th className="px-3 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-garis/40">
                    {qurbanTersaring.map((q) => (
                      <tr key={q.id} className="hover:bg-white/60">
                        <td className="whitespace-nowrap px-3 py-3.5 text-xs font-bold text-redup">
                          {tanggalIndo(q.tanggal)}
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                              q.tipe === "setor"
                                ? "bg-hijau-muda text-hijau-tua"
                                : "bg-kuning-muda text-kuning-tua"
                            }`}
                          >
                            {q.tipe === "setor" ? "Setoran Bersama" : "Beli Hewan Qurban"}
                          </span>
                        </td>
                        <td className="px-3 py-3.5">
                          {q.nama_penyetor && (
                            <p className="font-extrabold text-teks">{q.nama_penyetor}</p>
                          )}
                          <p className="text-xs text-redup">{q.keterangan}</p>
                        </td>
                        <td
                          className={`whitespace-nowrap px-3 py-3.5 text-right font-extrabold tabular-nums ${
                            q.tipe === "setor" ? "text-hijau" : "text-kuning-tua"
                          }`}
                        >
                          {q.tipe === "setor" ? "+" : "-"} {rp(q.nominal)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-right">
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => bukaModalEditQurban(q)}
                              className="text-xs font-extrabold text-hijau-tua hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => prosesHapusQurban(q.id)}
                              className="text-xs font-extrabold text-terakota hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: PENGATURAN KEUANGAN (4 KARTU TERPISAH)                         */}
      {/* ===================================================================== */}
      {tabUtama === "pengaturan" && (
        <div className="flex flex-col gap-5">
          {/* KARTU 1: NOMINAL IURAN KAS MINGGUAN & CEKLIS HALAMAN PUBLIK */}
          <section className="rounded-3xl bg-white p-6">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-teks">
                1. Nominal Iuran Kas Mingguan per Kategori
              </h2>
              <p className="text-xs text-redup">
                Tarif berlaku pada seluruh kartu peserta pengurus. Centang kategori yang ingin ditampilkan pada halaman publik{" "}
                <strong className="text-teks">Bayar Uang Kas</strong>.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {(["APR", "AR", "GPN"] as const).map((kat) => {
                const item = formTarif[kat] ?? {
                  kategori: kat,
                  nominal: kat === "GPN" ? 3000 : kat === "AR" ? 2000 : 1000,
                  tampilPublik: kat !== "APR",
                };

                return (
                  <div
                    key={kat}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-garis/80 bg-white/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold text-hijau-tua">{kat}</span>
                        <span className="text-xs font-bold text-redup">/ minggu</span>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-sm font-extrabold text-redup">Rp</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="0"
                          value={formatRibuanInput(item.nominal)}
                          onChange={(e) =>
                            setFormTarif((prev) => ({
                              ...prev,
                              [kat]: {
                                ...item,
                                nominal: parseRibuanInput(e.target.value),
                              },
                            }))
                          }
                          className={inputKelas}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-bold text-teks">
                      <input
                        type="checkbox"
                        checked={item.tampilPublik}
                        onChange={(e) =>
                          setFormTarif((prev) => ({
                            ...prev,
                            [kat]: { ...item, tampilPublik: e.target.checked },
                          }))
                        }
                        className="size-4 accent-hijau"
                      />
                      <span>Tampilkan di halaman Bayar Uang Kas</span>
                    </label>
                  </div>
                );
              })}
            </div>

            {/* Pratinjau Langsung Banner Halaman Publik */}
            <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl bg-hijau-muda/70 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-hijau-tua">
                  Pratinjau Banner Halaman Publik (Bayar Uang Kas)
                </p>
                <p className="mt-1 text-sm font-extrabold text-teks">
                  {kategoriPublikTampil.length > 0
                    ? kategoriPublikTampil
                        .map((k) => `${k.kategori}: ${rp(k.nominal)}`)
                        .join(" · ")
                    : "Belum ada kategori yang dicentang untuk halaman publik"}
                </p>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={simpanPengaturanTarif}
                className={tombolUtama}
              >
                {isPending ? "Menyimpan..." : "Simpan Tarif Mingguan"}
              </button>
            </div>
          </section>

          {/* KARTU 2: TARGET TABUNGAN QURBAN BERSAMA */}
          <section className="rounded-3xl bg-white p-6">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-teks">
                2. Target Tabungan Qurban Bersama
              </h2>
              <p className="text-xs text-redup">
                Atur nama program hewan qurban bersama dan target nominal dana yang ingin dicapai.
              </p>
            </div>

            <form
              onSubmit={simpanPengaturanTargetQurban}
              className="grid grid-cols-1 gap-4 md:grid-cols-3 md:items-end"
            >
              <label className="flex flex-col gap-1.5 text-sm font-bold">
                <span>Nama Program / Hewan Qurban</span>
                <input
                  type="text"
                  required
                  value={formTargetJudul}
                  onChange={(e) => setFormTargetJudul(e.target.value)}
                  placeholder="Contoh: 1 Ekor Sapi Qurban Bersama"
                  className={inputKelas}
                />
              </label>

              <label className="flex flex-col gap-1.5 text-sm font-bold">
                <span>Target Nominal Dana (Rp)</span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="Contoh: 21.000.000"
                  value={formTargetNominalStr}
                  onChange={(e) => setFormTargetNominalStr(formatRibuanInput(e.target.value))}
                  className={inputKelas}
                />
              </label>

              <div>
                <button type="submit" disabled={isPending} className={`${tombolUtama} w-full`}>
                  {isPending ? "Menyimpan..." : "Simpan Target Qurban"}
                </button>
              </div>
            </form>
          </section>

          {/* KARTU 3: QRIS MERCHANT UTAMA (TERPISAH DARI KARTU 4) */}
          <section className="rounded-3xl bg-white p-6">
            <div className="mb-4">
              <h2 className="text-lg font-extrabold text-teks">3. QRIS Merchant Utama</h2>
              <p className="text-xs text-redup">
                Gambar QRIS ini ditampilkan pada halaman Bayar Uang Kas dan kartu informasi pembayaran peserta.
              </p>
            </div>

            <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
              <div className="flex size-44 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-garis bg-white p-2">
                {data.pengaturan.qrisUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.pengaturan.qrisUrl}
                    alt="QRIS Merchant Utama"
                    className="size-full rounded-xl object-contain"
                  />
                ) : (
                  <span className="px-3 text-center text-xs font-bold text-redup">
                    Belum ada gambar QRIS
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap gap-2.5">
                  <label className="inline-flex h-11 cursor-pointer items-center rounded-full bg-hijau px-5 text-sm font-extrabold text-white">
                    <span>Unggah / Ganti QRIS</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleUploadQris}
                      className="hidden"
                    />
                  </label>

                  {data.pengaturan.qrisUrl && (
                    <button
                      type="button"
                      onClick={handleHapusQris}
                      disabled={isPending}
                      className={tombolSekunder}
                    >
                      Hapus QRIS
                    </button>
                  )}
                </div>
                <p className="text-xs text-redup">
                  Format PNG, JPG, atau WebP (maksimal 4 MB). Perubahan otomatis tersinkronisasi ke halaman Bayar Uang Kas.
                </p>
              </div>
            </div>
          </section>

          {/* KARTU 4: DAFTAR REKENING TRANSFER PEMBAYARAN (TERPISAH DARI KARTU 3) */}
          <section className="rounded-3xl bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-teks">
                  4. Daftar Rekening Transfer Pembayaran
                </h2>
                <p className="text-xs text-redup">
                  Tambahkan satu atau beberapa nomor rekening / e-wallet tujuan transfer kas & tabungan qurban.
                </p>
              </div>

              <button
                type="button"
                onClick={bukaModalTambahRekening}
                className="inline-flex h-11 items-center rounded-full bg-hijau px-5 text-sm font-extrabold text-white"
              >
                + Tambah Rekening
              </button>
            </div>

            {daftarRekening.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-garis p-6 text-center text-sm text-redup">
                Belum ada rekening transfer yang terdaftar. Klik <strong>+ Tambah Rekening</strong> untuk menambahkan.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {daftarRekening.map((rek) => (
                  <div
                    key={rek.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-garis/80 bg-white/75 p-4"
                  >
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wide text-hijau-tua">
                        {rek.bank}
                      </p>
                      <p className="mt-0.5 font-mono text-base font-extrabold text-teks">
                        {rek.nomor}
                      </p>
                      {rek.atasNama && (
                        <p className="text-xs font-semibold text-redup">a.n. {rek.atasNama}</p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => bukaModalEditRekening(rek)}
                        className="rounded-full border border-garis bg-white px-3.5 py-1.5 text-xs font-extrabold text-teks hover:border-hijau"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => hapusRekeningItem(rek.id)}
                        className="rounded-full bg-terakota-muda px-3.5 py-1.5 text-xs font-extrabold text-terakota"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: BAYAR IURAN KAS PESERTA (PER MINGGU)                         */}
      {/* ===================================================================== */}
      {modalBayar && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
          onClick={() => setModalBayar(null)}
        >
          <form
            onSubmit={prosesBayarIuran}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-krem p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-xl font-extrabold text-teks">Catat Iuran Kas Mingguan</h3>
                <p className="text-xs font-bold text-redup">
                  {modalBayar.nama} ·{" "}
                  <span className="text-hijau-tua">
                    {modalBayar.kategori} ({rp(modalBayar.tarifMingguan)}/mgg)
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalBayar(null)}
                className="flex size-9 items-center justify-center rounded-full border border-garis bg-white text-sm font-extrabold"
              >
                ✕
              </button>
            </div>

            {/* Pilihan Cepat Jumlah Minggu */}
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wide text-redup">
                Pilih Paket Minggu
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { mgg: 1, label: "1 Minggu" },
                  { mgg: 2, label: "2 Minggu" },
                  { mgg: 4, label: "4 Minggu" },
                  { mgg: 5, label: "5 Minggu" },
                  { mgg: 13, label: "13 Minggu (3 Bln)" },
                  { mgg: data.totalMingguTahunAktif, label: `${data.totalMingguTahunAktif} Mgg (1 Thn)` },
                ].map((opt) => (
                  <button
                    key={opt.mgg}
                    type="button"
                    onClick={() => setBayarMingguStr(formatRibuanInput(opt.mgg))}
                    className={`rounded-2xl border px-2.5 py-2 text-xs font-extrabold transition ${
                      bayarMingguAngka === opt.mgg
                        ? "border-hijau bg-hijau text-white"
                        : "border-garis bg-white text-teks hover:border-hijau"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-extrabold text-teks">
                <span>Jumlah Minggu</span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="Contoh: 3"
                  value={bayarMingguStr}
                  onChange={(e) => setBayarMingguStr(formatRibuanInput(e.target.value))}
                  className={inputKelas}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-extrabold text-teks">
                <span>Tanggal Bayar</span>
                <input
                  type="date"
                  required
                  value={bayarTanggal}
                  onChange={(e) => setBayarTanggal(e.target.value)}
                  className={inputKelas}
                />
              </label>
            </div>

            {/* Ringkasan Kalkulasi */}
            <div className="rounded-2xl bg-hijau-muda/80 p-4">
              <div className="flex items-center justify-between text-xs font-bold text-redup">
                <span>
                  {bayarMingguAngka} minggu × {rp(modalBayar.tarifMingguan)}
                </span>
                <span>Buku mulai {data.tahunAktif}</span>
              </div>
              <p className="mt-1 text-2xl font-extrabold tabular-nums text-hijau-tua">
                {rp(bayarMingguAngka * modalBayar.tarifMingguan)}
              </p>
              <p className="mt-1 text-[11px] text-redup">
                Jika melebihi {data.totalMingguTahunAktif} minggu pada tahun {data.tahunAktif}, sisa minggu otomatis dicatat sebagai{" "}
                <strong>Saldo Bayar Dimuka ({data.tahunAktif + 1})</strong>.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setModalBayar(null)} className={tombolSekunder}>
                Batal
              </button>
              <button type="submit" disabled={isPending} className={tombolUtama}>
                {isPending ? "Menyimpan..." : "Simpan Pembayaran"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: KARTU KEUANGAN PESERTA (HANYA LIHAT / PREVIEW AKUN PESERTA)  */}
      {/* ===================================================================== */}
      {modalKartu && (() => {
        const stKartu = hitungStatusIuranPeserta(modalKartu, tahunKartu, data.hariRutinKas);
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
            onClick={() => setModalKartu(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90dvh] w-full max-w-xl flex-col gap-4 overflow-y-auto rounded-3xl bg-krem p-5 shadow-2xl sm:p-6"
            >
              {/* Top Pill & Tombol Tutup */}
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-hijau-muda px-3.5 py-1.5 text-xs font-extrabold text-hijau-tua">
                  🔒 Kartu Keuangan Peserta · Hanya Lihat
                </span>
                <button
                  type="button"
                  onClick={() => setModalKartu(null)}
                  className="flex size-9 items-center justify-center rounded-full border border-garis bg-white text-sm font-extrabold text-teks"
                >
                  ✕
                </button>
              </div>

              {/* Kartu Utama Hijau Zamrud */}
              <div className="rounded-3xl bg-hijau p-6 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/80">
                    BUKU KEUANGAN PRIBADI
                  </span>
                  <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-extrabold">
                    {modalKartu.kategori} · {rp(modalKartu.tarifMingguan)}/mgg
                  </span>
                </div>

                <h3 className="mt-2 text-2xl font-extrabold">{modalKartu.nama}</h3>
                <p className="text-xs text-white/80">{modalKartu.kelompok}</p>

                <div className="mt-5 grid grid-cols-1 gap-3 border-t border-white/15 pt-4 sm:grid-cols-2">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">
                      STATUS IURAN KAS
                    </p>
                    <p className="mt-0.5 text-sm font-extrabold text-emerald-200">
                      {stKartu.labelPil}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">
                      SALDO TABUNGAN QURBAN BERSAMA
                    </p>
                    <p className="mt-0.5 text-lg font-extrabold tabular-nums">
                      {rp(data.saldoQurbanBersama)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Grid 6x2 Buku Iuran Kas Tahun */}
              <div className="rounded-3xl bg-white p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-teks">Buku Iuran Kas Tahun</span>
                    <select
                      value={tahunKartu}
                      onChange={(e) => setTahunKartu(Number(e.target.value))}
                      className="h-8 rounded-full border border-garis bg-white px-3 text-xs font-extrabold text-hijau-tua"
                    >
                      {data.daftarTahun.map((th) => (
                        <option key={th} value={th}>
                          {th}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span className="text-xs font-extrabold text-hijau">
                    {stKartu.mggTahunIni}/{stKartu.targetTahunIni} minggu
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {NAMA_BULAN_PENDEK.map((bln, idx) => {
                    const infoBulan = stKartu.rincianBulan[idx];
                    const terbayarBulan = infoBulan?.terbayar ?? 0;
                    const kapasitasBulan = infoBulan?.kapasitas ?? 4;
                    const lunas = infoBulan?.penuh ?? false;
                    const cicil = infoBulan?.sebagian ?? false;

                    return (
                      <div
                        key={bln}
                        className={`rounded-2xl border p-2.5 text-center ${
                          lunas
                            ? "border-emerald-300 bg-hijau-muda/70 text-hijau-tua"
                            : cicil
                              ? "border-amber-300 bg-kuning-muda/80 text-kuning-tua"
                              : "border-garis/70 bg-white/60 text-redup"
                        }`}
                      >
                        <p className="text-xs font-extrabold">{bln}</p>
                        <p className="mt-0.5 text-[11px] font-bold">
                          {lunas ? `Lunas ✓ (${kapasitasBulan})` : cicil ? `${terbayarBulan}/${kapasitasBulan} mgg` : `0/${kapasitasBulan}`}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {stKartu.labelDimuka && (
                  <div className="mt-3 flex items-center justify-between rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-extrabold text-sky-900">
                    <span>Saldo Bayar Dimuka ({tahunKartu + 1})</span>
                    <span>{stKartu.labelDimuka}</span>
                  </div>
                )}
              </div>

              {/* Tabungan Qurban Bersama (Kolektif · Hanya Lihat) */}
              <div className="rounded-3xl bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-teks">Tabungan Qurban Bersama</span>
                  <span className="rounded-full border border-garis px-2.5 py-0.5 text-[11px] font-bold text-redup">
                    Hanya Lihat
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="rounded-2xl bg-krem p-3">
                    <p className="text-[11px] font-bold text-redup">Terkumpul</p>
                    <p className="mt-1 text-xs font-extrabold tabular-nums text-teks sm:text-sm">
                      {rp(data.totalSetorQurban)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-kuning-muda/70 p-3">
                    <p className="text-[11px] font-bold text-kuning-tua">Beli Hewan</p>
                    <p className="mt-1 text-xs font-extrabold tabular-nums text-kuning-tua sm:text-sm">
                      {rp(data.totalKeluarQurban)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-hijau-muda/70 p-3">
                    <p className="text-[11px] font-bold text-hijau-tua">Sisa Saldo</p>
                    <p className="mt-1 text-xs font-extrabold tabular-nums text-hijau-tua sm:text-sm">
                      {rp(data.saldoQurbanBersama)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Informasi Pembayaran (QRIS & Rekening Transfer) */}
              {(data.pengaturan.qrisUrl || data.pengaturan.rekening.length > 0) && (
                <div className="rounded-3xl bg-white p-5">
                  <p className="mb-3 text-sm font-extrabold text-teks">
                    Informasi Pembayaran (QRIS & Transfer)
                  </p>

                  {data.pengaturan.qrisUrl && (
                    <div className="mb-3 flex justify-center rounded-2xl border border-garis/70 bg-white p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={data.pengaturan.qrisUrl}
                        alt="Scan QRIS"
                        className="max-h-48 object-contain"
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-2">
                    {data.pengaturan.rekening.map((rek) => (
                      <div
                        key={rek.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-garis/70 bg-white/80 px-4 py-3"
                      >
                        <div>
                          <p className="text-xs font-extrabold text-hijau-tua">{rek.bank}</p>
                          <p className="font-mono text-sm font-extrabold text-teks">{rek.nomor}</p>
                          {rek.atasNama && (
                            <p className="text-xs text-redup">a.n. {rek.atasNama}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => salinTeks(rek.id, rek.nomor)}
                          className="rounded-full bg-hijau-muda px-3.5 py-1.5 text-xs font-extrabold text-hijau-tua"
                        >
                          {rekeningTersalin === rek.id ? "Tersalin ✓" : "Salin"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ===================================================================== */}
      {/* MODAL 3: CATAT / EDIT PEMASUKAN & PENGELUARAN KAS                     */}
      {/* ===================================================================== */}
      {modalKasUmum && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
          onClick={() => {
            setModalKasUmum(null);
            setEditKasItem(null);
          }}
        >
          <form
            onSubmit={prosesKasUmum}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-krem p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-teks">
                {editKasItem
                  ? "Edit Catatan Kas"
                  : modalKasUmum === "masuk"
                    ? "Catat Pemasukan Kas"
                    : "Catat Pengeluaran Kas"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalKasUmum(null);
                  setEditKasItem(null);
                }}
                className="flex size-9 items-center justify-center rounded-full border border-garis bg-white text-sm font-extrabold"
              >
                ✕
              </button>
            </div>

            {editKasItem?.sumber === "iuran" ? (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1 text-xs font-extrabold">
                  <span>Tanggal</span>
                  <input
                    type="date"
                    required
                    value={kasTanggal}
                    onChange={(e) => setKasTanggal(e.target.value)}
                    className={inputKelas}
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-extrabold">
                  <span>Jumlah Minggu</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={kasEditMingguStr}
                    onChange={(e) => setKasEditMingguStr(formatRibuanInput(e.target.value))}
                    className={inputKelas}
                  />
                </label>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-xs font-extrabold">
                    <span>Tanggal</span>
                    <input
                      type="date"
                      required
                      value={kasTanggal}
                      onChange={(e) => setKasTanggal(e.target.value)}
                      className={inputKelas}
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-extrabold">
                    <span>Kategori</span>
                    <select
                      value={kasKategori}
                      onChange={(e) => setKasKategori(e.target.value)}
                      className={inputKelas}
                    >
                      {modalKasUmum === "masuk" ? (
                        <>
                          <option value="Infaq / Kotak Amal">Infaq / Kotak Amal</option>
                          <option value="Donasi Pengajian">Donasi Pengajian</option>
                          <option value="Pemasukan Lainnya">Pemasukan Lainnya</option>
                        </>
                      ) : (
                        <>
                          <option value="Konsumsi Pengajian">Konsumsi Pengajian</option>
                          <option value="Perlengkapan & Materi">Perlengkapan & Materi</option>
                          <option value="Operasional Kegiatan">Operasional Kegiatan</option>
                          <option value="Pengeluaran Lainnya">Pengeluaran Lainnya</option>
                        </>
                      )}
                    </select>
                  </label>
                </div>

                <label className="flex flex-col gap-1 text-xs font-extrabold">
                  <span>Nominal (Rp)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    placeholder="Contoh: 50.000"
                    value={kasNominalStr}
                    onChange={(e) => setKasNominalStr(formatRibuanInput(e.target.value))}
                    className={inputKelas}
                  />
                </label>
              </>
            )}

            <label className="flex flex-col gap-1 text-xs font-extrabold">
              <span>Keterangan</span>
              <input
                type="text"
                required
                placeholder={
                  modalKasUmum === "masuk"
                    ? "Contoh: Infaq kotak amal malam Selasa"
                    : "Contoh: Air mineral & snack pengajian rutin"
                }
                value={kasKeterangan}
                onChange={(e) => setKasKeterangan(e.target.value)}
                className={inputKelas}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalKasUmum(null);
                  setEditKasItem(null);
                }}
                className={tombolSekunder}
              >
                Batal
              </button>
              <button type="submit" disabled={isPending} className={tombolUtama}>
                {isPending ? "Menyimpan..." : editKasItem ? "Simpan Perubahan" : "Simpan Transaksi"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 4: CATAT / EDIT TABUNGAN QURBAN BERSAMA                         */}
      {/* ===================================================================== */}
      {modalQurban && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
          onClick={() => {
            setModalQurban(null);
            setEditQurbanItem(null);
          }}
        >
          <form
            onSubmit={prosesQurban}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-krem p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-extrabold text-teks">
                {editQurbanItem
                  ? "Edit Catatan Tabungan Qurban"
                  : modalQurban === "setor"
                    ? "Catat Setoran Tabungan Qurban"
                    : "Catat Pengeluaran Hewan Qurban"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalQurban(null);
                  setEditQurbanItem(null);
                }}
                className="flex size-9 items-center justify-center rounded-full border border-garis bg-white text-sm font-extrabold"
              >
                ✕
              </button>
            </div>

            <label className="flex flex-col gap-1 text-xs font-extrabold">
              <span>Tanggal</span>
              <input
                type="date"
                required
                value={qurbanTanggal}
                onChange={(e) => setQurbanTanggal(e.target.value)}
                className={inputKelas}
              />
            </label>

            {modalQurban === "setor" && (
              <>
                <label className="flex flex-col gap-1 text-xs font-extrabold">
                  <span>Pilih Peserta (Opsional)</span>
                  <select
                    value={qurbanPesertaId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setQurbanPesertaId(id);
                      const found = data.peserta.find((p) => p.id === id);
                      if (found) setQurbanNamaPenyetor(found.nama);
                    }}
                    className={inputKelas}
                  >
                    <option value="">-- Penyetor Umum / Hamba Allah --</option>
                    {data.peserta.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nama} ({p.kategori})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 text-xs font-extrabold">
                  <span>Nama Penyetor</span>
                  <input
                    type="text"
                    placeholder="Nama penyetor atau Hamba Allah"
                    value={qurbanNamaPenyetor}
                    onChange={(e) => setQurbanNamaPenyetor(e.target.value)}
                    className={inputKelas}
                  />
                </label>
              </>
            )}

            <label className="flex flex-col gap-1 text-xs font-extrabold">
              <span>Nominal Bebas (Rp)</span>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="Contoh: 250.000"
                value={qurbanNominalStr}
                onChange={(e) => setQurbanNominalStr(formatRibuanInput(e.target.value))}
                className={inputKelas}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-extrabold">
              <span>
                {modalQurban === "setor" ? "Catatan Tambahan (Opsional)" : "Keterangan Pembelian Hewan Qurban"}
              </span>
              <input
                type="text"
                required={modalQurban === "keluar"}
                placeholder={
                  modalQurban === "setor"
                    ? "Contoh: Titipan tabungan qurban bulan ini"
                    : "Contoh: Pembelian 2 ekor kambing qurban remaja"
                }
                value={qurbanKeterangan}
                onChange={(e) => setQurbanKeterangan(e.target.value)}
                className={inputKelas}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setModalQurban(null);
                  setEditQurbanItem(null);
                }}
                className={tombolSekunder}
              >
                Batal
              </button>
              <button type="submit" disabled={isPending} className={tombolUtama}>
                {isPending ? "Menyimpan..." : editQurbanItem ? "Simpan Perubahan" : "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 5: TAMBAH / EDIT REKENING TUJUAN (3 KOLOM RINGKAS)              */}
      {/* ===================================================================== */}
      {modalRekening && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
          onClick={() => setModalRekening(null)}
        >
          <form
            onSubmit={simpanModalRekening}
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-krem p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-xl font-extrabold text-teks">
                  {modalRekening.id ? "Edit Rekening Tujuan" : "Tambah Rekening Tujuan"}
                </h3>
                <p className="text-xs text-redup">
                  Rekening akan langsung tampil pada halaman pembayaran peserta.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalRekening(null)}
                className="flex size-9 items-center justify-center rounded-full border border-garis bg-white text-sm font-extrabold"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold text-teks">Nama Bank / E-Wallet</p>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {["BCA", "BSI", "BRI", "BNI", "Mandiri", "GoPay / DANA"].map((bankChip) => (
                  <button
                    key={bankChip}
                    type="button"
                    onClick={() => setRekBank(bankChip)}
                    className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                      rekBank === bankChip
                        ? "bg-hijau text-white"
                        : "border border-garis bg-white text-teks hover:border-hijau"
                    }`}
                  >
                    {bankChip}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                placeholder="Contoh: BCA, BSI, Mandiri..."
                value={rekBank}
                onChange={(e) => setRekBank(e.target.value)}
                className={inputKelas}
              />
            </div>

            <label className="flex flex-col gap-1 text-xs font-extrabold text-teks">
              <span>Nomor Rekening / Nomor HP</span>
              <input
                type="text"
                required
                placeholder="Contoh: 2131112412411"
                value={rekNomor}
                onChange={(e) => setRekNomor(e.target.value)}
                className={inputKelas}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-extrabold text-teks">
              <span>Nama Pemilik Rekening (a.n.)</span>
              <input
                type="text"
                required
                placeholder="Contoh: Mas Rusdi / Bendahara Remaja"
                value={rekAtasNama}
                onChange={(e) => setRekAtasNama(e.target.value)}
                className={inputKelas}
              />
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalRekening(null)}
                className={tombolSekunder}
              >
                Batal
              </button>
              <button type="submit" disabled={isPending} className={tombolUtama}>
                {isPending ? "Menyimpan..." : "Simpan Rekening"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
