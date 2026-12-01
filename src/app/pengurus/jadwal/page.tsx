import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { KOLOM_SESI, LABEL_STATUS, WARNA_STATUS, jam, labelSesi, sekarangWIB, type Sesi } from "@/lib/sesi";
import { tutupSesiLewat } from "@/lib/sesi-server";
import { formatTanggal } from "@/lib/waktu";

type Param = Promise<{ bulan?: string; kelompok?: string; jenis?: string }>;

function geserBulan(bulan: string, selisih: number): string {
  const [t, b] = bulan.split("-").map(Number);
  const d = new Date(Date.UTC(t, b - 1 + selisih, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default async function JadwalSesi({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const sekarang = sekarangWIB();
  const p = await searchParams;
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarang.tanggal.slice(0, 7);
  const jenis = p.jenis === "rutin" || p.jenis === "event" ? p.jenis : "";
  await tutupSesiLewat();

  const db = buatClientAdmin();
  const { data: kel } = await db.from("kelompok").select("id, nama").order("id");
  const daftarKelompok = (kel ?? []) as { id: number; nama: string }[];
  const idKelompok = daftarKelompok.find((k) => k.nama === p.kelompok)?.id;

  let kueri = db.from("sesi").select(KOLOM_SESI).gte("tanggal", `${bulan}-01`).lt("tanggal", `${geserBulan(bulan, 1)}-01`).order("tanggal").order("jam_buka");
  if (jenis) kueri = kueri.eq("jenis", jenis);
  if (idKelompok) kueri = kueri.eq("kelompok_id", idKelompok);
  const { data } = await kueri;
  const daftar = (data ?? []) as unknown as Sesi[];

  const tautan = (ubah: Record<string, string>) => {
    const q = new URLSearchParams();
    const nilai: Record<string, string> = { bulan, kelompok: p.kelompok ?? "", jenis, ...ubah };
    for (const [k, v] of Object.entries(nilai)) if (v) q.set(k, v);
    return `/pengurus/jadwal?${q.toString()}`;
  };
  const chip = (aktif: boolean) => `inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${aktif ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`;
  const namaBulan = new Date(`${bulan}-01T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Jadwal sesi</h1>
        <div className="flex gap-2">
          <Link href="/pengurus/jadwal/rutin" className="inline-flex h-11 items-center rounded-xl bg-hijau px-4 text-sm font-extrabold text-white">+ Rutin</Link>
          <Link href="/pengurus/jadwal/event" className="inline-flex h-11 items-center rounded-xl border-[1.5px] border-hijau bg-white px-4 text-sm font-extrabold text-hijau-tua">+ Event</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href={tautan({ kelompok: "" })} className={chip(!p.kelompok)}>Semua kelompok</Link>
        {daftarKelompok.map((k) => <Link key={k.id} href={tautan({ kelompok: k.nama })} className={chip(p.kelompok === k.nama)}>{k.nama}</Link>)}
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={tautan({ jenis: "" })} className={chip(!jenis)}>Semua</Link>
        <Link href={tautan({ jenis: "rutin" })} className={chip(jenis === "rutin")}>Rutin</Link>
        <Link href={tautan({ jenis: "event" })} className={chip(jenis === "event")}>Event</Link>
      </div>

      <div className="flex items-center justify-between">
        <Link href={tautan({ bulan: geserBulan(bulan, -1) })} aria-label="Bulan sebelumnya" className="flex size-11 items-center justify-center rounded-xl border-[1.5px] border-garis bg-white text-lg font-extrabold text-hijau-tua">‹</Link>
        <p className="text-lg font-extrabold capitalize">{namaBulan}</p>
        <Link href={tautan({ bulan: geserBulan(bulan, 1) })} aria-label="Bulan berikutnya" className="flex size-11 items-center justify-center rounded-xl border-[1.5px] border-garis bg-white text-lg font-extrabold text-hijau-tua">›</Link>
      </div>

      {daftar.length === 0 ? (
        <div className={kartuKelas}><p className="text-redup">Belum ada sesi di bulan ini. Buat jadwal rutin atau event.</p></div>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {daftar.map((s) => (
            <li key={s.id}>
              <Link href={`/pengurus/jadwal/${s.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2 shadow-sm">
                <span className="min-w-0">
                  <span className="block font-extrabold">{formatTanggal(s.tanggal)}</span>
                  <span className="block truncate text-sm text-redup">{s.jenis === "event" ? "Event" : "Rutin"} · {labelSesi(s)} · {jam(s.jam_buka)}</span>
                </span>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${WARNA_STATUS[s.status]}`}>{LABEL_STATUS[s.status]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
