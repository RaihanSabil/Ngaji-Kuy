import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas } from "@/components/gaya";
import TabMateri from "@/components/TabMateri";
import { pilihKelompok } from "@/lib/materi-server";
import { sekarangWIB } from "@/lib/sesi";
import FormCatatan from "./FormCatatan";

type Param = Promise<{ kelompok?: string; bulan?: string }>;
type Baris = { bulan: string; isi_catatan: string };

const namaBulan = (b: string) => new Date(`${b}-01T00:00:00Z`).toLocaleDateString("id-ID", { timeZone: "UTC", month: "long", year: "numeric" });

export default async function CatatanMateri({ searchParams }: { searchParams: Param }) {
  await wajibLogin();
  const p = await searchParams;
  const { daftar, dipilih } = await pilihKelompok(p.kelompok);
  const bulan = /^\d{4}-\d{2}$/.test(p.bulan ?? "") ? (p.bulan as string) : sekarangWIB().tanggal.slice(0, 7);
  const db = buatClientAdmin();
  const { data } = await db.from("catatan_materi").select("bulan, isi_catatan").eq("kelompok_id", dipilih.id).order("bulan", { ascending: false }).limit(12);
  const semua = ((data ?? []) as Baris[]).map((c) => ({ ...c, bulan: c.bulan.slice(0, 7) }));
  const sekarang = semua.find((c) => c.bulan === bulan);
  const lain = semua.filter((c) => c.bulan !== bulan);

  return (
    <div className="flex flex-col gap-4">
      <TabMateri aktif="catatan" daftar={daftar} dipilih={dipilih} />
      <form className="flex max-w-sm items-end gap-2">
        <input type="hidden" name="kelompok" value={dipilih.nama} />
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-bold">Bulan<input type="month" name="bulan" defaultValue={bulan} className={inputKelas} /></label>
        <button type="submit" className="h-12 rounded-2xl bg-hijau-muda px-5 text-sm font-extrabold text-hijau-tua">Buka</button>
      </form>
      <div className="grid gap-4 lg:grid-cols-[1fr_20rem]">
        <div className={kartuKelas}>
          <p className="mb-3 text-sm font-bold text-redup">Catatan bulan {namaBulan(bulan)} · {dipilih.nama}</p>
          <FormCatatan key={`${dipilih.id}-${bulan}`} kelompokId={dipilih.id} bulan={bulan} isi={sekarang?.isi_catatan ?? ""} />
        </div>
        <aside className="flex h-fit flex-col gap-2 rounded-3xl bg-hijau-muda p-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wide text-hijau-tua">Catatan bulan lain</h2>
          {lain.length === 0 && <p className="text-sm text-redup">Belum ada.</p>}
          {lain.map((c) => (
            <Link key={c.bulan} href={`/pengurus/materi/catatan?kelompok=${dipilih.nama}&bulan=${c.bulan}`} className="rounded-xl bg-white px-3 py-2 text-sm">
              <span className="block font-extrabold capitalize">{namaBulan(c.bulan)}</span>
              <span className="line-clamp-2 text-redup">{c.isi_catatan}</span>
            </Link>
          ))}
        </aside>
      </div>
    </div>
  );
}
