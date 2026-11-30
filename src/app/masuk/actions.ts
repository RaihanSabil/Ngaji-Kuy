"use server";

import { redirect } from "next/navigation";
import { usernameKeEmail } from "@/lib/auth";
import { buatClientServer } from "@/lib/supabase/server";
import { buatClientAdmin } from "@/lib/supabase/admin";

export type HasilForm = { error?: string } | undefined;

export async function masuk(_: HasilForm, formData: FormData): Promise<HasilForm> {
  const namaPengguna = String(formData.get("nama_pengguna") ?? "").trim();
  const sandi = String(formData.get("kata_sandi") ?? "");
  if (!namaPengguna || !sandi) return { error: "Isi nama pengguna dan kata sandi." };

  const supabase = await buatClientServer();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameKeEmail(namaPengguna),
    password: sandi,
  });
  if (error || !data.user) return { error: "Nama pengguna atau kata sandi salah." };

  const db = buatClientAdmin();
  const { data: baris } = await db
    .from("profil")
    .select("aktif, wajib_ganti_sandi")
    .eq("id", data.user.id)
    .single();
  const profil = baris as { aktif: boolean; wajib_ganti_sandi: boolean } | null;

  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return { error: "Akun tidak aktif. Hubungi Admin." };
  }

  await db.from("profil").update({ login_terakhir: new Date().toISOString() }).eq("id", data.user.id);
  redirect(profil.wajib_ganti_sandi ? "/ganti-sandi" : "/pengurus");
}
