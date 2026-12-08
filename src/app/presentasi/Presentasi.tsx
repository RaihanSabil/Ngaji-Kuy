"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Kriteria, LaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI, type JenisMateri } from "@/lib/materi";
import { BatangMendatar, Donat, Legenda, TumpukMendatar, TumpukMenegak, type Irisan } from "@/components/Grafik";
import { URUTAN_HADIR, WARNA_HADIR, WARNA_JK, WARNA_KRITERIA, warnaKategori } from "@/lib/warna";

const URUTAN: Exclude<Kriteria, "-">[] = ["Baik", "Cukup", "Kurang", "Sangat kurang"];
const BARIS_PER_SLIDE = 10;
const FOTO_PER_SLIDE = 4;

function Slide({
  judul,
  sub,
  kanan,
  children,
}: {
  judul: string;
  sub?: string;
  kanan?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full w-full flex-col gap-[1.8cqw] bg-krem p-[3.2cqw]">
      <div className="flex items-end justify-between gap-[2cqw]">
        <div>
          <p className="text-[1.4cqw] font-bold text-redup">Pengajian Remaja</p>
          <h1 className="text-[3.4cqw] font-extrabold leading-tight">{judul}</h1>
          {sub && <p className="text-[1.5cqw] text-redup">{sub}</p>}
        </div>
        {kanan && <div className="shrink-0">{kanan}</div>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
  );
}

function LencanaSelisihSlide({
  selisih,
  satuan = "",
  balikWarna = false,
  gelap = false,
}: {
  selisih: number | null;
  satuan?: string;
  balikWarna?: boolean;
  gelap?: boolean;
}) {
  if (selisih === null) {
    return <span className={`text-[1.05cqw] ${gelap ? "text-white/75" : "text-redup"}`}>Bln lalu: -</span>;
  }
  if (selisih === 0) {
    return <span className={`text-[1.05cqw] font-bold ${gelap ? "text-white/85" : "text-redup"}`}>= Bln lalu</span>;
  }
  const naik = selisih > 0;
  const positif = balikWarna ? !naik : naik;
  const warnaKelas = gelap
    ? "bg-white/20 text-white"
    : positif
      ? "bg-emerald-100 text-emerald-800"
      : "bg-rose-100 text-rose-800";

  return (
    <span
      className={`inline-flex items-center gap-[0.2cqw] rounded-full px-[0.7cqw] py-[0.15cqw] text-[1.05cqw] font-extrabold tabular-nums ${warnaKelas}`}
    >
      {naik ? "▲" : "▼"} {Math.abs(selisih)}
      {satuan}
    </span>
  );
}

function BingkaiFoto({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="flex h-full w-full min-h-0 items-center justify-center overflow-hidden rounded-[1.4cqw] border border-garis/60 bg-white p-[0.8cqw] shadow-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className="max-h-full max-w-full rounded-[0.9cqw] object-contain"
        loading="eager"
      />
    </div>
  );
}

function bagi<T>(daftar: T[], n: number): T[][] {
  const hasil: T[][] = [];
  for (let i = 0; i < daftar.length; i += n) hasil.push(daftar.slice(i, i + n));
  return hasil.length ? hasil : [[]];
}

function buatSlide(l: LaporanBulanan): ReactNode[] {
  const slide: ReactNode[] = [];

  const aktif = l.sensus.reduce((n, x) => n + x.total, 0);
  const nonaktif = l.sensus.reduce((n, x) => n + x.nonaktif, 0);
  const laki = l.sensus.reduce((n, x) => n + x.L, 0);
  const perempuan = l.sensus.reduce((n, x) => n + x.P, 0);
  const totalSesi = l.kelompok.reduce((n, k) => n + k.sesi, 0);
  const totalH = l.kelompok.reduce((n, k) => n + k.H, 0);
  const totalCatatan = l.kelompok.reduce((n, k) => n + k.H + k.I + k.S + k.A, 0);
  const rataHadir = totalCatatan > 0 ? Math.round((totalH / totalCatatan) * 100) : 0;

  const dJk: Irisan[] = [
    { label: "Laki-laki", nilai: laki, warna: WARNA_JK.Laki },
    { label: "Perempuan", nilai: perempuan, warna: WARNA_JK.Perempuan },
  ];

  const komposisiDari = (k: { H: number; I: number; S: number; A: number }): Irisan[] =>
    URUTAN_HADIR.map((n) => ({
      label: n,
      nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n],
      warna: WARNA_HADIR[n],
    }));

  const tglPendek = (t: string) =>
    new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "short" });

  // 0. SLIDE PEMBUKA (OPENING)
  slide.push(
    <div
      key="opening"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-hijau-tua via-hijau to-[#155E4B] p-[4.5cqw] text-white"
    >
      {/* Ambient Glow & Pola Geometris Halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[14cqw] -right-[10cqw] size-[42cqw] rounded-full bg-white/[0.06] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[16cqw] -left-[10cqw] size-[38cqw] rounded-full bg-hijau-muda/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[6cqw] right-[6cqw] size-[24cqw] rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[9cqw] right-[9cqw] size-[18cqw] rounded-full border border-dashed border-white/15"
      />

      {/* Baris Atas: Label Sistem & Periode */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="inline-flex items-center gap-[0.9cqw] rounded-full border border-white/20 bg-white/10 px-[1.6cqw] py-[0.6cqw] backdrop-blur-md">
          <span className="size-[0.75cqw] rounded-full bg-kuning-muda" />
          <span className="text-[1.25cqw] font-bold uppercase tracking-[0.18em] text-white/95">
            Pengajian Remaja
          </span>
        </div>

        <span className="text-[1.3cqw] font-semibold tracking-wider text-white/75">{l.namaBulan}</span>
      </div>

      {/* Konten Utama Tengah */}
      <div className="relative z-10 my-auto max-w-[74cqw]">
        <div className="mb-[1.4cqw] flex items-center gap-[1cqw]">
          <span className="h-[0.28cqw] w-[4cqw] rounded-full bg-kuning-muda" />
          <span className="text-[1.35cqw] font-extrabold uppercase tracking-[0.22em] text-kuning-muda">
            Evaluasi & Rekapitulasi Bulanan
          </span>
        </div>

        <h1 className="text-[5.2cqw] font-extrabold uppercase leading-[1.08] tracking-tight text-white">
          Laporan
          <br />
          <span className="text-hijau-muda">Pembinaan Generus</span>
        </h1>

        <div className="mt-[2cqw] inline-flex items-center gap-[1.2cqw] rounded-[1.2cqw] border border-white/25 bg-white/12 px-[2cqw] py-[0.9cqw] shadow-lg backdrop-blur-md">
          <span className="text-[2cqw] font-extrabold uppercase tracking-widest text-white">
            BIG 2 — {l.namaBulan.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Baris Bawah: Ringkasan Cepat Data Bulan Ini */}
      <div className="relative z-10 grid grid-cols-3 gap-[1.4cqw] border-t border-white/15 pt-[1.8cqw]">
        {/* Kiri (Tetap) */}
        <div className="rounded-[1.2cqw] border border-white/15 bg-white/[0.08] px-[1.6cqw] py-[1cqw] backdrop-blur-sm">
          <p className="text-[1.1cqw] font-semibold uppercase tracking-wider text-white/70">Total Generus Aktif</p>
          <p className="mt-[0.2cqw] text-[2.2cqw] font-extrabold tabular-nums text-white">
            {aktif} <span className="text-[1.2cqw] font-medium text-white/75">peserta</span>
          </p>
        </div>

        {/* Tengah (Diganti menjadi Rata-rata Kehadiran) */}
        <div className="rounded-[1.2cqw] border border-white/15 bg-white/[0.08] px-[1.6cqw] py-[1cqw] backdrop-blur-sm">
          <p className="text-[1.1cqw] font-semibold uppercase tracking-wider text-white/70">Rata-rata Kehadiran</p>
          <p className="mt-[0.2cqw] text-[2.2cqw] font-extrabold tabular-nums text-hijau-muda">
            {rataHadir}% <span className="text-[1.2cqw] font-medium text-white/75">hadir</span>
          </p>
        </div>

        {/* Kanan (Tetap) */}
        <div className="rounded-[1.2cqw] border border-white/15 bg-white/[0.08] px-[1.6cqw] py-[1cqw] backdrop-blur-sm">
          <p className="text-[1.1cqw] font-semibold uppercase tracking-wider text-white/70">Pertemuan Terlaksana</p>
          <p className="mt-[0.2cqw] text-[2.2cqw] font-extrabold tabular-nums text-kuning-muda">
            {totalSesi} <span className="text-[1.2cqw] font-medium text-white/75">sesi</span>
          </p>
        </div>
      </div>
    </div>,
  );

  // 1. SLIDE SENSUS PESERTA (Ringkas & Terpadu)
  slide.push(
    <Slide
      key="sensus"
      judul="Data Sensus Peserta"
      sub={l.namaBulan}
      kanan={
        <div className="flex items-center gap-[0.8cqw] text-[1.35cqw] font-extrabold">
          <span className="rounded-full bg-hijau-muda px-[1.3cqw] py-[0.45cqw] text-hijau-tua">
            Total Aktif: {aktif}
          </span>
          <span className="rounded-full bg-white px-[1.3cqw] py-[0.45cqw] text-redup">Nonaktif: {nonaktif}</span>
        </div>
      }
    >
      <div className="grid h-full grid-cols-[1fr_1.75fr] gap-[1.8cqw]">
        <div className="flex flex-col items-center justify-between rounded-[2cqw] bg-white p-[2cqw]">
          <p className="self-start text-[1.7cqw] font-extrabold">Komposisi Gender (Aktif)</p>
          <Donat lebar="16cqw" data={dJk} judul="Komposisi gender aktif" tengah={String(aktif)} subTengah="peserta aktif" />
          <Legenda data={dJk} kelas="flex-col text-[1.5cqw] w-full" />
        </div>

        <div className="flex flex-col justify-between gap-[1.4cqw] rounded-[2cqw] bg-white p-[2cqw]">
          <div className="flex items-center justify-between">
            <p className="text-[1.7cqw] font-extrabold">Sebaran per Kategori (Aktif)</p>
            <Legenda data={dJk} tampilPersen={false} kelas="text-[1.3cqw]" />
          </div>

          <TumpukMendatar
            interaktif={false}
            kelas="text-[1.5cqw]"
            baris={l.sensus.map((x) => ({
              label: x.kategori,
              sub: `${x.total} aktif`,
              segmen: [
                { label: "Laki-laki", nilai: x.L, warna: WARNA_JK.Laki },
                { label: "Perempuan", nilai: x.P, warna: WARNA_JK.Perempuan },
              ],
            }))}
          />

          <div className="grid grid-cols-4 gap-[0.9cqw]">
            {l.sensus.map((x) => (
              <div
                key={x.kategori}
                className="rounded-[1.2cqw] bg-krem p-[1.1cqw] text-center"
                style={{ borderTop: `0.45cqw solid ${warnaKategori(x.kategori)}` }}
              >
                <p className="text-[1.4cqw] font-extrabold">{x.kategori}</p>
                <p className="mt-[0.2cqw] text-[2.8cqw] font-extrabold leading-none text-hijau-tua">{x.total}</p>
                <p className="mt-[0.4cqw] text-[1.15cqw] font-bold text-teks">
                  L {x.L} · P {x.P}
                </p>
                <p className="mt-[0.15cqw] text-[1.05cqw] text-redup">Nonaktif {x.nonaktif}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>,
  );

  // 2. SLIDE RINGKASAN KEHADIRAN (KPI + Perbandingan Bulan Lalu + Donat + Kriteria + Insight)
  slide.push(
    <Slide key="ringkasan" judul="Ringkasan Kehadiran" sub={l.namaBulan}>
      <div className="grid h-full grid-cols-2 gap-[1.8cqw]">
        {l.kelompok.map((k) => {
          const kom = komposisiDari(k);
          const lalu = l.lalu[k.kelompok];
          const adaLalu = Boolean(lalu && lalu.sesi > 0);

          return (
            <div key={k.kelompok} className="flex flex-col justify-between gap-[1.1cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
              <div className="flex items-baseline justify-between gap-[1cqw]">
                <p className="text-[2.2cqw] font-extrabold">
                  {k.kelompok} <span className="text-[1.4cqw] font-bold text-redup">· {k.sesi} sesi</span>
                </p>
                {adaLalu && lalu && (
                  <p className="text-[1.15cqw] font-bold text-redup">
                    Bln lalu: {lalu.persen}% ({lalu.H}H · {lalu.A}A)
                  </p>
                )}
              </div>

              {/* Strip KPI 5 Kolom dengan selisih bulan lalu */}
              <div className="grid grid-cols-5 gap-[0.65cqw] text-center">
                {kom.map((d) => {
                  const selisihItem =
                    adaLalu && lalu && d.label === "Hadir"
                      ? k.H - lalu.H
                      : adaLalu && lalu && d.label === "Alfa"
                        ? k.A - lalu.A
                        : undefined;
                  return (
                    <div
                      key={d.label}
                      className="flex flex-col items-center justify-center rounded-[1.1cqw] py-[0.75cqw]"
                      style={{
                        backgroundColor: `${d.warna}20`,
                        boxShadow: `inset 0 0 0 0.14cqw ${d.warna}77`,
                      }}
                    >
                      <p className="text-[2.2cqw] font-extrabold leading-none tabular-nums" style={{ color: d.warna }}>
                        {d.nilai}
                      </p>
                      <p className="mt-[0.25cqw] text-[1.15cqw] font-bold">{d.label}</p>
                      {selisihItem !== undefined && (
                        <div className="mt-[0.25cqw]">
                          <LencanaSelisihSlide selisih={selisihItem} balikWarna={d.label === "Alfa"} />
                        </div>
                      )}
                    </div>
                  );
                })}

                <div className="flex flex-col items-center justify-center rounded-[1.1cqw] bg-hijau py-[0.75cqw] text-white">
                  <p className="text-[2.2cqw] font-extrabold leading-none tabular-nums">{k.persen}%</p>
                  <p className="mt-[0.25cqw] text-[1.15cqw] font-bold">Hadir</p>
                  <div className="mt-[0.25cqw]">
                    <LencanaSelisihSlide selisih={adaLalu && lalu ? k.persen - lalu.persen : null} satuan="%" gelap />
                  </div>
                </div>
              </div>

              {/* Donat & Sebaran Kriteria */}
              <div className="flex items-center gap-[1.4cqw]">
                <Donat
                  lebar="11.2cqw"
                  data={kom}
                  judul={`Komposisi kehadiran ${k.kelompok}`}
                  tengah={`${k.persen}%`}
                  subTengah="hadir"
                />
                <div className="min-w-0 flex-1">
                  <BatangMendatar
                    kelas="text-[1.25cqw]"
                    baris={URUTAN.map((n) => ({ label: n, nilai: k.sebaran[n], warna: WARNA_KRITERIA[n] }))}
                  />
                </div>
              </div>

              {/* Insight Otomatis */}
              <ul className="rounded-[1.2cqw] bg-hijau-muda/80 px-[1.3cqw] py-[1cqw] text-[1.3cqw] font-extrabold text-hijau-tua">
                {l.ringkasan[k.kelompok].map((t) => (
                  <li key={t}>• {t}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </Slide>,
  );

  // 3. SLIDE GRAFIK TREN TIAP SESI & PER KATEGORI
  l.kelompok.forEach((k) => {
    if (k.sesi === 0) return;
    const kom = komposisiDari(k);
    slide.push(
      <Slide key={`grafik-${k.kelompok}`} judul={`Grafik Kehadiran ${k.kelompok}`} sub={l.namaBulan}>
        <div className="grid h-full grid-cols-[1.2fr_1fr] gap-[1.8cqw]">
          <div className="flex flex-col justify-between gap-[1cqw] rounded-[2cqw] bg-white p-[2cqw]">
            <p className="text-[1.8cqw] font-extrabold">Tren Kehadiran Tiap Sesi</p>
            <TumpukMenegak
              mode="persen"
              tinggiCss="21cqw"
              kelas="text-[1.35cqw]"
              kolom={k.perSesi.map((x) => ({
                label: tglPendek(x.tanggal),
                atas: `${Math.round((x.H / Math.max(1, x.H + x.I + x.S + x.A)) * 100)}%`,
                segmen: komposisiDari(x),
              }))}
            />
            <Legenda data={kom.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-[1.35cqw]" />
          </div>

          <div className="flex flex-col justify-between gap-[1.2cqw] rounded-[2cqw] bg-white p-[2cqw]">
            <p className="text-[1.8cqw] font-extrabold">Komposisi per Kategori</p>
            <TumpukMendatar
              interaktif={false}
              kelas="text-[1.5cqw]"
              baris={k.perKategori.map((c) => ({
                label: c.kategori,
                sub: `${c.peserta} peserta`,
                segmen: komposisiDari(c),
              }))}
            />
            <Legenda data={kom.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-[1.35cqw]" />
          </div>
        </div>
      </Slide>,
    );
  });

  // 4. SLIDE DAFTAR PESERTA (Dengan Persentase & Progress Bar)
  l.kelompok.forEach((k) => {
    const bagian = bagi(k.peserta, BARIS_PER_SLIDE);
    bagian.forEach((baris, i) => {
      slide.push(
        <Slide
          key={`daftar-${k.kelompok}-${i}`}
          judul={`Daftar Peserta ${k.kelompok}`}
          sub={`${l.namaBulan}${bagian.length > 1 ? ` · bagian ${i + 1} dari ${bagian.length}` : ""}`}
        >
          <div className="rounded-[1.6cqw] bg-white p-[1cqw]">
            <table className="w-full text-[1.55cqw]">
              <thead>
                <tr className="bg-hijau-muda text-left text-[1.3cqw] font-extrabold text-hijau-tua">
                  <th className="p-[0.65cqw]">No</th>
                  <th className="p-[0.65cqw]">Nama</th>
                  <th className="p-[0.65cqw]">L/P</th>
                  <th className="p-[0.65cqw]">Kategori</th>
                  <th className="p-[0.65cqw] text-center" style={{ color: WARNA_HADIR.Hadir }}>
                    H
                  </th>
                  <th className="p-[0.65cqw] text-center" style={{ color: WARNA_HADIR.Izin }}>
                    I
                  </th>
                  <th className="p-[0.65cqw] text-center" style={{ color: WARNA_HADIR.Sakit }}>
                    S
                  </th>
                  <th className="p-[0.65cqw] text-center" style={{ color: WARNA_HADIR.Alfa }}>
                    A
                  </th>
                  <th className="p-[0.65cqw] text-center">Kehadiran</th>
                  <th className="p-[0.65cqw]">Kriteria</th>
                </tr>
              </thead>
              <tbody>
                {baris.map((b, j) => (
                  <tr key={b.id} className={j % 2 ? "bg-krem/60" : ""}>
                    <td className="p-[0.6cqw] text-redup">{i * BARIS_PER_SLIDE + j + 1}</td>
                    <td className="p-[0.6cqw] font-bold">{b.nama}</td>
                    <td className="p-[0.6cqw]">{b.jk}</td>
                    <td className="p-[0.6cqw]">
                      <span className="inline-flex items-center gap-[0.45cqw]">
                        <span
                          className="inline-block size-[0.75cqw] rounded-full"
                          style={{ backgroundColor: warnaKategori(b.kategori) }}
                        />
                        {b.kategori}
                      </span>
                    </td>
                    <td
                      className="p-[0.6cqw] text-center font-extrabold"
                      style={{ color: b.H ? WARNA_HADIR.Hadir : "#A8B0AB" }}
                    >
                      {b.H}
                    </td>
                    <td
                      className="p-[0.6cqw] text-center font-extrabold"
                      style={{ color: b.I ? WARNA_HADIR.Izin : "#A8B0AB" }}
                    >
                      {b.I}
                    </td>
                    <td
                      className="p-[0.6cqw] text-center font-extrabold"
                      style={{ color: b.S ? WARNA_HADIR.Sakit : "#A8B0AB" }}
                    >
                      {b.S}
                    </td>
                    <td
                      className="p-[0.6cqw] text-center font-extrabold"
                      style={{ color: b.A ? WARNA_HADIR.Alfa : "#A8B0AB" }}
                    >
                      {b.A}
                    </td>
                    <td className="p-[0.6cqw]">
                      <div className="flex items-center justify-center gap-[0.5cqw]">
                        <span className="h-[0.55cqw] w-[4cqw] overflow-hidden rounded-full bg-hijau-tua/10">
                          <span className="block h-full rounded-full bg-hijau" style={{ width: `${b.persen}%` }} />
                        </span>
                        <span className="w-[3.2cqw] text-right text-[1.3cqw] font-extrabold tabular-nums">
                          {b.persen}%
                        </span>
                      </div>
                    </td>
                    <td className="p-[0.6cqw]">
                      <span
                        className="rounded-full px-[1.1cqw] py-[0.15cqw] text-[1.3cqw] font-extrabold"
                        style={{
                          backgroundColor: `${WARNA_KRITERIA[b.kriteria]}22`,
                          color: WARNA_KRITERIA[b.kriteria],
                          boxShadow: `inset 0 0 0 0.12cqw ${WARNA_KRITERIA[b.kriteria]}66`,
                        }}
                      >
                        {b.kriteria}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {baris.length === 0 && (
              <p className="p-[2cqw] text-[2cqw] text-redup">Belum ada data kehadiran bulan ini.</p>
            )}
          </div>
        </Slide>,
      );
    });
  });

  // 5. SLIDE MATERI
  l.kelompok.forEach((k) => {
    const jenis: JenisMateri[] = ["Quran", "Hadist", "Lainnya"];
    const t = l.target[k.kelompok];
    slide.push(
      <Slide key={`materi-${k.kelompok}`} judul={`Laporan Materi ${k.kelompok}`} sub={l.namaBulan}>
        <div className="flex h-full gap-[1.6cqw]">
          {jenis.map((j) => (
            <div key={j} className="w-[19cqw] shrink-0 overflow-hidden rounded-[1.6cqw] bg-white p-[1.4cqw]">
              <p className="text-[1.9cqw] font-extrabold text-hijau-tua">{LABEL_MATERI[j]}</p>
              <ul className="mt-[0.6cqw] flex flex-col gap-[0.8cqw]">
                {l.materi[k.kelompok]
                  .filter((m) => m.jenis === j)
                  .slice(0, 6)
                  .map((m, i) => (
                    <li key={i} className="border-t border-garis/50 pt-[0.6cqw] text-[1.3cqw]">
                      <p className="font-bold">
                        {m.judul}
                        {m.halaman ? ` · Hal. ${m.halaman}` : ""}
                      </p>
                      {m.penunjang && <p className="text-redup">Penunjang: {m.penunjang}</p>}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-1 flex-col gap-[1.4cqw]">
            <div className="rounded-[1.6cqw] bg-hijau p-[1.4cqw] text-white">
              <p className="text-[1.2cqw] font-bold uppercase tracking-widest">Target {t?.periode ?? ""}</p>
              <p className="text-[1.6cqw] font-extrabold">
                {t ? `Qur’an: ${t.quran || "-"} · Hadist: ${t.hadist || "-"}` : "Belum ada target"}
              </p>
            </div>
            <div className="flex-1 overflow-hidden rounded-[2cqw] bg-white p-[2cqw] shadow">
              <p className="text-[2.2cqw] font-extrabold text-hijau-tua">Catatan tambahan</p>
              <p className="mt-[0.8cqw] whitespace-pre-line text-[1.7cqw] leading-snug">
                {l.catatan[k.kelompok] || "-"}
              </p>
            </div>
          </div>
        </div>
      </Slide>,
    );
  });

  // 6. SLIDE MUSTIN PH
  l.mustin.forEach((m, mi) => {
    const bagian = bagi(m.poin, 4);
    bagian.forEach((poin, i) => {
      slide.push(
        <Slide
          key={`mustin-${mi}-${i}`}
          judul="Mustin PH"
          sub={`${new Date(`${m.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", {
            timeZone: "UTC",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}${bagian.length > 1 ? ` · bagian ${i + 1} dari ${bagian.length}` : ""}`}
        >
          <div className="rounded-[1.6cqw] bg-white p-[1cqw]">
            <table className="w-full text-[1.6cqw]">
              <thead>
                <tr className="bg-hijau-muda text-left text-[1.4cqw] font-extrabold text-hijau-tua">
                  <th className="p-[0.8cqw]">Pokok masalah (pembahasan)</th>
                  <th className="p-[0.8cqw]">Penyelesaian masalah (keputusan)</th>
                  <th className="p-[0.8cqw]">Status</th>
                  <th className="p-[0.8cqw]">Tindak lanjut</th>
                </tr>
              </thead>
              <tbody>
                {poin.map((p, j) => (
                  <tr key={j} className={`align-top ${j % 2 ? "bg-krem/60" : ""}`}>
                    <td className="p-[0.8cqw] font-bold">{p.pokok}</td>
                    <td className="p-[0.8cqw]">{p.penyelesaian || "-"}</td>
                    <td className="p-[0.8cqw]">
                      <span
                        className={`rounded-full px-[1cqw] py-[0.2cqw] text-[1.3cqw] font-extrabold ${
                          p.status === "Selesai"
                            ? "bg-hijau-muda text-hijau-tua"
                            : p.status === "Belum selesai"
                              ? "bg-kuning-muda text-kuning-tua"
                              : "bg-sky-100 text-sky-900"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="p-[0.8cqw]">{p.tindak || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Slide>,
      );
    });
  });

  // 7. SLIDE DOKUMENTASI (Maksimal 4 foto per slide, adaptif & tidak terpotong)
  l.dokumentasi.forEach((d, di) => {
    const tanggalText =
      d.tampilTanggal && d.tanggal
        ? new Date(`${d.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", {
            timeZone: "UTC",
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "Dokumentasi kegiatan";

    if (d.foto.length === 0) {
      slide.push(
        <Slide key={`dok-${di}`} judul={d.judul} sub={tanggalText}>
          <p className="text-[2cqw] text-redup">Foto sudah tidak tersedia.</p>
        </Slide>,
      );
      return;
    }

    const bagianFoto = bagi(d.foto, FOTO_PER_SLIDE);
    bagianFoto.forEach((grupFoto, idxBagian) => {
      const subJudul =
        bagianFoto.length > 1 ? `${tanggalText} · bagian ${idxBagian + 1} dari ${bagianFoto.length}` : tanggalText;
      const jumlah = grupFoto.length;

      slide.push(
        <Slide key={`dok-${di}-${idxBagian}`} judul={d.judul} sub={subJudul}>
          <div className="flex h-full w-full items-center justify-center">
            {jumlah === 1 && (
              <div className="h-[34cqw] w-[58cqw] max-w-full">
                <BingkaiFoto src={grupFoto[0]} alt={`Foto ${d.judul}`} />
              </div>
            )}

            {jumlah === 2 && (
              <div className="grid h-[33cqw] w-full grid-cols-2 gap-[1.6cqw]">
                {grupFoto.map((u, k) => (
                  <BingkaiFoto key={k} src={u} alt={`Foto ${d.judul} ${k + 1}`} />
                ))}
              </div>
            )}

            {jumlah === 3 && (
              <div className="grid h-[36cqw] w-full grid-cols-12 gap-[1.4cqw]">
                <div className="col-span-7 h-full min-h-0">
                  <BingkaiFoto src={grupFoto[0]} alt={`Foto ${d.judul} 1`} />
                </div>
                <div className="col-span-5 grid h-full min-h-0 grid-rows-2 gap-[1.4cqw]">
                  <BingkaiFoto src={grupFoto[1]} alt={`Foto ${d.judul} 2`} />
                  <BingkaiFoto src={grupFoto[2]} alt={`Foto ${d.judul} 3`} />
                </div>
              </div>
            )}

            {jumlah >= 4 && (
              <div className="grid h-[36cqw] w-full grid-cols-2 grid-rows-2 gap-[1.4cqw]">
                {grupFoto.slice(0, 4).map((u, k) => (
                  <BingkaiFoto key={k} src={u} alt={`Foto ${d.judul} ${k + 1}`} />
                ))}
              </div>
            )}
          </div>
        </Slide>,
      );
    });
  });

  // 8. SLIDE PENUTUP (CLOSING)
  slide.push(
    <div
      key="penutup"
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-hijau-tua via-hijau to-[#155E4B] px-[4cqw] text-center text-white"
    >
      {/* Ambient Glow & Lingkaran Konsentris Halus */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-[34cqw] rounded-full bg-white/[0.04] blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-[30cqw] rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute size-[22cqw] rounded-full border border-dashed border-white/15"
      />

      {/* Konten Utama Terpusat */}
      <div className="relative z-10 flex flex-col items-center gap-[1.6cqw]">
        <div className="inline-flex items-center gap-[0.7cqw] rounded-full border border-white/20 bg-white/10 px-[1.5cqw] py-[0.45cqw] backdrop-blur-md">
          <span className="size-[0.65cqw] rounded-full bg-kuning-muda" />
          <span className="text-[1.15cqw] font-extrabold uppercase tracking-[0.2em] text-white/95">
            Penutup Laporan
          </span>
        </div>

        <p
          dir="rtl"
          lang="ar"
          className="font-serif text-[5.6cqw] font-bold leading-relaxed tracking-normal text-white drop-shadow-sm"
        >
          الْحَمْدُ لِلَّهِ جَزَاكُمُ اللَّهُ خَيْرًا
        </p>

        <p className="text-[1.85cqw] font-semibold text-white/85">
          Laporan Pengajian Remaja · {l.namaBulan}
        </p>
      </div>
    </div>,
  );

  return slide;
}

export default function Presentasi({ laporan }: { laporan: LaporanBulanan }) {
  const slide = useMemo(() => buatSlide(laporan), [laporan]);
  const [i, setI] = useState(0);
  const kotak = useRef<HTMLDivElement>(null);

  const maju = useCallback(() => setI((n) => Math.min(n + 1, slide.length - 1)), [slide.length]);
  const mundur = useCallback(() => setI((n) => Math.max(n - 1, 0)), []);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " "].includes(e.key)) {
        e.preventDefault();
        maju();
      }
      if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        mundur();
      }
    };
    window.addEventListener("keydown", tombol);
    return () => window.removeEventListener("keydown", tombol);
  }, [maju, mundur]);

  const layarPenuh = async () => {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    try {
      await kotak.current?.requestFullscreen();
      const orientasi = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
      await orientasi?.lock?.("landscape");
    } catch {
      // Abaikan jika browser perangkat tidak mendukung penguncian orientasi
    }
  };

  return (
    <div
      ref={kotak}
      className="flex min-h-dvh w-full max-w-full flex-col items-center justify-between overflow-x-hidden bg-black"
    >
      <div className="relative flex w-full flex-1 items-center justify-center overflow-hidden">
        <p className="pointer-events-none absolute top-3 z-10 hidden rounded-full bg-white/15 px-3.5 py-1 text-center text-xs font-medium text-white/85 backdrop-blur-sm max-sm:portrait:block">
          Putar HP ke posisi miring untuk tampilan lebih besar
        </p>
        <div
          className="overflow-hidden"
          style={{
            width: "min(100%, calc((100dvh - 4rem) * 16 / 9))",
            aspectRatio: "16 / 9",
            containerType: "inline-size",
          }}
        >
          {slide[i]}
        </div>
      </div>

      <div className="flex h-16 w-full shrink-0 items-center justify-between gap-1.5 bg-white px-2 sm:gap-2 sm:px-3">
        <Link
          href={`/pengurus/laporan?bulan=${laporan.bulan}`}
          className="inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-xl border-[1.5px] border-garis px-2.5 text-xs font-extrabold text-hijau-tua sm:h-11 sm:px-4 sm:text-sm"
        >
          Keluar
        </Link>

        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={mundur}
            disabled={i === 0}
            aria-label="Sebelumnya"
            className="h-10 shrink-0 whitespace-nowrap rounded-xl bg-hijau-muda px-3 text-xs font-extrabold text-hijau-tua disabled:opacity-40 sm:h-11 sm:px-5 sm:text-sm"
          >
            ← <span className="hidden sm:inline">Sebelumnya</span>
          </button>
          <span className="min-w-12 text-center text-xs font-bold tabular-nums sm:w-20 sm:text-sm">
            {i + 1} / {slide.length}
          </span>
          <button
            type="button"
            onClick={maju}
            disabled={i === slide.length - 1}
            aria-label="Berikutnya"
            className="h-10 shrink-0 whitespace-nowrap rounded-xl bg-hijau px-3 text-xs font-extrabold text-white disabled:opacity-40 sm:h-11 sm:px-5 sm:text-sm"
          >
            <span className="hidden sm:inline">Berikutnya </span>→
          </button>
        </div>

        <button
          type="button"
          onClick={layarPenuh}
          className="h-10 shrink-0 whitespace-nowrap rounded-xl border-[1.5px] border-garis px-2.5 text-xs font-extrabold text-hijau-tua sm:h-11 sm:px-4 sm:text-sm"
        >
          <span className="sm:hidden">Penuh</span>
          <span className="hidden sm:inline">Layar penuh</span>
        </button>
      </div>
    </div>
  );
}