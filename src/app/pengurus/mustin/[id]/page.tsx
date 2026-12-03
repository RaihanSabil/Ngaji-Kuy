import Link from "next/link";
import { notFound } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { kartuKelas } from "@/components/gaya";
import { masihBisaDiedit } from "@/lib/mustin-server";
import { formatTanggal } from "@/lib/waktu";
import FormMustin, { type PoinForm } from "../FormMustin";

type Poin = { id: string; urutan: number; pokok_masalah: string; penyelesaian: string | null; status: PoinForm["status"]; tindak_lanjut: string | null; dibawa_dari_poin_id: string | null };

export default async function DetailMustin({ params }: { params: Promise<{ id: string }> }) {
  await wajibLogin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = buatClientAdmin();
  const { data } = await db.from("mustin").select("id, tanggal, dibuat_pada, mustin_poin(id, urutan, pokok_masalah, penyelesaian, status, tindak_lanjut, dibawa_dari_poin_id)").eq("id", id).maybeSingle();
  if (!data) notFound();
  const m = data as unknown as { id: string; tanggal: string; dibuat_pada: string; mustin_poin: Poin[] };
  const poin = m.mustin_poin.slice().sort((a, b) => a.urutan - b.urutan);
  const bisa = masihBisaDiedit(m.dibuat_pada);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/pengurus/mustin" className="text-sm font-bold text-hijau-tua">← Mustin PH</Link>
      <h1 className="text-3xl font-extrabold">Mustin {formatTanggal(m.tanggal)}</h1>
      {bisa ? (
        <>
          <p className="rounded-2xl bg-hijau-muda px-4 py-2 text-sm text-hijau-tua">Bisa diedit sampai 1 bulan sejak dibuat.</p>
          <div className={kartuKelas}>
            <FormMustin mustinId={m.id} tanggalAwal={m.tanggal} awal={poin.map((p) => ({ kunci: p.id, id: p.id, dariId: p.dibawa_dari_poin_id ?? undefined, pokok: p.pokok_masalah, penyelesaian: p.penyelesaian ?? "", status: p.status, tindak: (p.tindak_lanjut as PoinForm["tindak"]) ?? "", terbawa: Boolean(p.dibawa_dari_poin_id) }))} />
          </div>
        </>
      ) : (
        <>
          <p className="rounded-2xl bg-neutral-100 px-4 py-2 text-sm text-redup">Sudah lewat 1 bulan, hanya bisa dibaca.</p>
          <ul className="flex flex-col gap-3">
            {poin.map((p, i) => (
              <li key={p.id} className={`${kartuKelas} flex flex-col gap-2`}>
                <p className="text-xs font-extrabold uppercase text-redup">Permasalahan {i + 1} · {p.status}{p.tindak_lanjut ? ` · ${p.tindak_lanjut}` : ""}</p>
                <p className="font-extrabold">{p.pokok_masalah}</p>
                <p className="text-sm text-redup">Keputusan: {p.penyelesaian || "-"}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
