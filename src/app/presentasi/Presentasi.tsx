"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Kriteria, LaporanBulanan } from "@/lib/laporan";
import { LABEL_MATERI, type JenisMateri } from "@/lib/materi";
import { Bandingkan, BatangMendatar, Donat, Legenda, TumpukMendatar, TumpukMenegak, type Irisan } from "@/components/Grafik";
import { URUTAN_HADIR, WARNA_AKTIF, WARNA_HADIR, WARNA_JK, WARNA_KRITERIA, warnaKategori } from "@/lib/warna";

const URUTAN: Exclude<Kriteria, "-">[] = ["Baik", "Cukup", "Kurang", "Sangat kurang"];
const WARNA: Record<Kriteria, string> = {
  Baik: "bg-hijau-muda text-hijau-tua", Cukup: "bg-sky-100 text-sky-900", Kurang: "bg-kuning-muda text-kuning-tua",
  "Sangat kurang": "bg-red-100 text-red-800", "-": "bg-neutral-200 text-redup",
};
const BARIS_PER_SLIDE = 9;
const FOTO_PER_SLIDE = 4;

function Slide({ judul, sub, children }: { judul: string; sub?: string; children: ReactNode }) {
  return (
    <div className="flex h-full w-full flex-col gap-[2cqw] bg-krem p-[3.5cqw]">
      <div>
        <p className="text-[1.5cqw] font-bold text-redup">Pengajian Remaja</p>
        <h1 className="text-[3.6cqw] font-extrabold leading-tight">{judul}</h1>
        {sub && <p className="text-[1.6cqw] text-redup">{sub}</p>}
      </div>
      <div className="min-h-0 flex-1">{children}</div>
    </div>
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
  const dAktif: Irisan[] = [{ label: "Aktif", nilai: aktif, warna: WARNA_AKTIF.Aktif }, { label: "Nonaktif", nilai: nonaktif, warna: WARNA_AKTIF.Nonaktif }];
  const dJk: Irisan[] = [{ label: "Laki-laki", nilai: laki, warna: WARNA_JK.Laki }, { label: "Perempuan", nilai: perempuan, warna: WARNA_JK.Perempuan }];
  const komposisiDari = (k: { H: number; I: number; S: number; A: number }): Irisan[] =>
    URUTAN_HADIR.map((n) => ({ label: n, nilai: ({ Hadir: k.H, Izin: k.I, Sakit: k.S, Alfa: k.A } as const)[n], warna: WARNA_HADIR[n] }));
  const tglPendek = (t: string) => new Date(`${t}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "short" });

  slide.push(
    <Slide key="sensus" judul="Data Sensus Peserta" sub={l.namaBulan}>
      <div className="grid h-full grid-cols-[1fr_1fr_1.6fr] gap-[1.6cqw]">
        {[["Aktif dan nonaktif", dAktif, "aktif"], ["Laki-laki dan perempuan", dJk, "aktif"]].map(([judul, data, sub]) => (
          <div key={String(judul)} className="flex flex-col items-center gap-[1.4cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
            <p className="self-start text-[1.7cqw] font-extrabold">{String(judul)}</p>
            <Donat lebar="15cqw" data={data as Irisan[]} judul={String(judul)} tengah={String(aktif)} subTengah={String(sub)} />
            <Legenda data={data as Irisan[]} kelas="flex-col text-[1.5cqw]" />
          </div>
        ))}
        <div className="flex flex-col gap-[1.4cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
          <p className="text-[1.7cqw] font-extrabold">Per kategori (aktif)</p>
          <TumpukMendatar kelas="text-[1.5cqw]" baris={l.sensus.map((x) => ({ label: x.kategori, sub: `${x.total} aktif`, segmen: [{ label: "Laki-laki", nilai: x.L, warna: WARNA_JK.Laki }, { label: "Perempuan", nilai: x.P, warna: WARNA_JK.Perempuan }] }))} />
          <div className="mt-auto grid grid-cols-4 gap-[0.8cqw]">
            {l.sensus.map((x) => (
              <div key={x.kategori} className="rounded-[1.2cqw] bg-krem p-[1cqw] text-center" style={{ borderTop: `0.5cqw solid ${warnaKategori(x.kategori)}` }}>
                <p className="text-[1.4cqw] font-extrabold">{x.kategori}</p>
                <p className="text-[3cqw] font-extrabold leading-none text-hijau-tua">{x.total}</p>
                <p className="mt-[0.4cqw] text-[1.1cqw] text-redup">Nonaktif {x.nonaktif}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>,
  );

  slide.push(
    <Slide key="ringkasan" judul="Ringkasan Kehadiran" sub={l.namaBulan}>
      <div className="grid h-full grid-cols-2 gap-[2cqw]">
        {l.kelompok.map((k) => {
          const kom = komposisiDari(k);
          return (
            <div key={k.kelompok} className="flex flex-col gap-[1.2cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
              <p className="text-[2.4cqw] font-extrabold">{k.kelompok} <span className="text-[1.5cqw] font-bold text-redup">· {k.sesi} sesi</span></p>
              <div className="grid grid-cols-4 gap-[0.8cqw] text-center">
                {kom.map((d) => (
                  <div key={d.label} className="rounded-[1.2cqw] py-[0.8cqw]" style={{ backgroundColor: `${d.warna}26`, boxShadow: `inset 0 0 0 0.15cqw ${d.warna}88` }}>
                    <p className="text-[2.6cqw] font-extrabold leading-none" style={{ color: d.warna }}>{d.nilai}</p>
                    <p className="mt-[0.3cqw] text-[1.3cqw] font-bold">{d.label}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-[1.6cqw]">
                <Donat lebar="11.5cqw" data={kom} judul={`Komposisi kehadiran ${k.kelompok}`} tengah={`${k.persen}%`} subTengah="hadir" />
                <div className="flex-1"><BatangMendatar kelas="text-[1.35cqw]" baris={URUTAN.map((n) => ({ label: n, nilai: k.sebaran[n], warna: WARNA_KRITERIA[n] }))} /></div>
              </div>
              <ul className="mt-auto rounded-[1.4cqw] bg-hijau p-[1.3cqw] text-[1.45cqw] font-bold text-white">{l.ringkasan[k.kelompok].map((t) => <li key={t}>{t}</li>)}</ul>
            </div>
          );
        })}
      </div>
    </Slide>,
  );

  l.kelompok.forEach((k) => {
    if (k.sesi === 0) return;
    const kom = komposisiDari(k);
    const lalu = l.lalu[k.kelompok];
    const adaLalu = lalu && lalu.sesi > 0;
    slide.push(
      <Slide key={`grafik-${k.kelompok}`} judul={`Grafik Kehadiran ${k.kelompok}`} sub={l.namaBulan}>
        <div className="grid h-full grid-cols-[1.25fr_1fr] gap-[1.6cqw]">
          <div className="flex flex-col gap-[1cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
            <p className="text-[1.7cqw] font-extrabold">Kehadiran tiap sesi</p>
            <TumpukMenegak mode="persen" tinggiCss="17cqw" kelas="text-[1.3cqw]" kolom={k.perSesi.map((x) => ({ label: tglPendek(x.tanggal), atas: `${Math.round((x.H / Math.max(1, x.H + x.I + x.S + x.A)) * 100)}%`, segmen: komposisiDari(x) }))} />
            <div className="mt-auto"><Legenda data={kom.map((d) => ({ ...d, nilai: 0 }))} tampilPersen={false} kelas="text-[1.3cqw]" /></div>
          </div>
          <div className="flex flex-col gap-[1.4cqw]">
            <div className="rounded-[2cqw] bg-white p-[1.8cqw]">
              <p className="mb-[1cqw] text-[1.7cqw] font-extrabold">Per kategori</p>
              <TumpukMendatar kelas="text-[1.4cqw]" baris={k.perKategori.map((c) => ({ label: c.kategori, sub: `${c.peserta} peserta`, segmen: komposisiDari(c) }))} />
            </div>
            <div className="flex flex-1 flex-col justify-center gap-[1.2cqw] rounded-[2cqw] bg-white p-[1.8cqw]">
              <p className="text-[1.7cqw] font-extrabold">Dibanding bulan lalu</p>
              <Bandingkan kelas="text-[1.4cqw]" label="Persentase hadir" nilai={k.persen} lalu={adaLalu ? lalu.persen : null} warna={WARNA_HADIR.Hadir} />
              <Bandingkan kelas="text-[1.4cqw]" label="Jumlah alfa" nilai={k.A} lalu={adaLalu ? lalu.A : null} satuan="" warna={WARNA_HADIR.Alfa} />
            </div>
          </div>
        </div>
      </Slide>,
    );
  });

  l.kelompok.forEach((k) => {
    const bagian = bagi(k.peserta, BARIS_PER_SLIDE);
    bagian.forEach((baris, i) => {
      slide.push(
        <Slide key={`daftar-${k.kelompok}-${i}`} judul={`Daftar Peserta ${k.kelompok}`} sub={`${l.namaBulan}${bagian.length > 1 ? ` · bagian ${i + 1} dari ${bagian.length}` : ""}`}>
          <div className="rounded-[1.6cqw] bg-white p-[1cqw]">
            <table className="w-full text-[1.7cqw]">
              <thead><tr className="bg-hijau-muda text-left text-[1.4cqw] font-extrabold text-hijau-tua"><th className="p-[0.7cqw]">No</th><th className="p-[0.7cqw]">Nama</th><th className="p-[0.7cqw]">L/P</th><th className="p-[0.7cqw]">Kategori</th><th className="p-[0.7cqw] text-center" style={{ color: WARNA_HADIR.Hadir }}>H</th><th className="p-[0.7cqw] text-center" style={{ color: WARNA_HADIR.Izin }}>I</th><th className="p-[0.7cqw] text-center" style={{ color: WARNA_HADIR.Sakit }}>S</th><th className="p-[0.7cqw] text-center" style={{ color: WARNA_HADIR.Alfa }}>A</th><th className="p-[0.7cqw]">Kriteria</th></tr></thead>
              <tbody>
                {baris.map((b, j) => (
                  <tr key={b.id} className={j % 2 ? "bg-krem/60" : ""}>
                    <td className="p-[0.7cqw] text-redup">{i * BARIS_PER_SLIDE + j + 1}</td><td className="p-[0.7cqw] font-bold">{b.nama}</td><td className="p-[0.7cqw]">{b.jk}</td><td className="p-[0.7cqw]">{b.kategori}</td>
                    <td className="p-[0.7cqw] text-center font-extrabold" style={{ color: b.H ? WARNA_HADIR.Hadir : "#A8B0AB" }}>{b.H}</td><td className="p-[0.7cqw] text-center font-extrabold" style={{ color: b.I ? WARNA_HADIR.Izin : "#A8B0AB" }}>{b.I}</td><td className="p-[0.7cqw] text-center font-extrabold" style={{ color: b.S ? WARNA_HADIR.Sakit : "#A8B0AB" }}>{b.S}</td><td className="p-[0.7cqw] text-center font-extrabold" style={{ color: b.A ? WARNA_HADIR.Alfa : "#A8B0AB" }}>{b.A}</td>
                    <td className="p-[0.7cqw]"><span className="rounded-full px-[1.2cqw] py-[0.2cqw] text-[1.4cqw] font-extrabold" style={{ backgroundColor: `${WARNA_KRITERIA[b.kriteria]}22`, color: WARNA_KRITERIA[b.kriteria], boxShadow: `inset 0 0 0 0.12cqw ${WARNA_KRITERIA[b.kriteria]}66` }}>{b.kriteria}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {baris.length === 0 && <p className="p-[2cqw] text-[2cqw] text-redup">Belum ada data kehadiran bulan ini.</p>}
          </div>
        </Slide>,
      );
    });
  });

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
                {l.materi[k.kelompok].filter((m) => m.jenis === j).slice(0, 6).map((m, i) => (
                  <li key={i} className="border-t border-garis/50 pt-[0.6cqw] text-[1.3cqw]"><p className="font-bold">{m.judul}{m.halaman ? ` · Hal. ${m.halaman}` : ""}</p>{m.penunjang && <p className="text-redup">Penunjang: {m.penunjang}</p>}</li>
                ))}
              </ul>
            </div>
          ))}
          <div className="flex flex-1 flex-col gap-[1.4cqw]">
            <div className="rounded-[1.6cqw] bg-hijau p-[1.4cqw] text-white"><p className="text-[1.2cqw] font-bold uppercase tracking-widest">Target {t?.periode ?? ""}</p><p className="text-[1.6cqw] font-extrabold">{t ? `Qur’an: ${t.quran || "-"} · Hadist: ${t.hadist || "-"}` : "Belum ada target"}</p></div>
            <div className="flex-1 overflow-hidden rounded-[2cqw] bg-white p-[2cqw] shadow"><p className="text-[2.2cqw] font-extrabold text-hijau-tua">Catatan tambahan</p><p className="mt-[0.8cqw] whitespace-pre-line text-[1.7cqw] leading-snug">{l.catatan[k.kelompok] || "-"}</p></div>
          </div>
        </div>
      </Slide>,
    );
  });

  l.mustin.forEach((m, mi) => {
    const bagian = bagi(m.poin, 4);
    bagian.forEach((poin, i) => {
      slide.push(
        <Slide key={`mustin-${mi}-${i}`} judul="Mustin PH" sub={`${new Date(`${m.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })}${bagian.length > 1 ? ` · bagian ${i + 1} dari ${bagian.length}` : ""}`}>
          <div className="rounded-[1.6cqw] bg-white p-[1cqw]">
            <table className="w-full text-[1.6cqw]">
              <thead><tr className="bg-hijau-muda text-left text-[1.4cqw] font-extrabold text-hijau-tua"><th className="p-[0.8cqw]">Pokok masalah (pembahasan)</th><th className="p-[0.8cqw]">Penyelesaian masalah (keputusan)</th><th className="p-[0.8cqw]">Status</th><th className="p-[0.8cqw]">Tindak lanjut</th></tr></thead>
              <tbody>
                {poin.map((p, j) => (
                  <tr key={j} className={`align-top ${j % 2 ? "bg-krem/60" : ""}`}>
                    <td className="p-[0.8cqw] font-bold">{p.pokok}</td><td className="p-[0.8cqw]">{p.penyelesaian || "-"}</td>
                    <td className="p-[0.8cqw]"><span className={`rounded-full px-[1cqw] py-[0.2cqw] text-[1.3cqw] font-extrabold ${p.status === "Selesai" ? "bg-hijau-muda text-hijau-tua" : p.status === "Belum selesai" ? "bg-kuning-muda text-kuning-tua" : "bg-sky-100 text-sky-900"}`}>{p.status}</span></td>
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

  l.dokumentasi.forEach((d, di) => {
    const tanggalText = d.tampilTanggal && d.tanggal
      ? new Date(`${d.tanggal}T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })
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
      const subJudul = bagianFoto.length > 1
        ? `${tanggalText} · bagian ${idxBagian + 1} dari ${bagianFoto.length}`
        : tanggalText;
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

  slide.push(
    <div key="penutup" className="flex h-full w-full flex-col items-center justify-center gap-[1.6cqw] bg-hijau text-center text-white">
      <p className="text-[6cqw] font-extrabold">Terima kasih</p>
      <p className="text-[2.4cqw]">Laporan Pengajian Remaja · {l.namaBulan}</p>
    </div>,
  );
  return slide;
}

export default function Presentasi({ laporan }: { laporan: LaporanBulanan }) {
  const slide = useRef(buatSlide(laporan)).current;
  const [i, setI] = useState(0);
  const kotak = useRef<HTMLDivElement>(null);
  const maju = useCallback(() => setI((n) => Math.min(n + 1, slide.length - 1)), [slide.length]);
  const mundur = useCallback(() => setI((n) => Math.max(n - 1, 0)), []);

  useEffect(() => {
    const tombol = (e: KeyboardEvent) => {
      if (["ArrowRight", "PageDown", " "].includes(e.key)) { e.preventDefault(); maju(); }
      if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); mundur(); }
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
    <div ref={kotak} className="flex min-h-dvh w-full max-w-full flex-col items-center justify-between overflow-x-hidden bg-black">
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
            ← <span className="hidden xs:inline sm:inline">Sebelumnya</span>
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
            <span className="hidden xs:inline sm:inline">Berikutnya </span>→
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