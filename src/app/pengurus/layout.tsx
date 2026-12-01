import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { wajibLogin } from "@/lib/auth";

export default async function LayoutPengurus({ children }: { children: ReactNode }) {
  const profil = await wajibLogin();
  if (profil.wajib_ganti_sandi) redirect("/ganti-sandi");
  return <Shell profil={profil}>{children}</Shell>;
}
