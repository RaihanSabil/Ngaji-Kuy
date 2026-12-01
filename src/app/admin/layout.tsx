import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import Shell from "@/components/Shell";
import { wajibAdmin } from "@/lib/auth";

export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const profil = await wajibAdmin();
  if (profil.wajib_ganti_sandi) redirect("/ganti-sandi");
  return <Shell profil={profil}>{children}</Shell>;
}
