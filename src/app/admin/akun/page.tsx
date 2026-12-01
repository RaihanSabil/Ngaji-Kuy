import Link from "next/link";
import { wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas, tombolSekunder } from "@/components/gaya";
import { ubahStatusAkun } from "./actions";
import { FormAkunBaru, TombolAturUlang } from "./komponen";

type Baris = {
  id: string;
  nama_pengguna: string;
  nama_lengkap: string;
  aktif: boolean;
  role: { nama: string } | { nama: string }[] | null;
};

export default async function HalamanAkun() {
  const saya = await wajibAdmin();
  const db = buatClientAdmin();
  const { data } = await db
    .from("profil")
    .select("id, nama_pengguna, nama_lengkap, aktif, role:role_id(nama)")
    .order("dibuat_pada");
  const daftar = (data ?? []) as unknown as Baris[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold">Akun</h1>
        <p className="mt-1 text-sm text-redup">Hanya Admin yang bisa membuat dan mengatur akun.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <ul className="flex flex-col gap-2">
          {daftar.map((a) => {
            const role = Array.isArray(a.role) ? a.role[0] : a.role;
            const diriSendiri = a.id === saya.id;
            return (
              <li key={a.id} className={`${kartuKelas} flex flex-wrap items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="font-extrabold">{a.nama_lengkap}</p>
                  <p className="text-sm text-redup">{a.nama_pengguna}</p>
                  <div className="mt-1 flex gap-2 text-xs font-extrabold">
                    <span className="rounded-full bg-hijau-muda px-2.5 py-0.5 text-hijau-tua">{role?.nama}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 ${a.aktif ? "bg-hijau-muda text-hijau-tua" : "bg-neutral-200 text-redup"}`}
                    >
                      {a.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-start justify-end gap-2">
                  <Link href={`/admin/akun/${a.id}`} className={tombolSekunder}>Ubah</Link>
                  <TombolAturUlang id={a.id} />
                  {!diriSendiri && (
                    <form action={ubahStatusAkun}>
                      <input type="hidden" name="id" value={a.id} />
                      <input type="hidden" name="aktif_baru" value={String(!a.aktif)} />
                      <button type="submit" className={tombolSekunder}>
                        {a.aktif ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <section className={`${kartuKelas} h-fit`}>
          <h2 className="mb-4 text-xl font-extrabold">Akun baru</h2>
          <FormAkunBaru />
        </section>
      </div>
    </div>
  );
}
