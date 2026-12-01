import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import TombolHapus from "@/components/TombolHapus";
import { kartuKelas } from "@/components/gaya";
import { hapusAkun } from "../actions";
import { FormUbahAkun, TombolAturUlang } from "../komponen";

export default async function UbahAkunHalaman({ params }: { params: Promise<{ id: string }> }) {
  const saya = await wajibAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const db = buatClientAdmin();
  const { data } = await db.from("profil").select("id, nama_pengguna, nama_lengkap, role:role_id(nama)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as unknown as { id: string; nama_pengguna: string; nama_lengkap: string; role: { nama: string } | { nama: string }[] | null };
  const peran = (Array.isArray(a.role) ? a.role[0] : a.role)?.nama ?? "Pengurus";

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <Link href="/admin/akun" className="text-sm font-bold text-hijau-tua">← Akun</Link>
      <h1 className="text-3xl font-extrabold">Ubah akun</h1>

      <div className={kartuKelas}>
        <FormUbahAkun id={a.id} namaLengkap={a.nama_lengkap} namaPengguna={a.nama_pengguna} peran={peran} />
      </div>

      <div className={`${kartuKelas} flex flex-col gap-3`}>
        <h2 className="text-lg font-extrabold">Lupa kata sandi?</h2>
        <p className="text-sm text-redup">Atur ulang menghasilkan kata sandi sementara baru. Pengurus wajib menggantinya saat login berikutnya.</p>
        <div className="self-start"><TombolAturUlang id={a.id} /></div>
      </div>

      {a.id !== saya.id && (
        <div className={`${kartuKelas} flex flex-col gap-3`}>
          <h2 className="text-lg font-extrabold">Hapus akun</h2>
          <p className="text-sm text-redup">Untuk pengurus yang sudah tidak bertugas. Kalau hanya berhenti sementara, nonaktifkan saja dari daftar akun.</p>
          <TombolHapus aksi={hapusAkun} id={a.id} label="Hapus akun permanen" peringatan={`Hapus akun ${a.nama_pengguna} secara permanen? Akun tidak bisa masuk lagi dan tidak bisa dikembalikan.`} />
        </div>
      )}
    </div>
  );
}
