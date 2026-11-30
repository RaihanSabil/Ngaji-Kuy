"use server";

import { redirect } from "next/navigation";
import { buatClientServer } from "@/lib/supabase/server";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";

export type HasilForm = { error?: string } | undefined;

export async function gantiSandi(_: HasilForm, formData: FormData): Promise<HasilForm> {
  const sementara = String(formData.get("sandi_sementara") ?? "");
  const baru = String(formData.get("sandi_baru") ?? "");
  const ulangi = String(formData.get("sandi_ulangi") ?? "");

  if (baru.length < 8) return { error: "Kata sandi baru minimal 8 karakter." };
  if (baru !== ulangi) return { error: "Pengulangan kata sandi tidak sama." };
  if (baru === sementara) return { error: "Kata sandi baru harus berbeda dari yang sementara." };

  const supabase = await buatClientServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.email) redirect("/masuk");

  const cek = await supabase.auth.signInWithPassword({ email: user.email, password: sementara });
  if (cek.error) return { error: "Kata sandi sementara tidak sesuai." };

  const { error } = await supabase.auth.updateUser({ password: baru });
  if (error) return { error: "Kata sandi baru belum tersimpan. Coba lagi." };

  const db = buatClientAdmin();
  await db.from("profil").update({ wajib_ganti_sandi: false }).eq("id", user.id);
  await catatLog({ penggunaId: user.id, aksi: "Ganti kata sandi", objek: "pengguna", objekId: user.id });
  redirect("/pengurus");
}
