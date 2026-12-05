"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Props = { href: string; varian: "sisi" | "bawah"; children: ReactNode };

export default function NavLink({ href, varian, children }: Props) {
  const path = usePathname();
  const aktif = href === "/pengurus" ? path === href : path === href || path.startsWith(`${href}/`);

  const dasar =
    varian === "sisi"
      ? "flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold"
      : "flex min-h-12 flex-1 items-center justify-center rounded-full text-xs font-extrabold";
  const warna = aktif ? "bg-hijau text-white" : "text-redup hover:bg-hijau-muda";

  return (
    <Link href={href} aria-current={aktif ? "page" : undefined} className={`${dasar} ${warna}`}>
      {children}
    </Link>
  );
}
