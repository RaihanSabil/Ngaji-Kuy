import Link from "next/link";
import Hakcipta from "@/components/Hakcipta";
import Logo from "@/components/Logo";
import { ambilPengaturanKeuangan } from "@/lib/keuangan";
import SalinNomor from "./SalinNomor";

export const dynamic = "force-dynamic";

const rupiah = (n: number) => `Rp ${Math.round(n).toLocaleString("id-ID")}`;

// Halaman uang kas publik (tanpa login), tersinkron dengan Pengaturan Keuangan.
export default async function UangKas() {
  const pengaturan = await ambilPengaturanKeuangan();
  const tarifPublik = (["APR", "AR", "GPN"] as const)
    .map((k) => pengaturan.tarif[k])
    .filter((t) => Boolean(t && t.tampilPublik));

  const qris = pengaturan.qrisUrl;
  const rekening = pengaturan.rekening;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-5 py-8">
      <Link href="/" className="text-sm font-extrabold text-hijau-tua">← Kembali ke absensi</Link>
      <Logo varian="kata" lebar={190} kelas="mx-auto" />
      <h1 className="text-3xl font-extrabold text-hijau-tua">Bayar Uang Kas</h1>

      <section className="rounded-3xl bg-hijau p-5 text-white">
        <p className="text-sm font-bold">Nominal uang kas mingguan</p>
        <p className="mt-1 text-xl font-extrabold">
          {tarifPublik.length > 0
            ? tarifPublik.map((t) => `${t.kategori}: ${rupiah(t.nominal)}`).join(" · ")
            : "Tarif belum ditampilkan"}
        </p>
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
              <p className="text-sm font-extrabold text-hijau-tua">{r.bank}</p>
              <p className="break-all text-lg font-extrabold tracking-wide">{r.nomor}</p>
              {r.atasNama && <p className="text-sm text-redup">a.n. {r.atasNama}</p>}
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
