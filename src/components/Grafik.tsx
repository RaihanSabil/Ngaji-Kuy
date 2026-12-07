"use client";

import { useState } from "react";
import { teksDiAtas } from "@/lib/warna";

export type Irisan = { label: string; nilai: number; warna: string };

const persenDari = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

// Legenda interaktif: mendukung sorotan (hover/tap) untuk menonjolkan segmen terkait.
export function Legenda({
  data,
  kelas = "text-sm",
  tampilPersen = true,
  aktif,
  onSorot,
}: {
  data: Irisan[];
  kelas?: string;
  tampilPersen?: boolean;
  aktif?: string | null;
  onSorot?: (label: string | null) => void;
}) {
  const total = data.reduce((a, d) => a + d.nilai, 0);
  return (
    <ul className={`flex flex-wrap gap-x-3.5 gap-y-1.5 ${kelas}`}>
      {data.map((d) => {
        const disorot = aktif === d.label;
        const redup = aktif != null && !disorot;
        return (
          <li
            key={d.label}
            onMouseEnter={() => onSorot?.(d.label)}
            onMouseLeave={() => onSorot?.(null)}
            onClick={() => onSorot?.(disorot ? null : d.label)}
            className={`flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 transition-all ${
              onSorot ? "cursor-pointer hover:bg-hijau-tua/5" : ""
            } ${disorot ? "bg-hijau-tua/10 ring-1 ring-hijau-tua/20" : ""} ${redup ? "opacity-45" : ""}`}
          >
            <span className="inline-block size-3 shrink-0 rounded-[0.2em]" style={{ backgroundColor: d.warna }} />
            <span className="font-bold">{d.label}</span>
            <span className="tabular-nums">
              {d.nilai}
              {tampilPersen && total > 0 ? ` (${persenDari(d.nilai, total)}%)` : ""}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// Grafik donat interaktif: arahkan kursor atau ketuk irisan untuk melihat angka & persentase di tengah.
export function Donat({
  data,
  ukuran = 140,
  tebal = 22,
  tengah,
  subTengah,
  judul,
  lebar,
  aktif: aktifLuar,
  onSorot,
}: {
  data: Irisan[];
  ukuran?: number;
  tebal?: number;
  tengah?: string;
  subTengah?: string;
  judul: string;
  lebar?: string;
  aktif?: string | null;
  onSorot?: (label: string | null) => void;
}) {
  const [aktifDalam, setAktifDalam] = useState<string | null>(null);
  const aktif = aktifLuar !== undefined ? aktifLuar : aktifDalam;
  const ubahSorot = (val: string | null) => {
    if (onSorot) onSorot(val);
    else setAktifDalam(val);
  };

  const total = data.reduce((a, d) => a + d.nilai, 0);
  const r = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * r;
  let awal = 0;

  const itemAktif = aktif ? data.find((d) => d.label === aktif) : null;
  const teksUtama = itemAktif ? `${itemAktif.nilai}` : (tengah ?? String(total));
  const teksBawah = itemAktif ? `${itemAktif.label} · ${persenDari(itemAktif.nilai, total)}%` : subTengah;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center select-none"
      style={{ width: lebar ?? "100%", maxWidth: lebar ? undefined : ukuran, aspectRatio: "1", containerType: "inline-size" }}
    >
      <svg
        viewBox={`0 0 ${ukuran} ${ukuran}`}
        role="img"
        aria-label={`${judul}: ${data.map((d) => `${d.label} ${d.nilai}`).join(", ")}`}
        className="h-full w-full -rotate-90 overflow-visible"
      >
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="rgb(11 59 46 / .09)" strokeWidth={tebal} />
        {total > 0 &&
          data
            .filter((d) => d.nilai > 0)
            .map((d) => {
              const panjang = (d.nilai / total) * keliling;
              const disorot = aktif === d.label;
              const redup = aktif != null && !disorot;
              const el = (
                <circle
                  key={d.label}
                  cx={ukuran / 2}
                  cy={ukuran / 2}
                  r={r}
                  fill="none"
                  stroke={d.warna}
                  strokeWidth={disorot ? tebal + 3.5 : tebal}
                  strokeDasharray={`${Math.max(panjang - 2, 0.5)} ${keliling}`}
                  strokeDashoffset={-awal}
                  className="cursor-pointer transition-all duration-200"
                  style={{ opacity: redup ? 0.35 : 1 }}
                  onMouseEnter={() => ubahSorot(d.label)}
                  onMouseLeave={() => ubahSorot(null)}
                  onClick={() => ubahSorot(disorot ? null : d.label)}
                />
              );
              awal += panjang;
              return el;
            })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
        <span
          className="font-extrabold leading-none tabular-nums transition-all"
          style={{ fontSize: "21cqw", color: itemAktif ? itemAktif.warna : undefined }}
        >
          {teksUtama}
        </span>
        {teksBawah && (
          <span className="mt-[2.5cqw] line-clamp-1 font-bold text-redup" style={{ fontSize: "8.8cqw" }}>
            {teksBawah}
          </span>
        )}
      </div>
    </div>
  );
}

// Batang mendatar interaktif: mendukung klik untuk filter dan menampilkan persentase saat disorot.
export function BatangMendatar({
  baris,
  kelas = "text-sm",
  terpilih,
  onPilih,
  tampilPersen = true,
}: {
  baris: Irisan[];
  kelas?: string;
  terpilih?: string | null;
  onPilih?: (label: string | null) => void;
  tampilPersen?: boolean;
}) {
  const [sorot, setSorot] = useState<string | null>(null);
  const maks = Math.max(1, ...baris.map((b) => b.nilai));
  const total = baris.reduce((a, b) => a + b.nilai, 0);

  return (
    <div className={`flex flex-col gap-1.5 ${kelas}`}>
      {baris.map((b) => {
        const aktif = terpilih === b.label || sorot === b.label;
        const redup = (terpilih != null && terpilih !== b.label) || (terpilih == null && sorot != null && sorot !== b.label);
        return (
          <div
            key={b.label}
            onMouseEnter={() => setSorot(b.label)}
            onMouseLeave={() => setSorot(null)}
            onClick={() => onPilih?.(terpilih === b.label ? null : b.label)}
            className={`flex items-center gap-2 rounded-xl px-2 py-1 transition-all ${
              onPilih ? "cursor-pointer hover:bg-hijau-tua/5" : ""
            } ${terpilih === b.label ? "bg-hijau-tua/10 ring-1 ring-hijau-tua/25" : ""} ${redup ? "opacity-50" : ""}`}
          >
            <span className="w-[7.2em] shrink-0 font-bold">{b.label}</span>
            <span className="h-[1em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10">
              <span
                className="block h-full rounded-full transition-all duration-300"
                style={{
                  width: `${(b.nilai / maks) * 100}%`,
                  backgroundColor: b.warna,
                  minWidth: b.nilai > 0 ? "0.4em" : 0,
                  filter: aktif ? "brightness(1.06)" : undefined,
                }}
              />
            </span>
            <span className="w-[4.6em] shrink-0 text-right font-extrabold tabular-nums">
              {b.nilai}
              {tampilPersen && total > 0 && (
                <span className="ml-1 text-[0.82em] font-semibold text-redup">({persenDari(b.nilai, total)}%)</span>
              )}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export type BarisTumpuk = { label: string; sub?: string; segmen: Irisan[]; infoTambahan?: string };

// Batang tumpuk mendatar interaktif: ketuk/arahkan kursor ke baris untuk melihat rincian tiap segmen.
export function TumpukMendatar({
  baris,
  kelas = "text-sm",
  interaktif = true,
}: {
  baris: BarisTumpuk[];
  kelas?: string;
  interaktif?: boolean;
}) {
  const [aktif, setAktif] = useState<string | null>(null);
  const barisTerpilih = aktif ? baris.find((b) => b.label === aktif) : null;

  return (
    <div className={`flex flex-col gap-2 ${kelas}`}>
      {baris.map((b) => {
        const total = b.segmen.reduce((a, s) => a + s.nilai, 0);
        const disorot = aktif === b.label;
        return (
          <div
            key={b.label}
            onMouseEnter={() => interaktif && setAktif(b.label)}
            onClick={() => interaktif && setAktif(disorot ? null : b.label)}
            className={`flex items-center gap-2 rounded-xl px-1.5 py-1 transition-all ${
              interaktif ? "cursor-pointer hover:bg-hijau-tua/5" : ""
            } ${disorot ? "bg-hijau-tua/8 ring-1 ring-hijau-tua/20" : ""}`}
          >
            <span className="w-[5.5em] shrink-0 font-bold leading-tight">
              {b.label}
              {b.sub && <span className="block text-[.8em] font-medium text-redup">{b.sub}</span>}
            </span>
            <span className="flex h-[1.85em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10">
              {total > 0 &&
                b.segmen
                  .filter((s) => s.nilai > 0)
                  .map((s) => (
                    <span
                      key={s.label}
                      className="flex h-full items-center justify-center text-[.75em] font-extrabold tabular-nums transition-all duration-300"
                      style={{
                        width: `${(s.nilai / total) * 100}%`,
                        backgroundColor: s.warna,
                        color: teksDiAtas(s.warna),
                      }}
                    >
                      {s.nilai / total > 0.11 ? s.nilai : ""}
                    </span>
                  ))}
            </span>
          </div>
        );
      })}

      {interaktif && baris.length > 0 && (
        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-krem/80 px-3 py-2 text-xs">
          {barisTerpilih ? (
            <>
              <span className="font-extrabold text-hijau-tua">
                {barisTerpilih.label}
                {barisTerpilih.infoTambahan ? ` · ${barisTerpilih.infoTambahan}` : ""}
              </span>
              <div className="flex flex-wrap gap-2.5">
                {(() => {
                  const tot = barisTerpilih.segmen.reduce((a, s) => a + s.nilai, 0);
                  return barisTerpilih.segmen.map((s) => (
                    <span key={s.label} className="inline-flex items-center gap-1 font-bold tabular-nums">
                      <span className="inline-block size-2.5 rounded-xs" style={{ backgroundColor: s.warna }} />
                      {s.label}: {s.nilai} ({persenDari(s.nilai, tot)}%)
                    </span>
                  ));
                })()}
              </div>
            </>
          ) : (
            <span className="text-redup">Ketuk atau arahkan kursor ke salah satu baris untuk rincian angka.</span>
          )}
        </div>
      )}
    </div>
  );
}

export type KolomTumpuk = { label: string; judulLengkap?: string; atas?: string; segmen: Irisan[] };

// Kolom tumpuk menegak interaktif: mendukung tombol ganti mode (% / Jumlah) & panel detail kolom terpilih.
export function TumpukMenegak({
  kolom,
  tinggi = 145,
  tinggiCss,
  mode: modeAwal = "persen",
  kelas = "text-xs",
  bisaGantiMode = false,
}: {
  kolom: KolomTumpuk[];
  tinggi?: number;
  tinggiCss?: string;
  mode?: "persen" | "mutlak";
  kelas?: string;
  bisaGantiMode?: boolean;
}) {
  const [mode, setMode] = useState<"persen" | "mutlak">(modeAwal);
  const [indeksAktif, setIndeksAktif] = useState<number | null>(null);

  const dasar = tinggiCss ?? `${tinggi}px`;
  const maks = Math.max(1, ...kolom.map((k) => k.segmen.reduce((a, s) => a + s.nilai, 0)));
  const kolomTerpilih = indeksAktif !== null ? kolom[indeksAktif] : null;

  return (
    <div className="flex flex-col gap-2">
      {bisaGantiMode && (
        <div className="flex items-center justify-end gap-1">
          {(
            [
              ["persen", "Persen (%)"],
              ["mutlak", "Jumlah"],
            ] as const
          ).map(([m, teks]) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full px-2.5 py-1 text-xs font-extrabold transition ${
                mode === m ? "bg-hijau text-white" : "bg-krem text-redup hover:text-teks"
              }`}
            >
              {teks}
            </button>
          ))}
        </div>
      )}

      <div
        className={`flex items-end gap-[2.5%] ${kelas}`}
        style={{ height: `calc(${dasar} + 3.2em)` }}
        role="img"
        aria-label={kolom.map((k) => `${k.label}: ${k.segmen.map((s) => `${s.label} ${s.nilai}`).join(", ")}`).join("; ")}
      >
        {kolom.map((k, idx) => {
          const total = k.segmen.reduce((a, s) => a + s.nilai, 0);
          const skala = mode === "persen" ? 1 : total / maks;
          const disorot = indeksAktif === idx;
          return (
            <div
              key={`${k.label}-${idx}`}
              onMouseEnter={() => bisaGantiMode && setIndeksAktif(idx)}
              onClick={() => bisaGantiMode && setIndeksAktif(disorot ? null : idx)}
              className={`flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1 rounded-xl px-0.5 py-0.5 transition-all ${
                bisaGantiMode ? "cursor-pointer hover:bg-hijau-tua/5" : ""
              } ${disorot ? "bg-hijau-tua/10 ring-1 ring-hijau-tua/25" : ""}`}
            >
              <span className="font-extrabold tabular-nums">
                {mode === "mutlak" && bisaGantiMode ? (total > 0 ? total : "") : (k.atas ?? "")}
              </span>
              <div
                className="flex w-full max-w-12 flex-col-reverse overflow-hidden rounded-t-lg bg-hijau-tua/10 transition-all duration-300"
                style={{ height: `max(${total > 0 ? 6 : 3}px, calc(${dasar} * ${skala}))` }}
              >
                {total > 0 &&
                  k.segmen
                    .filter((s) => s.nilai > 0)
                    .map((s) => (
                      <span
                        key={s.label}
                        style={{ height: `${(s.nilai / total) * 100}%`, backgroundColor: s.warna }}
                        className="transition-all duration-300"
                      />
                    ))}
              </div>
              <span className={`w-full truncate text-center ${disorot ? "font-extrabold text-hijau-tua" : "text-redup"}`}>
                {k.label}
              </span>
            </div>
          );
        })}
      </div>

      {bisaGantiMode && kolom.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-krem/80 px-3 py-2 text-xs">
          {kolomTerpilih ? (
            <>
              <span className="font-extrabold text-hijau-tua">
                {kolomTerpilih.judulLengkap ?? kolomTerpilih.label} · Total{" "}
                {kolomTerpilih.segmen.reduce((a, s) => a + s.nilai, 0)}
              </span>
              <div className="flex flex-wrap gap-2.5">
                {kolomTerpilih.segmen.map((s) => (
                  <span key={s.label} className="inline-flex items-center gap-1 font-bold tabular-nums">
                    <span className="inline-block size-2.5 rounded-xs" style={{ backgroundColor: s.warna }} />
                    {s.label}: {s.nilai}
                  </span>
                ))}
              </div>
            </>
          ) : (
            <span className="text-redup">Ketuk atau arahkan kursor ke salah satu batang sesi untuk detail kehadiran.</span>
          )}
        </div>
      )}
    </div>
  );
}

// Dua batang berdampingan untuk membandingkan bulan ini dengan bulan lalu.
export function Bandingkan({
  label,
  nilai,
  lalu,
  satuan = "%",
  warna,
  kelas = "text-sm",
}: {
  label: string;
  nilai: number;
  lalu: number | null;
  satuan?: string;
  warna: string;
  kelas?: string;
}) {
  const maks = Math.max(1, nilai, lalu ?? 0);
  const selisih = lalu === null ? null : nilai - lalu;
  return (
    <div className={`flex flex-col gap-1.5 ${kelas}`}>
      <div className="flex items-center justify-between font-bold">
        <span>{label}</span>
        {selisih !== null && (
          <span
            className="tabular-nums"
            style={{ color: selisih > 0 ? "#157347" : selisih < 0 ? "#B42318" : undefined }}
          >
            {selisih > 0 ? "▲" : selisih < 0 ? "▼" : "="} {Math.abs(selisih)}
            {satuan}
          </span>
        )}
      </div>
      {[
        ["Bulan ini", nilai, warna],
        ["Bulan lalu", lalu, "#A8B0AB"],
      ].map(([n, v, w]) => (
        <div key={String(n)} className="flex items-center gap-2">
          <span className="w-[5.5em] shrink-0 text-redup">{n}</span>
          <span className="h-[1em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10">
            <span
              className="block h-full rounded-full transition-all duration-300"
              style={{ width: `${v === null ? 0 : ((v as number) / maks) * 100}%`, backgroundColor: String(w) }}
            />
          </span>
          <span className="w-[3.2em] shrink-0 text-right font-extrabold tabular-nums">
            {v === null ? "-" : `${v}${satuan}`}
          </span>
        </div>
      ))}
    </div>
  );
}