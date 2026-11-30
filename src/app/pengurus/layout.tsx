import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { wajibLogin } from "@/lib/auth";

export default async function LayoutPengurus({ children }: { children: ReactNode }) {
  const profil = await wajibLogin();
  return <Shell profil={profil}>{children}</Shell>;
}
