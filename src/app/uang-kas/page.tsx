import Link from "next/link";
import Hakcipta from "@/components/Hakcipta";
import Logo from "@/components/Logo";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { BUCKET_KAS, tautanFile } from "@/lib/penyimpanan";
import SalinNomor from "./SalinNomor";

export const dynamic = "force-dynamic";

const rupiah = (n: unknown) => `Rp ${Number(n).toLocaleString("id-ID")}`;

// Halaman uang kas (tanpa login).
export default async function UangKas() {
  const db = buatClientAdmin();
  const [{ data: atur }, { data: rek }] = await Promise.all([
    db.from("pengaturan").select("kunci, nilai").in("kunci", ["kas_AR", "kas_GPN", "kas_qris"]),
    db.from("kas_rekening").select("id, jenis, nama, nomor, atas_nama").eq("aktif", true).order("urutan").order("nama"),
  ]);
  const nilai = new Map(((atur ?? []) as { kunci: string; nilai: unknown }[]).map((a) => [a.kunci, a.nilai]));
  const rekening = (rek ?? []) as { id: string; jenis: string; nama: string; nomor: string; atas_nama: string }[];
  const qrisJalur = typeof nilai.get("kas_qris") === "string" ? (nilai.get("kas_qris") as string) : "";
  const qris = qrisJalur ? (await tautanFile(BUCKET_KAS, [qrisJalur])).get(qrisJalur) : undefined;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-8">
      <Link href="/" className="text-sm font-extrabold text-hijau-tua">← Kembali ke absensi</Link>
      <Logo varian="kata" lebar={190} kelas="mx-auto" />
      <h1 className="text-3xl font-extrabold text-hijau-tua">Bayar Uang Kas</h1>

      <section className="rounded-3xl bg-hijau p-5 text-white">
        <p className="text-sm font-bold">Nominal uang kas</p>
        <p className="mt-1 text-xl font-extrabold">AR: {rupiah(nilai.get("kas_AR") ?? 0)} · GPN: {rupiah(nilai.get("kas_GPN") ?? 0)}</p>
      </section>

      {qris && (
        <section className="flex flex-col items-center gap-2 rounded-3xl bg-white p-5 shadow-sm">
          <p className="text-sm font-extrabold">Scan QRIS</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qris} alt="Kode QRIS merchant utama" className="w-full max-w-64 rounded-2xl" />
          <p className="text-xs text-redup">QRIS merchant utama</p>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <p className="text-sm font-extrabold">{qris ? "Atau transfer ke salah satu rekening" : "Transfer ke salah satu rekening"}</p>
        {rekening.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-redup">Daftar rekening belum diisi.</p>}
        {rekening.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-hijau-tua">{r.nama}</p>
              <p className="break-all text-lg font-extrabold tracking-wide">{r.nomor}</p>
              <p className="text-sm text-redup">a.n. {r.atas_nama}</p>
            </div>
            <SalinNomor nomor={r.nomor} />
          </div>
        ))}
      </section>

      <p className="rounded-3xl bg-kuning-muda px-5 py-4 text-sm font-bold text-teks">Jangan lupa kirim bukti pembayaran ke pengurus</p>
      <Hakcipta />
    </main>
  );
}
