"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { usernameKeEmail } from "@/lib/auth";
import { BATAS, bersihkanGagal, catatGagal, sisaKunci } from "@/lib/login-batas";
import { buatClientServer } from "@/lib/supabase/server";
import { buatClientAdmin } from "@/lib/supabase/admin";

export type HasilForm = { error?: string } | undefined;

export async function masuk(_: HasilForm, formData: FormData): Promise<HasilForm> {
  const namaPengguna = String(formData.get("nama_pengguna") ?? "").trim();
  const sandi = String(formData.get("kata_sandi") ?? "");
  if (!namaPengguna || !sandi) return { error: "Isi nama pengguna dan kata sandi." };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "tak-dikenal";
  const kunciPengguna = `u:${namaPengguna.toLowerCase()}`;
  const kunciIp = `ip:${ip}`;

  const menit = await sisaKunci([kunciPengguna, kunciIp]);
  if (menit > 0) return { error: `Terlalu banyak percobaan. Coba lagi sekitar ${menit} menit lagi.` };

  const supabase = await buatClientServer();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameKeEmail(namaPengguna),
    password: sandi,
  });
  if (error || !data.user) {
    await catatGagal([{ kunci: kunciPengguna, batas: BATAS.pengguna }, { kunci: kunciIp, batas: BATAS.ip }]);
    return { error: "Nama pengguna atau kata sandi salah." };
  }

  const db = buatClientAdmin();
  const { data: baris } = await db.from("profil").select("aktif, wajib_ganti_sandi").eq("id", data.user.id).single();
  const profil = baris as { aktif: boolean; wajib_ganti_sandi: boolean } | null;

  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return { error: "Akun tidak aktif. Hubungi Admin." };
  }

  await bersihkanGagal(kunciPengguna);
  await db.from("profil").update({ login_terakhir: new Date().toISOString() }).eq("id", data.user.id);
  (await cookies()).set("aktif_terakhir", String(Date.now()), {
    httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30,
  });
  redirect(profil.wajib_ganti_sandi ? "/ganti-sandi" : "/pengurus");
}
