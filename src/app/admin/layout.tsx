import type { ReactNode } from "react";
import Shell from "@/components/Shell";
import { wajibAdmin } from "@/lib/auth";

export default async function LayoutAdmin({ children }: { children: ReactNode }) {
  const profil = await wajibAdmin();
  return <Shell profil={profil}>{children}</Shell>;
}
