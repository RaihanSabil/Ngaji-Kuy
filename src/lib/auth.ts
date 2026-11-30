import "server-only";
import { redirect } from "next/navigation";
import { buatClientServer } from "@/lib/supabase/server";

// Pengguna login dengan nama pengguna. Supabase butuh email, jadi dipetakan ke email internal.
export const DOMAIN_EMAIL = "pengajian.example.com";

export function usernameKeEmail(username: string) {
  return `${username.trim().toLowerCase()}@${DOMAIN_EMAIL}`;
}

export type Profil = {
  id: string;
  nama_pengguna: string;
  nama_lengkap: string;
  peran: string;
  aktif: boolean;
  wajib_ganti_sandi: boolean;
};

type BarisProfil = {
  id: string;
  nama_pengguna: string;
  nama_lengkap: string;
  aktif: boolean;
  wajib_ganti_sandi: boolean;
  role: { nama: string } | { nama: string }[] | null;
};

export async function ambilProfil(): Promise<Profil | null> {
  const supabase = await buatClientServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("profil")
    .select("id, nama_pengguna, nama_lengkap, aktif, wajib_ganti_sandi, role:role_id(nama)")
    .eq("id", user.id)
    .single();
  if (!data) return null;

  const baris = data as unknown as BarisProfil;
  const role = Array.isArray(baris.role) ? baris.role[0] : baris.role;
  return {
    id: baris.id,
    nama_pengguna: baris.nama_pengguna,
    nama_lengkap: baris.nama_lengkap,
    peran: role?.nama ?? "",
    aktif: baris.aktif,
    wajib_ganti_sandi: baris.wajib_ganti_sandi,
  };
}

export async function wajibLogin(): Promise<Profil> {
  const profil = await ambilProfil();
  if (!profil || !profil.aktif) redirect("/masuk");
  return profil;
}

export async function wajibAdmin(): Promise<Profil> {
  const profil = await wajibLogin();
  if (profil.peran !== "Admin") redirect("/pengurus");
  return profil;
}
