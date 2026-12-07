import { teksDiAtas } from "@/lib/warna";

export type Irisan = { label: string; nilai: number; warna: string };

const persenDari = (n: number, total: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

// Legenda berisi warna, nama, angka, dan persen supaya tidak hanya bergantung pada warna.
export function Legenda({ data, kelas = "text-sm", tampilPersen = true }: { data: Irisan[]; kelas?: string; tampilPersen?: boolean }) {
  const total = data.reduce((a, d) => a + d.nilai, 0);
  return (
    <ul className={`flex flex-wrap gap-x-4 gap-y-1.5 ${kelas}`}>
      {data.map((d) => (
        <li key={d.label} className="flex items-center gap-1.5">
          <span className="inline-block size-3 shrink-0 rounded-[0.2em]" style={{ backgroundColor: d.warna }} />
          <span className="font-bold">{d.label}</span>
          <span className="tabular-nums">{d.nilai}{tampilPersen && total > 0 ? ` (${persenDari(d.nilai, total)}%)` : ""}</span>
        </li>
      ))}
    </ul>
  );
}

// Grafik donat. Isi tengah ditulis lewat prop tengah (misalnya total atau persen).
export function Donat({ data, ukuran = 140, tebal = 22, tengah, subTengah, judul, lebar }: { data: Irisan[]; ukuran?: number; tebal?: number; tengah?: string; subTengah?: string; judul: string; lebar?: string }) {
  const total = data.reduce((a, d) => a + d.nilai, 0);
  const r = (ukuran - tebal) / 2;
  const keliling = 2 * Math.PI * r;
  let awal = 0;
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: lebar ?? "100%", maxWidth: lebar ? undefined : ukuran, aspectRatio: "1", containerType: "inline-size" }}>
      <svg viewBox={`0 0 ${ukuran} ${ukuran}`} role="img" aria-label={`${judul}: ${data.map((d) => `${d.label} ${d.nilai}`).join(", ")}`} className="h-full w-full -rotate-90">
        <circle cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke="rgb(11 59 46 / .09)" strokeWidth={tebal} />
        {total > 0 && data.filter((d) => d.nilai > 0).map((d) => {
          const panjang = (d.nilai / total) * keliling;
          const el = <circle key={d.label} cx={ukuran / 2} cy={ukuran / 2} r={r} fill="none" stroke={d.warna} strokeWidth={tebal} strokeDasharray={`${Math.max(panjang - 2, 0.5)} ${keliling}`} strokeDashoffset={-awal} />;
          awal += panjang;
          return el;
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-extrabold leading-none tabular-nums" style={{ fontSize: "21cqw" }}>{tengah ?? total}</span>
        {subTengah && <span className="mt-[2cqw] text-redup" style={{ fontSize: "9cqw" }}>{subTengah}</span>}
      </div>
    </div>
  );
}

// Batang mendatar sederhana: satu warna per baris.
export function BatangMendatar({ baris, kelas = "text-sm" }: { baris: Irisan[]; kelas?: string }) {
  const maks = Math.max(1, ...baris.map((b) => b.nilai));
  return (
    <div className={`flex flex-col gap-2 ${kelas}`}>
      {baris.map((b) => (
        <div key={b.label} className="flex items-center gap-2">
          <span className="w-[7.5em] shrink-0 font-bold">{b.label}</span>
          <span className="h-[1.1em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10">
            <span className="block h-full rounded-full" style={{ width: `${(b.nilai / maks) * 100}%`, backgroundColor: b.warna, minWidth: b.nilai > 0 ? "0.4em" : 0 }} />
          </span>
          <span className="w-[2.4em] shrink-0 text-right font-extrabold tabular-nums">{b.nilai}</span>
        </div>
      ))}
    </div>
  );
}

export type BarisTumpuk = { label: string; sub?: string; segmen: Irisan[] };

// Batang tumpuk mendatar (misalnya per kategori). Lebar dinormalkan ke 100% agar komposisi mudah dibandingkan.
export function TumpukMendatar({ baris, kelas = "text-sm" }: { baris: BarisTumpuk[]; kelas?: string }) {
  return (
    <div className={`flex flex-col gap-2.5 ${kelas}`}>
      {baris.map((b) => {
        const total = b.segmen.reduce((a, s) => a + s.nilai, 0);
        return (
          <div key={b.label} className="flex items-center gap-2">
            <span className="w-[5.5em] shrink-0 font-bold leading-tight">{b.label}{b.sub && <span className="block text-[.8em] font-medium text-redup">{b.sub}</span>}</span>
            <span className="flex h-[1.9em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10">
              {total > 0 && b.segmen.filter((s) => s.nilai > 0).map((s) => (
                <span key={s.label} title={`${s.label} ${s.nilai}`} className="flex h-full items-center justify-center text-[.75em] font-extrabold tabular-nums" style={{ width: `${(s.nilai / total) * 100}%`, backgroundColor: s.warna, color: teksDiAtas(s.warna) }}>{(s.nilai / total) > 0.09 ? s.nilai : ""}</span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export type KolomTumpuk = { label: string; atas?: string; segmen: Irisan[] };

// Kolom tumpuk menegak (per sesi atau per bulan). mode "persen": tinggi 100% = komposisi; "mutlak": tinggi relatif terhadap kolom terbesar.
export function TumpukMenegak({ kolom, tinggi = 150, tinggiCss, mode = "persen", kelas = "text-xs" }: { kolom: KolomTumpuk[]; tinggi?: number; tinggiCss?: string; mode?: "persen" | "mutlak"; kelas?: string }) {
  const dasar = tinggiCss ?? `${tinggi}px`;
  const maks = Math.max(1, ...kolom.map((k) => k.segmen.reduce((a, s) => a + s.nilai, 0)));
  return (
    <div className={`flex items-end gap-[3%] ${kelas}`} style={{ height: `calc(${dasar} + 3.2em)` }} role="img" aria-label={kolom.map((k) => `${k.label}: ${k.segmen.map((s) => `${s.label} ${s.nilai}`).join(", ")}`).join("; ")}>
      {kolom.map((k) => {
        const total = k.segmen.reduce((a, s) => a + s.nilai, 0);
        const skala = mode === "persen" ? 1 : total / maks;
        return (
          <div key={k.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="font-extrabold tabular-nums">{k.atas ?? ""}</span>
            <div className="flex w-full max-w-14 flex-col-reverse overflow-hidden rounded-t-lg bg-hijau-tua/10" style={{ height: `max(${total > 0 ? 6 : 3}px, calc(${dasar} * ${skala}))` }}>
              {total > 0 && k.segmen.filter((s) => s.nilai > 0).map((s) => (
                <span key={s.label} title={`${s.label} ${s.nilai}`} style={{ height: `${(s.nilai / total) * 100}%`, backgroundColor: s.warna }} />
              ))}
            </div>
            <span className="w-full truncate text-center text-redup">{k.label}</span>
          </div>
        );
      })}
    </div>
  );
}

// Dua batang berdampingan untuk membandingkan bulan ini dengan bulan lalu.
export function Bandingkan({ label, nilai, lalu, satuan = "%", warna, kelas = "text-sm" }: { label: string; nilai: number; lalu: number | null; satuan?: string; warna: string; kelas?: string }) {
  const maks = Math.max(1, nilai, lalu ?? 0);
  const selisih = lalu === null ? null : nilai - lalu;
  return (
    <div className={`flex flex-col gap-1.5 ${kelas}`}>
      <div className="flex items-center justify-between font-bold"><span>{label}</span>{selisih !== null && <span className="tabular-nums" style={{ color: selisih > 0 ? "#157347" : selisih < 0 ? "#B42318" : undefined }}>{selisih > 0 ? "▲" : selisih < 0 ? "▼" : "="} {Math.abs(selisih)}{satuan}</span>}</div>
      {[["Bulan ini", nilai, warna], ["Bulan lalu", lalu, "#A8B0AB"]].map(([n, v, w]) => (
        <div key={String(n)} className="flex items-center gap-2">
          <span className="w-[5.5em] shrink-0 text-redup">{n}</span>
          <span className="h-[1em] flex-1 overflow-hidden rounded-full bg-hijau-tua/10"><span className="block h-full rounded-full" style={{ width: `${v === null ? 0 : ((v as number) / maks) * 100}%`, backgroundColor: String(w) }} /></span>
          <span className="w-[3.2em] shrink-0 text-right font-extrabold tabular-nums">{v === null ? "-" : `${v}${satuan}`}</span>
        </div>
      ))}
    </div>
  );
}
