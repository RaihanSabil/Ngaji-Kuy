"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { wajibLogin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";
import { masihBisaDiedit } from "@/lib/mustin-server";

export type HasilMustin = { error?: string } | undefined;

const STATUS = ["Selesai", "Belum selesai", "Diskusi lanjut"];
const TINDAK = ["Forum besar", "Mustin bulan depan"];
type PoinMasuk = { id?: string; dariId?: string; pokok?: string; penyelesaian?: string; status?: string; tindak?: string };

export async function simpanMustin(_: HasilMustin, formData: FormData): Promise<HasilMustin> {
  const pelaku = await wajibLogin();
  const mustinId = String(formData.get("mustin_id") ?? "");
  const tanggal = String(formData.get("tanggal") ?? "");
  let mentah: PoinMasuk[];
  try {
    mentah = JSON.parse(String(formData.get("data") ?? "[]")) as PoinMasuk[];
  } catch {
    return { error: "Data tidak terbaca. Muat ulang halaman." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return { error: "Isi tanggal musyawarah." };
  if (!Array.isArray(mentah) || mentah.length === 0) return { error: "Tambahkan minimal satu permasalahan." };

  const poin = [];
  for (const [i, m] of mentah.entries()) {
    const pokok = String(m.pokok ?? "").trim();
    const status = String(m.status ?? "");
    if (!pokok) return { error: `Isi pokok masalah pada poin ${i + 1}.` };
    if (!STATUS.includes(status)) return { error: `Pilih status pada poin ${i + 1}.` };
    poin.push({
      id: m.id && /^[0-9a-f-]{36}$/i.test(m.id) ? m.id : undefined,
      dibawa_dari_poin_id: m.dariId && /^[0-9a-f-]{36}$/i.test(m.dariId) ? m.dariId : null,
      urutan: i,
      pokok_masalah: pokok,
      penyelesaian: String(m.penyelesaian ?? "").trim() || null,
      status,
      tindak_lanjut: status !== "Selesai" && TINDAK.includes(String(m.tindak)) ? String(m.tindak) : null,
    });
  }

  const db = buatClientAdmin();
  let id = mustinId;
  if (mustinId) {
    const { data } = await db.from("mustin").select("dibuat_pada").eq("id", mustinId).maybeSingle();
    const baris = data as { dibuat_pada: string } | null;
    if (!baris) return { error: "Mustin tidak ditemukan." };
    if (!masihBisaDiedit(baris.dibuat_pada)) return { error: "Mustin ini sudah lewat 1 bulan dan tidak bisa diedit lagi." };
    await db.from("mustin").update({ tanggal, diubah_pada: new Date().toISOString() }).eq("id", mustinId);

    const { data: lama } = await db.from("mustin_poin").select("id").eq("mustin_id", mustinId);
    const tetap = new Set(poin.filter((p) => p.id).map((p) => p.id as string));
    const hapus = ((lama ?? []) as { id: string }[]).map((l) => l.id).filter((x) => !tetap.has(x));
    if (hapus.length) await db.from("mustin_poin").delete().in("id", hapus);
    for (const p of poin.filter((x) => x.id)) {
      const { id: pid, dibawa_dari_poin_id: _unused, ...isi } = p;
      void _unused;
      await db.from("mustin_poin").update(isi).eq("id", pid as string);
    }
    const baru = poin.filter((p) => !p.id).map(({ id: _i, ...isi }) => { void _i; return { ...isi, mustin_id: mustinId }; });
    if (baru.length) await db.from("mustin_poin").insert(baru);
  } else {
    const { data, error } = await db.from("mustin").insert({ tanggal, dibuat_oleh: pelaku.id }).select("id").single();
    if (error || !data) return { error: "Mustin belum tersimpan. Coba lagi." };
    id = (data as { id: string }).id;
    const { error: errPoin } = await db.from("mustin_poin").insert(poin.map(({ id: _i, ...isi }) => { void _i; return { ...isi, mustin_id: id }; }));
    if (errPoin) {
      await db.from("mustin").delete().eq("id", id);
      return { error: "Poin belum tersimpan. Coba lagi." };
    }
  }

  await catatLog({ penggunaId: pelaku.id, aksi: mustinId ? "Mengubah Mustin" : "Membuat Mustin", objek: "mustin", objekId: id, sesudah: { tanggal, jumlahPoin: poin.length } });
  revalidatePath("/pengurus/mustin");
  redirect("/pengurus/mustin");
}
