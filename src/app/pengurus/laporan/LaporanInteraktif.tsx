"use client";

import { useState } from "react";
import { inputKelas, kartuKelas } from "@/components/gaya";
import KriteriaChip from "@/components/KriteriaChip";
import { BatangMendatar, Donat, Legenda, TumpukMendatar, TumpukMenegak, type Irisan } from "@/components/Grafik";
import { LABEL_MATERI } from "@/lib/materi";
import { URUTAN_HADIR, WARNA_HADIR, WARNA_JK, WARNA_KRITERIA, warnaKategori } from "@/lib/warna";
import { formatTanggal } from "@/lib/waktu";
import type { Kriteria, LaporanBulanan } from "@/lib/laporan";

const URUTAN_KRITERIA: Exclude<Kriteria, "-">[] = ["Baik", "Cukup", "Kurang", "Sangat kurang"];

const tglPendek = (t: string) =>
  new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "short" });
const JUDUL = "text-xs font-extrabold uppercase tracking-wider text-redup";

function LencanaSelisih({ selisih, satuan = "", balikWarna = false }: { selisih: number | null; satuan?: string; balikWarna?: boolean }) {
  if (selisih === null) return <span className="text-[11px] text-redup">Bln lalu: -</span>;
  if (selisih === 0) return <span className="text-[11px] font-bold text-redup">= Bln lalu</span>;
  const naik = selisih > 0;
  const positif = balikWarna ? !naik : naik;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
        positif ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
      }`}
    >
      {naik ? "▲" : "▼"} {Math.abs(selisih)}
      {satuan}
    </span>
  );
}

export default function LaporanInteraktif({ lap }: { lap: LaporanBulanan }) {
  const [tabKelompok, setTabKelompok] = useState<string>("semua");
  const [sorotJk, setSorotJk] = useState<string | null>(null);
  const [sorotKomposisi, setSorotKomposisi] = useState<Record<string, string | null>>({});
  const [filterKriteria, setFilterKriteria] = useState<Record<string, Kriteria | null>>({});
  const [cariNama, setCariNama] = useState<Record<string, string>>({});

  const aktif = lap.sensus.reduce((a, s) => a + s.total, 0);
  const nonaktif = lap.sensus.reduce((a, s) => a + s.nonaktif, 0);
  const laki = lap.sensus.reduce((a, s) => a + s.L, 0);
  const perempuan = lap.sensus.reduce((a, s) => a + s.P, 0);
  const dataJk: Irisan[] = [
    { label: "Laki-laki", nilai: laki, warna: WARNA_JK.Laki },
    { label: "Perempuan", nilai: perempuan, warna: WARNA_JK.Perempuan },
  ];

  const kelompokTampil =
    tabKelompok === "semua" ? lap.kelompok : lap.kelompok.filter((k) => k.kelompok === tabKelompok);

  return (
    <div className="flex flex-col gap-6">
      {/* 1. SENSUS PESERTA (Ringkas 1 Kartu Terpadu) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={JUDUL}>Sensus Peserta</h2>
          <div className="flex flex-wrap gap-1.5 text-xs font-extrabold">
            <span className="rounded-full bg-hijau-muda px-3 py-1 text-hijau-tua">Total Aktif: {aktif}</span>
            <span className="rounded-full bg-white px-3 py-1 text-redup">Nonaktif: {nonaktif}</span>
          </div>
        </div>

        <div className={`${kartuKelas} grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center`}>
          <div className="flex items-center gap-4 border-b border-garis/50 pb-4 lg:border-b-0 lg:border-r lg:pb-0 lg:pr-6">
            <div className="w-32 shrink-0">
              <Donat
                data={dataJk}
                ukuran={136}
                judul="Peserta aktif menurut jenis kelamin"
                tengah={String(aktif)}
                subTengah="aktif"
                aktif={sorotJk}
                onSorot={setSorotJk}
              />
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wide text-redup">Komposisi Gender</p>
              <Legenda data={dataJk} kelas="flex-col text-sm" aktif={sorotJk} onSorot={setSorotJk} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold">Sebaran per Kategori (Aktif)</p>
              <div className="flex flex-wrap gap-1.5">
                {lap.sensus.map((s) => (
                  <span
                    key={s.kategori}
                    className="inline-flex items-center gap-1.5 rounded-full bg-krem px-2.5 py-0.5 text-xs font-bold"
                  >
                    <span className="size-2 rounded-full" style={{ backgroundColor: warnaKategori(s.kategori) }} />
                    {s.kategori}: <b className="tabular-nums">{s.total}</b>
                  </span>
                ))}
              </div>
            </div>

            <TumpukMendatar
              baris={lap.sensus.map((s) => ({
                label: s.kategori,
                sub: `${s.total} aktif`,
                infoTambahan: `Nonaktif: ${s.nonaktif}`,
                segmen: [
                  { label: "Laki-laki", nilai: s.L, warna: WARNA_JK.Laki },
                  { label: "Perempuan", nilai: s.P, warna: WARNA_JK.Perempuan },
                ],
              }))}
            />
          </div>
        </div>
      </section>

      {/* FILTER TAB KELOMPOK (Jika lebih dari 1 kelompok) */}
      {lap.kelompok.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-redup mr-1">Tampilkan:</span>
          <button
            type="button"
            onClick={() => setTabKelompok("semua")}
            className={`h-9 rounded-full px-4 text-xs font-extrabold transition ${
              tabKelompok === "semua" ? "bg-hijau text-white" : "bg-white text-hijau-tua border border-garis"
            }`}
          >
            Semua Kelompok ({lap.kelompok.length})
          </button>
          {lap.kelompok.map((k) => (
            <button
              key={k.kelompok}
              type="button"
              onClick={() => setTabKelompok(k.kelompok)}
              className={`h-9 rounded-full px-4 text-xs font-extrabold transition ${
                tabKelompok === k.kelompok ? "bg-hijau text-white" : "bg-white text-hijau-tua border border-garis"
              }`}
            >
              {k.kelompok} · {k.persen}%
            </button>
          ))}
        </div>
      )}

      {/* 2. REKAP PER KELOMPOK */}
      {kelompokTampil.map((k) => {
        const komposisi: Irisan[] = URUTAN_HADIR.map((n) => ({
          label: n,
          nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n],
          warna: WARNA_HADIR[n],
        }));
        const lalu = lap.lalu[k.kelompok];
        const adaLalu = lalu && lalu.sesi > 0;

        const kriteriaAktif = filterKriteria[k.kelompok] ?? null;
        const kataKunci = (cariNama[k.kelompok] ?? "").trim().toLowerCase();
        const pesertaTersaring = k.peserta.filter((b) => {
          if (kriteriaAktif && b.kriteria !== kriteriaAktif) return false;
          if (kataKunci && !b.nama.toLowerCase().includes(kataKunci)) return false;
          return true;
        });

        return (
          <section key={k.kelompok} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-2xl font-extrabold">
                {k.kelompok} <span className="text-sm font-bold text-redup">· {k.sesi} sesi rutin</span>
              </h2>
              {adaLalu && (
                <p className="text-xs font-bold text-redup">
                  Bulan lalu: {lalu.persen}% hadir ({lalu.H} hadir, {lalu.A} alfa)
                </p>
              )}
            </div>

            {k.sesi === 0 ? (
              <div className={kartuKelas}>
                <p className="text-redup">Belum ada sesi rutin yang selesai bulan ini.</p>
              </div>
            ) : (
              <>
                {/* KARTU RINGKASAN UTAMA (KPI + Perbandingan + Donat + Kriteria + Insight) */}
                <div className={`${kartuKelas} flex flex-col gap-4`}>
                  {/* Strip KPI 5 Kolom dengan selisih bulan lalu */}
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {komposisi.map((d) => {
                      const selisihItem =
                        adaLalu && d.label === "Hadir"
                          ? k.H - lalu.H
                          : adaLalu && d.label === "Alfa"
                            ? k.A - lalu.A
                            : undefined;
                      return (
                        <div
                          key={d.label}
                          className="flex flex-col items-center justify-center rounded-2xl p-3 text-center"
                          style={{ backgroundColor: `${d.warna}18`, boxShadow: `inset 0 0 0 1px ${d.warna}55` }}
                        >
                          <p className="text-2xl font-extrabold tabular-nums" style={{ color: d.warna }}>
                            {d.nilai}
                          </p>
                          <p className="text-xs font-bold">{d.label}</p>
                          {selisihItem !== undefined && (
                            <div className="mt-1">
                              <LencanaSelisih selisih={selisihItem} balikWarna={d.label === "Alfa"} />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="col-span-2 flex flex-col items-center justify-center rounded-2xl bg-hijau p-3 text-center text-white sm:col-span-1">
                      <p className="text-2xl font-extrabold tabular-nums">{k.persen}%</p>
                      <p className="text-xs font-bold">Tingkat Hadir</p>
                      <div className="mt-1">
                        <LencanaSelisih selisih={adaLalu ? k.persen - lalu.persen : null} satuan="%" />
                      </div>
                    </div>
                  </div>

                  {/* Baris Tengah: Donat Interaktif & Sebaran Kriteria */}
                  <div className="grid gap-4 border-t border-garis/50 pt-4 lg:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-extrabold">Komposisi Kehadiran</p>
                      <div className="flex items-center gap-4">
                        <div className="w-32 shrink-0">
                          <Donat
                            data={komposisi}
                            ukuran={136}
                            judul={`Komposisi kehadiran ${k.kelompok}`}
                            tengah={`${k.persen}%`}
                            subTengah="hadir"
                            aktif={sorotKomposisi[k.kelompok] ?? null}
                            onSorot={(val) => setSorotKomposisi((prev) => ({ ...prev, [k.kelompok]: val }))}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <Legenda
                            data={komposisi}
                            kelas="flex-col text-sm"
                            aktif={sorotKomposisi[k.kelompok] ?? null}
                            onSorot={(val) => setSorotKomposisi((prev) => ({ ...prev, [k.kelompok]: val }))}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold">
                          Sebaran Kriteria <span className="font-normal text-redup">({k.peserta.length} peserta)</span>
                        </p>
                        {kriteriaAktif && (
                          <button
                            type="button"
                            onClick={() => setFilterKriteria((prev) => ({ ...prev, [k.kelompok]: null }))}
                            className="text-xs font-extrabold text-hijau-tua underline"
                          >
                            Reset filter
                          </button>
                        )}
                      </div>
                      <BatangMendatar
                        baris={URUTAN_KRITERIA.map((n) => ({
                          label: n,
                          nilai: k.sebaran[n],
                          warna: WARNA_KRITERIA[n],
                        }))}
                        terpilih={kriteriaAktif}
                        onPilih={(val) =>
                          setFilterKriteria((prev) => ({ ...prev, [k.kelompok]: val as Kriteria | null }))
                        }
                      />
                    </div>
                  </div>

                  {/* Ringkasan Otomatis Menyatu */}
                  {lap.ringkasan[k.kelompok]?.length > 0 && (
                    <div className="rounded-2xl bg-hijau-muda/75 px-4 py-3 text-hijau-tua">
                      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-extrabold sm:text-sm">
                        {lap.ringkasan[k.kelompok].map((t) => (
                          <li key={t}>• {t}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* GRAFIK TREN TIAP SESI & PER KATEGORI */}
                <div className="grid gap-3 lg:grid-cols-2">
                  <div className={`${kartuKelas} flex flex-col gap-2.5`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold">Tren Kehadiran Tiap Sesi</p>
                    </div>
                    <TumpukMenegak
                      mode="persen"
                      bisaGantiMode
                      kolom={k.perSesi.map((s) => ({
                        label: tglPendek(s.tanggal),
                        judulLengkap: formatTanggal(s.tanggal),
                        atas: `${Math.round((s.H / Math.max(1, s.H + s.I + s.S + s.A)) * 100)}%`,
                        segmen: URUTAN_HADIR.map((n) => ({
                          label: n,
                          nilai: ({ Hadir: s.H, Izin: s.I, Sakit: s.S, Alfa: s.A } as const)[n],
                          warna: WARNA_HADIR[n],
                        })),
                      }))}
                    />
                    <Legenda
                      data={komposisi.map((d) => ({ ...d, nilai: 0 }))}
                      tampilPersen={false}
                      kelas="text-xs"
                    />
                  </div>

                  <div className={`${kartuKelas} flex flex-col gap-2.5`}>
                    <p className="text-sm font-extrabold">Komposisi per Kategori</p>
                    <TumpukMendatar
                      baris={k.perKategori.map((c) => ({
                        label: c.kategori,
                        sub: `${c.peserta} peserta`,
                        segmen: URUTAN_HADIR.map((n) => ({
                          label: n,
                          nilai: ({ Hadir: c.H, Izin: c.I, Sakit: c.S, Alfa: c.A } as const)[n],
                          warna: WARNA_HADIR[n],
                        })),
                      }))}
                    />
                    <Legenda
                      data={komposisi.map((d) => ({ ...d, nilai: 0 }))}
                      tampilPersen={false}
                      kelas="text-xs"
                    />
                  </div>
                </div>

                {/* TABEL PESERTA DENGAN FILTER KRITERIA & CARI NAMA */}
                <div className={`${kartuKelas} flex flex-col gap-3 !p-4`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFilterKriteria((prev) => ({ ...prev, [k.kelompok]: null }))}
                        className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                          !kriteriaAktif ? "bg-hijau text-white" : "bg-krem text-redup hover:text-teks"
                        }`}
                      >
                        Semua ({k.peserta.length})
                      </button>
                      {URUTAN_KRITERIA.map((krit) => (
                        <button
                          key={krit}
                          type="button"
                          onClick={() =>
                            setFilterKriteria((prev) => ({
                              ...prev,
                              [k.kelompok]: prev[k.kelompok] === krit ? null : krit,
                            }))
                          }
                          className={`rounded-full px-3 py-1 text-xs font-extrabold transition ${
                            kriteriaAktif === krit ? "bg-hijau text-white" : "bg-krem text-redup hover:text-teks"
                          }`}
                        >
                          {krit} ({k.sebaran[krit]})
                        </button>
                      ))}
                    </div>

                    <input
                      type="search"
                      placeholder="Cari nama peserta..."
                      value={cariNama[k.kelompok] ?? ""}
                      onChange={(e) => setCariNama((prev) => ({ ...prev, [k.kelompok]: e.target.value }))}
                      className={`${inputKelas} !h-9 w-full text-xs sm:w-56`}
                    />
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[34rem] text-sm">
                      <thead>
                        <tr className="text-left text-xs font-extrabold uppercase text-redup">
                          <th className="p-2">No</th>
                          <th className="p-2">Nama</th>
                          <th className="p-2">L/P</th>
                          <th className="p-2">Kategori</th>
                          {URUTAN_HADIR.map((n) => (
                            <th key={n} className="p-2 text-center" style={{ color: WARNA_HADIR[n] }}>
                              {n[0]}
                            </th>
                          ))}
                          <th className="p-2 text-center">Kehadiran</th>
                          <th className="p-2">Kriteria</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pesertaTersaring.map((b, i) => (
                          <tr key={b.id} className="border-t border-garis/50 hover:bg-krem/50">
                            <td className="p-2 text-redup">{i + 1}</td>
                            <td className="p-2 font-bold">{b.nama}</td>
                            <td className="p-2">{b.jk}</td>
                            <td className="p-2">
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className="inline-block size-2.5 rounded-full"
                                  style={{ backgroundColor: warnaKategori(b.kategori) }}
                                />
                                {b.kategori}
                              </span>
                            </td>
                            {(
                              [
                                ["H", "Hadir"],
                                ["I", "Izin"],
                                ["S", "Sakit"],
                                ["A", "Alfa"],
                              ] as const
                            ).map(([huruf, n]) => (
                              <td
                                key={n}
                                className="p-2 text-center font-extrabold tabular-nums"
                                style={{ color: b[huruf] ? WARNA_HADIR[n] : "#A8B0AB" }}
                              >
                                {b[huruf]}
                              </td>
                            ))}
                            <td className="p-2">
                              <div className="flex items-center justify-center gap-2">
                                <span className="h-1.5 w-12 overflow-hidden rounded-full bg-hijau-tua/10">
                                  <span
                                    className="block h-full rounded-full bg-hijau"
                                    style={{ width: `${b.persen}%` }}
                                  />
                                </span>
                                <span className="w-9 text-right text-xs font-extrabold tabular-nums">{b.persen}%</span>
                              </div>
                            </td>
                            <td className="p-2">
                              <KriteriaChip nilai={b.kriteria} />
                            </td>
                          </tr>
                        ))}
                        {pesertaTersaring.length === 0 && (
                          <tr>
                            <td colSpan={10} className="p-4 text-center text-sm text-redup">
                              Tidak ada peserta yang cocok dengan filter saat ini.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {/* MATERI, TARGET & CATATAN RINGKAS */}
            <div className={`${kartuKelas} flex flex-col gap-2.5`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold">Materi & Target Bulan Ini</p>
                {lap.target[k.kelompok] && (
                  <span className="rounded-full bg-hijau-muda px-3 py-1 text-xs font-extrabold text-hijau-tua">
                    Target {lap.target[k.kelompok]!.periode}: Qur’an {lap.target[k.kelompok]!.quran || "-"} · Hadist{" "}
                    {lap.target[k.kelompok]!.hadist || "-"}
                  </span>
                )}
              </div>

              {lap.materi[k.kelompok].length === 0 ? (
                <p className="text-sm text-redup">Belum ada materi tercatat.</p>
              ) : (
                <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
                  {lap.materi[k.kelompok].map((m, i) => (
                    <li key={i} className="rounded-xl bg-krem/70 px-3 py-2">
                      <span className="text-xs font-bold text-redup">
                        {formatTanggal(m.tanggal)} · {LABEL_MATERI[m.jenis]}
                      </span>
                      <p className="font-extrabold">
                        {m.judul}
                        {m.halaman ? ` · Hal. ${m.halaman}` : ""}
                      </p>
                      {m.penunjang && <p className="text-xs text-redup">Penunjang: {m.penunjang}</p>}
                    </li>
                  ))}
                </ul>
              )}

              {lap.catatan[k.kelompok] && (
                <p className="rounded-xl border border-garis/60 bg-white/60 px-3 py-2 whitespace-pre-line text-xs sm:text-sm">
                  <b>Catatan tambahan:</b> {lap.catatan[k.kelompok]}
                </p>
              )}
            </div>
          </section>
        );
      })}

      {/* 3. EVENT, MUSTIN & DOKUMENTASI */}
      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Event Bulan Ini (Dihitung Terpisah)</h2>
        {lap.event.length === 0 ? (
          <div className={kartuKelas}>
            <p className="text-sm text-redup">Tidak ada event yang selesai bulan ini.</p>
          </div>
        ) : (
          <ul className="grid gap-2 md:grid-cols-2">
            {lap.event.map((e, i) => (
              <li key={i} className={`${kartuKelas} !p-4`}>
                <p className="font-extrabold">{e.judul}</p>
                <p className="mb-2 text-xs font-semibold text-redup">
                  {formatTanggal(e.tanggal)} · hadir {e.hadir} dari {e.sasaran} sasaran
                </p>
                <BatangMendatar
                  baris={[
                    { label: "Hadir", nilai: e.hadir, warna: WARNA_HADIR.Hadir },
                    { label: "Tidak hadir", nilai: Math.max(0, e.sasaran - e.hadir), warna: WARNA_HADIR.Alfa },
                  ]}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Mustin PH Bulan Ini</h2>
        {lap.mustin.length === 0 && (
          <div className={kartuKelas}>
            <p className="text-sm text-redup">Tidak ada Mustin bulan ini.</p>
          </div>
        )}
        {lap.mustin.map((m) => {
          const hitung = (s: string) => m.poin.filter((x) => x.status === s).length;
          return (
            <div key={m.tanggal} className={`${kartuKelas} flex flex-col gap-2`}>
              <p className="font-extrabold">
                {formatTanggal(m.tanggal)}{" "}
                <span className="text-sm font-bold text-redup">
                  · {m.poin.length} masalah ({hitung("Selesai")} selesai)
                </span>
              </p>
              <div className="grid gap-2 md:grid-cols-2">
                {m.poin.map((x, i) => (
                  <div key={i} className="rounded-xl bg-krem p-3 text-sm">
                    <p className="font-extrabold">{x.pokok}</p>
                    <p className="text-xs text-redup">Keputusan: {x.penyelesaian || "-"}</p>
                    <p className="mt-1 text-xs font-extrabold text-hijau-tua">
                      {x.status}
                      {x.tindak ? ` · ${x.tindak}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className={JUDUL}>Dokumentasi Bulan Ini</h2>
        {lap.dokumentasi.length === 0 && (
          <div className={kartuKelas}>
            <p className="text-sm text-redup">Tidak ada dokumentasi bulan ini.</p>
          </div>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          {lap.dokumentasi.map((d, i) => (
            <div key={i} className={`${kartuKelas} flex flex-col gap-2`}>
              <p className="font-extrabold">
                {d.judul}
                {d.tampilTanggal && d.tanggal ? ` · ${formatTanggal(d.tanggal)}` : ""}
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {d.foto.map((u, k) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={k} src={u} alt="" className="aspect-square w-full rounded-xl bg-krem object-cover" />
                ))}
              </div>
              {d.foto.length === 0 && <p className="text-xs text-redup">Foto sudah dihapus otomatis.</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}