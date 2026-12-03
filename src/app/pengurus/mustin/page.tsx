import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { poinTerbuka } from "@/lib/mustin-server";
import { formatTanggal } from "@/lib/waktu";

type Baris = { id: string; tanggal: string; mustin_poin: { status: string }[] };

export default async function DaftarMustin() {
  await wajibLogin();
  const db = buatClientAdmin();
  const [terbuka, { data }] = await Promise.all([
    poinTerbuka(),
    db.from("mustin").select("id, tanggal, mustin_poin(status)").order("tanggal", { ascending: false }).limit(36),
  ]);
  const riwayat = (data ?? []) as unknown as Baris[];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Mustin PH</h1>
        <Link href="/pengurus/mustin/baru" className="inline-flex h-11 items-center rounded-xl bg-hijau px-5 text-sm font-extrabold text-white">+ Mustin baru</Link>
      </div>

      <section className="flex flex-col gap-2 rounded-3xl bg-kuning-muda p-4">
        <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-kuning-tua">Perlu tindak lanjut</h2><span className="text-sm font-extrabold text-kuning-tua">{terbuka.length} masalah</span></div>
        {terbuka.length === 0 && <p className="text-sm text-kuning-tua">Tidak ada permasalahan yang tertunda.</p>}
        <ul className="grid gap-2 md:grid-cols-2">
          {terbuka.map((p) => (
            <li key={p.id} className="rounded-2xl bg-white p-3">
              <p className="font-extrabold">{p.pokok_masalah}</p>
              <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-extrabold">
                <span className={`rounded-full px-2.5 py-0.5 ${p.status === "Belum selesai" ? "bg-kuning-muda text-kuning-tua" : "bg-sky-100 text-sky-900"}`}>{p.status}</span>
                {p.tindak_lanjut && <span className="rounded-full bg-neutral-100 px-2.5 py-0.5">{p.tindak_lanjut === "Forum besar" ? "Forum besar bersama orang tua" : p.tindak_lanjut}</span>}
              </div>
              <p className="mt-1 text-xs text-redup">Dari Mustin {formatTanggal(p.tanggal)}</p>
            </li>
          ))}
        </ul>
        {terbuka.length > 0 && <p className="text-xs text-kuning-tua">Poin ini otomatis muncul di form Mustin berikutnya sampai ditandai Selesai.</p>}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-redup">Riwayat Mustin</h2>
        {riwayat.length === 0 && <div className={kartuKelas}><p className="text-redup">Belum ada Mustin tercatat.</p></div>}
        <ul className="grid gap-2 md:grid-cols-2">
          {riwayat.map((m) => (
            <li key={m.id}>
              <Link href={`/pengurus/mustin/${m.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-white px-4 py-2 shadow-sm">
                <span><span className="block font-extrabold">{formatTanggal(m.tanggal)}</span><span className="text-sm text-redup">{m.mustin_poin.length} masalah · {m.mustin_poin.filter((x) => x.status === "Selesai").length} selesai · {m.mustin_poin.filter((x) => x.status !== "Selesai").length} belum</span></span>
                <span className="text-sm font-extrabold text-hijau-tua">Lihat</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
