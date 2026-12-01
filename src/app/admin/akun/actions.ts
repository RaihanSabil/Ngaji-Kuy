"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { usernameKeEmail, wajibAdmin } from "@/lib/auth";
import { buatClientAdmin } from "@/lib/supabase/admin";
import { catatLog } from "@/lib/log";

export type HasilAkun =
  | { error?: string; sukses?: boolean; namaPengguna?: string; sandi?: string }
  | undefined;

function buatSandiSementara(): string {
  const huruf = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const acak = crypto.getRandomValues(new Uint32Array(12));
  return Array.from(acak, (n) => huruf[n % huruf.length]).join("");
}

export async function buatAkun(_: HasilAkun, formData: FormData): Promise<HasilAkun> {
  const pelaku = await wajibAdmin();
  const namaLengkap = String(formData.get("nama_lengkap") ?? "").trim();
  const namaPengguna = String(formData.get("nama_pengguna") ?? "").trim().toLowerCase();
  const peran = String(formData.get("peran") ?? "Pengurus");

  if (!namaLengkap) return { error: "Isi nama lengkap." };
  if (!/^[a-z0-9._-]{3,30}$/.test(namaPengguna)) {
    return { error: "Nama pengguna 3-30 karakter: huruf kecil, angka, titik, garis bawah, atau tanda hubung." };
  }
  if (peran !== "Admin" && peran !== "Pengurus") return { error: "Role tidak dikenal." };

  const db = buatClientAdmin();
  const { data: barisRole } = await db.from("role").select("id").eq("nama", peran).single();
  const role = barisRole as { id: number } | null;
  if (!role) return { error: "Role belum ada di database. Jalankan dulu berkas SQL migrasi." };

  const sandi = buatSandiSementara();
  const { data: baru, error } = await db.auth.admin.createUser({
    email: usernameKeEmail(namaPengguna),
    password: sandi,
    email_confirm: true,
  });
  if (error || !baru?.user) {
    const dipakai = error?.message.toLowerCase().includes("already");
    return { error: dipakai ? "Nama pengguna sudah dipakai." : "Akun belum terbuat. Coba lagi." };
  }

  const { error: errProfil } = await db.from("profil").insert({
    id: baru.user.id,
    nama_pengguna: namaPengguna,
    nama_lengkap: namaLengkap,
    role_id: role.id,
    wajib_ganti_sandi: true,
  });
  if (errProfil) {
    await db.auth.admin.deleteUser(baru.user.id);
    return { error: "Nama pengguna sudah dipakai atau datanya tidak valid." };
  }

  await catatLog({
    penggunaId: pelaku.id,
    aksi: "Membuat akun",
    objek: "pengguna",
    objekId: baru.user.id,
    sesudah: { namaPengguna, peran },
  });
  revalidatePath("/admin/akun");
  return { sukses: true, namaPengguna, sandi };
}

export async function ubahStatusAkun(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  const aktifBaru = String(formData.get("aktif_baru") ?? "") === "true";
  if (!id || id === pelaku.id) return; // Admin tidak bisa menonaktifkan akunnya sendiri.

  const db = buatClientAdmin();
  await db.from("profil").update({ aktif: aktifBaru }).eq("id", id);
  await catatLog({
    penggunaId: pelaku.id,
    aksi: aktifBaru ? "Mengaktifkan akun" : "Menonaktifkan akun",
    objek: "pengguna",
    objekId: id,
  });
  revalidatePath("/admin/akun");
}

export async function aturUlangSandi(_: HasilAkun, formData: FormData): Promise<HasilAkun> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Akun tidak ditemukan." };

  const db = buatClientAdmin();
  const sandi = buatSandiSementara();
  const { error } = await db.auth.admin.updateUserById(id, { password: sandi });
  if (error) return { error: "Kata sandi belum berubah. Coba lagi." };

  await db.from("profil").update({ wajib_ganti_sandi: true }).eq("id", id);
  await catatLog({ penggunaId: pelaku.id, aksi: "Mengatur ulang kata sandi", objek: "pengguna", objekId: id });
  revalidatePath("/admin/akun");
  return { sukses: true, sandi };
}

export async function ubahAkun(_: HasilAkun, formData: FormData): Promise<HasilAkun> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  const namaLengkap = String(formData.get("nama_lengkap") ?? "").trim();
  const namaPengguna = String(formData.get("nama_pengguna") ?? "").trim().toLowerCase();
  const peran = String(formData.get("peran") ?? "");

  if (!id) return { error: "Akun tidak ditemukan." };
  if (!namaLengkap) return { error: "Isi nama lengkap." };
  if (!/^[a-z0-9._-]{3,30}$/.test(namaPengguna)) {
    return { error: "Nama pengguna 3-30 karakter: huruf kecil, angka, titik, garis bawah, atau tanda hubung." };
  }
  if (peran !== "Admin" && peran !== "Pengurus") return { error: "Role tidak dikenal." };

  const db = buatClientAdmin();
  const { data: lama } = await db.from("profil").select("nama_pengguna, nama_lengkap, role:role_id(nama)").eq("id", id).single();
  const sebelum = lama as unknown as { nama_pengguna: string; nama_lengkap: string; role: { nama: string } | { nama: string }[] | null } | null;
  if (!sebelum) return { error: "Akun tidak ditemukan." };
  const peranLama = (Array.isArray(sebelum.role) ? sebelum.role[0] : sebelum.role)?.nama;

  if (peranLama === "Admin" && peran === "Pengurus") {
    if (id === pelaku.id) return { error: "Role akun sendiri tidak bisa diturunkan." };
    const { count } = await db
      .from("profil")
      .select("id, role:role_id!inner(nama)", { count: "exact", head: true })
      .eq("aktif", true)
      .eq("role.nama", "Admin")
      .neq("id", id);
    if (!count) return { error: "Harus tersisa minimal satu Admin aktif." };
  }

  const { data: barisRole } = await db.from("role").select("id").eq("nama", peran).single();
  const role = barisRole as { id: number } | null;
  if (!role) return { error: "Role belum ada di database." };

  const gantiNama = namaPengguna !== sebelum.nama_pengguna;
  if (gantiNama) {
    const { error } = await db.auth.admin.updateUserById(id, { email: usernameKeEmail(namaPengguna), email_confirm: true });
    if (error) return { error: "Nama pengguna sudah dipakai atau tidak valid." };
  }
  const { error: errProfil } = await db
    .from("profil")
    .update({ nama_pengguna: namaPengguna, nama_lengkap: namaLengkap, role_id: role.id })
    .eq("id", id);
  if (errProfil) {
    if (gantiNama) await db.auth.admin.updateUserById(id, { email: usernameKeEmail(sebelum.nama_pengguna), email_confirm: true });
    return { error: "Nama pengguna sudah dipakai atau datanya tidak valid." };
  }

  await catatLog({
    penggunaId: pelaku.id,
    aksi: "Mengubah akun",
    objek: "pengguna",
    objekId: id,
    sebelum: { nama_pengguna: sebelum.nama_pengguna, nama_lengkap: sebelum.nama_lengkap, peran: peranLama },
    sesudah: { nama_pengguna: namaPengguna, nama_lengkap: namaLengkap, peran },
  });
  revalidatePath("/admin/akun");
  return { sukses: true, namaPengguna };
}

export async function hapusAkun(formData: FormData): Promise<void> {
  const pelaku = await wajibAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id || id === pelaku.id) return; // Admin tidak bisa menghapus akunnya sendiri.

  const db = buatClientAdmin();
  const { data } = await db.from("profil").select("nama_pengguna").eq("id", id).maybeSingle();
  const namaPengguna = (data as { nama_pengguna: string } | null)?.nama_pengguna;
  await db.auth.admin.deleteUser(id); // profil ikut terhapus otomatis
  await catatLog({ penggunaId: pelaku.id, aksi: "Menghapus akun", objek: "pengguna", objekId: id, sebelum: { namaPengguna } });
  revalidatePath("/admin/akun");
  redirect("/admin/akun");
}
