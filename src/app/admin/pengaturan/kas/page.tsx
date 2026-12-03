import Link from "next/link";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { inputKelas, kartuKelas, tombolSekunder, tombolUtama } from "@/components/gaya";
import { BUCKET_KAS, tautanFile } from "@/lib/penyimpanan";
import { FormNominal, FormQris } from "./FormKas";
import { hapusRekening, tambahRekening, ubahRekening } from "./actions";

type Rek = { id: string; jenis: string; nama: string; nomor: string; atas_nama: string; urutan: number; aktif: boolean };

function IsianRekening({ r }: { r?: Rek }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">Jenis
          <select name="jenis" defaultValue={r?.jenis ?? "Bank"} className={inputKelas}><option>Bank</option><option>E-wallet</option></select></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Nama (BCA, Dana, dll.)<input name="nama" required defaultValue={r?.nama} className={inputKelas} /></label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-bold">Nomor<input name="nomor" required inputMode="numeric" defaultValue={r?.nomor} className={inputKelas} /></label>
      <label className="flex flex-col gap-1.5 text-sm font-bold">Atas nama<input name="atas_nama" required defaultValue={r?.atas_nama} className={inputKelas} /></label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">Urutan tampil<input name="urutan" type="number" defaultValue={r?.urutan ?? 0} className={inputKelas} /></label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">Tampil di halaman kas
          <select name="aktif" defaultValue={r && !r.aktif ? "tidak" : "ya"} className={inputKelas}><option value="ya">Ya</option><option value="tidak">Tidak</option></select></label>
      </div>
    </>
  );
}

export default async function PengaturanKas() {
  await wajibAdmin();
  const db = buatClientAdmin();
  const [{ data: atur }, { data: rek }] = await Promise.all([
    db.from("pengaturan").select("kunci, nilai").in("kunci", ["kas_AR", "kas_GPN", "kas_qris"]),
    db.from("kas_rekening").select("id, jenis, nama, nomor, atas_nama, urutan, aktif").order("urutan").order("nama"),
  ]);
  const nilai = new Map(((atur ?? []) as { kunci: string; nilai: unknown }[]).map((a) => [a.kunci, a.nilai]));
  const rekening = (rek ?? []) as Rek[];
  const qrisJalur = typeof nilai.get("kas_qris") === "string" ? (nilai.get("kas_qris") as string) : "";
  const qris = qrisJalur ? (await tautanFile(BUCKET_KAS, [qrisJalur])).get(qrisJalur) : undefined;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/admin/pengaturan" className="text-sm font-bold text-hijau-tua">← Pengaturan</Link>
      <h1 className="text-3xl font-extrabold">Uang kas</h1>
      <p className="text-sm text-redup">Yang diisi di sini tampil di halaman <Link href="/uang-kas" className="font-extrabold text-hijau-tua underline">Bayar Uang Kas</Link>.</p>

      <div className={`${kartuKelas} flex flex-col gap-3`}><h2 className="text-lg font-extrabold">Nominal</h2><FormNominal ar={Number(nilai.get("kas_AR") ?? 0)} gpn={Number(nilai.get("kas_GPN") ?? 0)} /></div>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">QRIS merchant utama</h2>
        {qris ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qris} alt="QRIS saat ini" className="w-40 rounded-2xl border border-garis" />
        ) : <p className="text-sm text-redup">Belum ada gambar QRIS.</p>}
        <FormQris />
      </div>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Rekening dan e-wallet</h2>
        {rekening.length === 0 && <p className="text-sm text-redup">Belum ada rekening.</p>}
        {rekening.map((r) => (
          <details key={r.id} className="rounded-2xl bg-krem p-3">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-extrabold">
              <span>{r.nama} · {r.nomor}</span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs ${r.aktif ? "bg-hijau-muda text-hijau-tua" : "bg-neutral-200 text-redup"}`}>{r.aktif ? "Tampil" : "Disembunyikan"}</span>
            </summary>
            <form action={ubahRekening} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="id" value={r.id} />
              <IsianRekening r={r} />
              <button type="submit" className={tombolUtama}>Simpan perubahan</button>
            </form>
            <form action={hapusRekening} className="mt-2"><input type="hidden" name="id" value={r.id} /><button type="submit" className={`${tombolSekunder} !border-red-800 !text-red-800`}>Hapus rekening</button></form>
          </details>
        ))}
        <details className="rounded-2xl border-[1.5px] border-dashed border-hijau p-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold text-hijau-tua">+ Tambah rekening</summary>
          <form action={tambahRekening} className="mt-3 flex flex-col gap-3"><IsianRekening /><button type="submit" className={tombolUtama}>Simpan rekening</button></form>
        </details>
      </div>
    </div>
  );
}
