import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { labelSesi } from "@/lib/sesi";
import { ambilSesi, sasaranSesi } from "@/lib/sesi-server";
import { formatTanggal } from "@/lib/waktu";
import FormMassal from "./FormMassal";

export default async function AbsensiMassal({ params }: { params: Promise<{ id: string }> }) {
  await wajibLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const s = await ambilSesi(id);
  if (!s) notFound();

  const db = buatClientAdmin();
  const [sasaran, { data }] = await Promise.all([sasaranSesi(s), db.from("absensi").select("peserta_id, status").eq("sesi_id", id)]);
  const terkunci: Record<string, string> = {};
  ((data ?? []) as { peserta_id: string; status: string }[]).forEach((a) => {
    if (a.status !== "Alfa") terkunci[a.peserta_id] = a.status;
  });

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3">
      <Link href={`/pengurus/jadwal/${id}`} className="text-sm font-bold text-hijau-tua">← Detail sesi</Link>
      <div>
        <h1 className="text-3xl font-extrabold">Absensi massal</h1>
        <p className="text-sm text-redup">{labelSesi(s)} · {formatTanggal(s.tanggal)}</p>
      </div>
      {s.status === "dibatalkan" ? (
        <p className="rounded-2xl bg-white p-5 text-redup shadow-sm">Sesi ini dibatalkan, absensi tidak bisa diisi.</p>
      ) : (
        <FormMassal sesiId={id} peserta={sasaran.map((p) => ({ id: p.id, nama: p.nama_lengkap, kategori: p.kategori }))} terkunci={terkunci} />
      )}
    </div>
  );
}
