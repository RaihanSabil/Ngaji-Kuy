"use server";

import { redirect } from "next/navigation";
import { buatClientServer } from "@/lib/supabase/server";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";

export type HasilForm = { error?: string } | undefined;

export async function gantiSandi(_: HasilForm, formData: FormData): Promise<HasilForm> {
  const baru = String(formData.get("sandi_baru") ?? "");
  const ulangi = String(formData.get("sandi_ulangi") ?? "");

  if (baru.length < 8) {
    return { error: "Kata sandi baru minimal 8 karakter." };
  }
  if (!/[a-zA-Z]/.test(baru) || !/\d/.test(baru)) {
    return { error: "Kata sandi harus mengandung kombinasi huruf dan angka." };
  }
  if (baru !== ulangi) {
    return { error: "Konfirmasi kata sandi baru tidak sama." };
  }

  const supabase = await buatClientServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user?.id) redirect("/masuk");

  const { error } = await supabase.auth.updateUser({ password: baru });
  if (error) {
    return {
      error:
        error.message.toLowerCase().includes("different") || error.message.toLowerCase().includes("same")
          ? "Kata sandi baru harus berbeda dari kata sandi sementara."
          : "Kata sandi baru belum tersimpan. Coba lagi.",
    };
  }

  const db = buatClientAdmin();
  await db.from("profil").update({ wajib_ganti_sandi: false }).eq("id", user.id);
  await catatLog({ penggunaId: user.id, aksi: "Ganti kata sandi", objek: "pengguna", objekId: user.id });
  redirect("/pengurus");
}