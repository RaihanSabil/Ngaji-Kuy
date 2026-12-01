import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import TombolHapus from "@/components/TombolHapus";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas, tombolSekunder } from "@/components/gaya";
import { formatTanggal } from "@/lib/waktu";
import FormPeserta from "../FormPeserta";
import { hapusPeserta, ubahStatusPeserta } from "../actions";

type Nama = { nama: string } | { nama: string }[] | null;
const ambilNama = (n: Nama) => (Array.isArray(n) ? n[0]?.nama : n?.nama) ?? "";

export default async function UbahPeserta({ params }: { params: Promise<{ id: string }> }) {
  const saya = await wajibLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = buatClientAdmin();
  const { data } = await db
    .from("peserta")
    .select("id, nama_lengkap, jenis_kelamin, tanggal_lahir, nama_orang_tua, status, tanggal_nonaktif, kategori:kategori_id(nama)")
    .eq("id", id)
    .is("dihapus_pada", null)
    .maybeSingle();
  if (!data) notFound();
  const p = data as unknown as {
    id: string; nama_lengkap: string; jenis_kelamin: string; tanggal_lahir: string | null;
    nama_orang_tua: string | null; status: string; tanggal_nonaktif: string | null; kategori: Nama;
  };

  const { data: riwayatData } = await db
    .from("riwayat_kategori")
    .select("id, tanggal_berlaku, catatan, kategori:kategori_id(nama)")
    .eq("peserta_id", id)
    .order("tanggal_berlaku", { ascending: false })
    .order("id", { ascending: false });
  const riwayat = (riwayatData ?? []) as unknown as { id: number; tanggal_berlaku: string; catatan: string | null; kategori: Nama }[];
  const aktif = p.status === "aktif";

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/pengurus/peserta" className="text-sm font-bold text-hijau-tua">← Peserta</Link>
      <h1 className="text-3xl font-extrabold">Ubah peserta</h1>

      <div className={kartuKelas}>
        <FormPeserta
          mode="ubah"
          kategori={[]}
          awal={{
            id: p.id,
            nama_lengkap: p.nama_lengkap,
            jenis_kelamin: p.jenis_kelamin,
            tanggal_lahir: p.tanggal_lahir,
            nama_orang_tua: p.nama_orang_tua,
            kategori_nama: ambilNama(p.kategori),
          }}
        />
      </div>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Status: {aktif ? "Aktif" : "Nonaktif"}</h2>
        <p className="text-sm text-redup">
          {aktif
            ? "Peserta nonaktif tidak muncul di dropdown absensi dan tidak dihitung Alfa. Riwayat absennya tetap ada."
            : `Nonaktif sejak ${formatTanggal(p.tanggal_nonaktif)}. Aktifkan lagi agar muncul di dropdown absensi.`}
        </p>
        <form action={ubahStatusPeserta}>
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="aktif_baru" value={String(!aktif)} />
          <button type="submit" className={tombolSekunder}>{aktif ? "Nonaktifkan peserta" : "Aktifkan peserta"}</button>
        </form>
      </div>

      {saya.peran === "Admin" && (
        <div className={`${kartuKelas} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Hapus peserta</h2>
          <p className="text-sm text-redup">Khusus Admin. Untuk peserta yang sudah pindah, menikah, atau pergi, nonaktifkan saja agar riwayat absennya tetap ada. Hapus dipakai untuk data yang salah atau ganda.</p>
          <TombolHapus aksi={hapusPeserta} id={p.id} label="Hapus peserta permanen" peringatan={`Hapus ${p.nama_lengkap} secara permanen? Riwayat kategori dan semua riwayat absennya ikut terhapus dan tidak bisa dikembalikan.`} />
        </div>
      )}

      <div className={`${kartuKelas} flex flex-col gap-2`}>
        <h2 className="text-lg font-extrabold">Riwayat kategori</h2>
        <ul className="flex flex-col gap-1.5">
          {riwayat.map((r) => (
            <li key={r.id} className="flex flex-col rounded-xl bg-krem px-3 py-2 text-sm">
              <span className="font-extrabold">{ambilNama(r.kategori)} · mulai {formatTanggal(r.tanggal_berlaku)}</span>
              {r.catatan && <span className="text-redup">{r.catatan}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
