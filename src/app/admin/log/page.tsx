import Link from "next/link";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas } from "@/components/gaya";

type Param = Promise<{ jenis?: string; pengguna?: string; dari?: string; sampai?: string; hal?: string }>;
type Baris = { id: number; pengguna_id: string | null; aksi: string; objek: string | null; objek_id: string | null; data_sebelum: unknown; data_sesudah: unknown; waktu: string };

const JENIS: Record<string, { label: string; objek: string[] }> = {
  peserta: { label: "Peserta", objek: ["peserta"] },
  sesi: { label: "Sesi dan absensi", objek: ["sesi", "absensi"] },
  materi: { label: "Materi", objek: ["target_materi", "catatan_materi"] },
  mustin: { label: "Mustin", objek: ["mustin"] },
  dokumentasi: { label: "Dokumentasi", objek: ["dokumentasi"] },
  akun: { label: "Akun", objek: ["pengguna"] },
  pengaturan: { label: "Pengaturan", objek: ["pengaturan", "kas_rekening"] },
};
const PER_HALAMAN = 50;
const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;
const hariBerikut = (t: string) => new Date(new Date(`${t}T00:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10);

export default async function ActivityLog({ searchParams }: { searchParams: Param }) {
  await wajibAdmin();
  const p = await searchParams;
  const jenis = p.jenis && JENIS[p.jenis] ? p.jenis : "";
  const hal = Math.max(1, Number(p.hal) || 1);
  const db = buatClientAdmin();

  let kueri = db
    .from("activity_log")
    .select("id, pengguna_id, aksi, objek, objek_id, data_sebelum, data_sesudah, waktu", { count: "exact" })
    .order("waktu", { ascending: false })
    .range((hal - 1) * PER_HALAMAN, hal * PER_HALAMAN - 1);
  if (jenis) kueri = kueri.in("objek", JENIS[jenis].objek);
  if (p.pengguna && /^[0-9a-f-]{36}$/i.test(p.pengguna)) kueri = kueri.eq("pengguna_id", p.pengguna);
  if (p.dari && POLA_TANGGAL.test(p.dari)) kueri = kueri.gte("waktu", `${p.dari}T00:00:00+07:00`);
  if (p.sampai && POLA_TANGGAL.test(p.sampai)) kueri = kueri.lt("waktu", `${hariBerikut(p.sampai)}T00:00:00+07:00`);

  const [{ data, count }, { data: orang }] = await Promise.all([kueri, db.from("profil").select("id, nama_lengkap").order("nama_lengkap")]);
  const baris = (data ?? []) as Baris[];
  const daftarOrang = (orang ?? []) as { id: string; nama_lengkap: string }[];
  const nama = new Map(daftarOrang.map((o) => [o.id, o.nama_lengkap]));
  const total = count ?? 0;
  const halamanAkhir = Math.max(1, Math.ceil(total / PER_HALAMAN));

  const tautan = (ubah: Record<string, string>) => {
    const q = new URLSearchParams();
    const nilai: Record<string, string> = { jenis, pengguna: p.pengguna ?? "", dari: p.dari ?? "", sampai: p.sampai ?? "", hal: "", ...ubah };
    for (const [k, v] of Object.entries(nilai)) if (v) q.set(k, v);
    return `/admin/log?${q.toString()}`;
  };
  const chip = (aktif: boolean) => `inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${aktif ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`;
  const ada = (v: unknown) => v !== null && v !== undefined;

  return (
    <div className="flex flex-col gap-4">
      <div><h1 className="text-3xl font-extrabold">Activity log</h1><p className="text-sm text-redup">{total} catatan · waktu dalam WIB</p></div>

      <div className="flex flex-wrap gap-2">
        <Link href={tautan({ jenis: "" })} className={chip(!jenis)}>Semua</Link>
        {Object.entries(JENIS).map(([k, v]) => <Link key={k} href={tautan({ jenis: k })} className={chip(jenis === k)}>{v.label}</Link>)}
      </div>

      <form className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="jenis" value={jenis} />
        <label className="flex flex-col gap-1 text-sm font-bold">Pengguna
          <select name="pengguna" defaultValue={p.pengguna ?? ""} className={`${inputKelas} sm:w-56`}><option value="">Semua</option>{daftarOrang.map((o) => <option key={o.id} value={o.id}>{o.nama_lengkap}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Dari<input type="date" name="dari" defaultValue={p.dari ?? ""} className={`${inputKelas} sm:w-44`} /></label>
        <label className="flex flex-col gap-1 text-sm font-bold">Sampai<input type="date" name="sampai" defaultValue={p.sampai ?? ""} className={`${inputKelas} sm:w-44`} /></label>
        <button type="submit" className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Terapkan</button>
      </form>

      {baris.length === 0 && <div className={kartuKelas}><p className="text-redup">Tidak ada catatan untuk filter ini.</p></div>}
      <ul className="flex flex-col gap-2">
        {baris.map((b) => (
          <li key={b.id} className="rounded-2xl bg-white p-3 shadow-sm">
            <p className="text-xs text-redup">{new Date(b.waktu).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" })} · {b.pengguna_id ? (nama.get(b.pengguna_id) ?? "Akun terhapus") : "Sistem"}</p>
            <p className="font-extrabold">{b.aksi}{b.objek ? <span className="font-bold text-redup"> · {b.objek}</span> : null}</p>
            {(ada(b.data_sebelum) || ada(b.data_sesudah)) && (
              <details className="mt-1">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold text-hijau-tua">Lihat isi perubahan</summary>
                <div className="grid gap-2 text-xs md:grid-cols-2">
                  {ada(b.data_sebelum) && <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-krem p-2"><b>Sebelum</b>{"\n"}{JSON.stringify(b.data_sebelum, null, 2)}</pre>}
                  {ada(b.data_sesudah) && <pre className="overflow-x-auto whitespace-pre-wrap rounded-xl bg-hijau-muda p-2"><b>Sesudah</b>{"\n"}{JSON.stringify(b.data_sesudah, null, 2)}</pre>}
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between">
        {hal > 1 ? <Link href={tautan({ hal: String(hal - 1) })} className={chip(false)}>← Sebelumnya</Link> : <span />}
        <span className="text-sm font-bold text-redup">Halaman {hal} dari {halamanAkhir}</span>
        {hal < halamanAkhir ? <Link href={tautan({ hal: String(hal + 1) })} className={chip(false)}>Berikutnya →</Link> : <span />}
      </div>
    </div>
  );
}
