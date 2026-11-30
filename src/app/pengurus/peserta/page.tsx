import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas, tombolSekunder } from "@/components/gaya";

type Param = Promise<{ q?: string; kategori?: string; status?: string }>;
type Baris = {
  id: string;
  nama_lengkap: string;
  jenis_kelamin: string;
  nama_orang_tua: string | null;
  kategori: { nama: string } | { nama: string }[] | null;
};

export default async function DaftarPeserta({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const { q = "", kategori = "", status = "aktif" } = await searchParams;
  const statusAktif = status === "nonaktif" ? "nonaktif" : "aktif";

  const db = buatClientAdmin();
  const { data: kat } = await db.from("kategori").select("id, nama").order("urutan");
  const daftarKategori = (kat ?? []) as { id: number; nama: string }[];
  const idKategori = daftarKategori.find((k) => k.nama === kategori)?.id;

  let kueri = db
    .from("peserta")
    .select("id, nama_lengkap, jenis_kelamin, nama_orang_tua, kategori:kategori_id(nama)")
    .is("dihapus_pada", null)
    .eq("status", statusAktif)
    .order("nama_lengkap")
    .limit(1000);
  if (idKategori) kueri = kueri.eq("kategori_id", idKategori);
  const cari = q.trim().replace(/[%_,()]/g, " ");
  if (cari) kueri = kueri.ilike("nama_lengkap", `%${cari}%`);
  const { data } = await kueri;
  const daftar = (data ?? []) as unknown as Baris[];

  const tautan = (ubah: Record<string, string>) => {
    const p = new URLSearchParams();
    const nilai: Record<string, string> = { q, kategori, status: statusAktif, ...ubah };
    for (const [k, v] of Object.entries(nilai)) if (v) p.set(k, v);
    const s = p.toString();
    return `/pengurus/peserta${s ? `?${s}` : ""}`;
  };
  const chip = (aktif: boolean) =>
    `inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${
      aktif ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"
    }`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Peserta</h1>
        <Link href="/pengurus/peserta/baru" className="inline-flex h-11 items-center rounded-xl bg-hijau px-5 text-sm font-extrabold text-white">
          + Tambah
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/pengurus/peserta/impor" className={tombolSekunder}>Impor Excel</Link>
        <Link href="/pengurus/peserta/pindah" className={tombolSekunder}>Pindah kategori</Link>
      </div>

      <form className="flex gap-2">
        <input type="hidden" name="kategori" value={kategori} />
        <input type="hidden" name="status" value={statusAktif} />
        <input name="q" defaultValue={q} placeholder="Cari nama peserta" aria-label="Cari nama peserta" className={inputKelas} />
        <button type="submit" className="h-12 shrink-0 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Cari</button>
      </form>

      <div className="flex flex-wrap gap-2">
        <Link href={tautan({ kategori: "" })} className={chip(!kategori)}>Semua</Link>
        {daftarKategori.map((k) => (
          <Link key={k.id} href={tautan({ kategori: k.nama })} className={chip(kategori === k.nama)}>{k.nama}</Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-redup">{daftar.length} peserta {statusAktif}</p>
        <div className="flex gap-2">
          <Link href={tautan({ status: "aktif" })} className={chip(statusAktif === "aktif")}>Aktif</Link>
          <Link href={tautan({ status: "nonaktif" })} className={chip(statusAktif === "nonaktif")}>Nonaktif</Link>
        </div>
      </div>

      {daftar.length === 0 ? (
        <div className={kartuKelas}>
          <p className="text-redup">Belum ada peserta di tampilan ini. Tambah satu per satu atau impor dari Excel.</p>
        </div>
      ) : (
        <ul className="grid gap-2 md:grid-cols-2">
          {daftar.map((p) => {
            const kat = Array.isArray(p.kategori) ? p.kategori[0] : p.kategori;
            return (
              <li key={p.id}>
                <Link
                  href={`/pengurus/peserta/${p.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2.5 shadow-sm"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-base font-extrabold">{p.nama_lengkap}</span>
                    <span className="truncate text-sm text-redup">
                      {p.jenis_kelamin === "L" ? "L" : "P"} · Orang tua: {p.nama_orang_tua || "-"}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-hijau-muda px-3 py-1 text-xs font-extrabold text-hijau-tua">{kat?.nama}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
