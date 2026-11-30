import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import { menuAdmin, menuTambahan } from "@/components/Shell";
import { kartuKelas } from "@/components/gaya";

export default async function Lainnya() {
  const profil = await wajibLogin();
  const daftar = [...menuTambahan, ...(profil.peran === "Admin" ? menuAdmin : [])];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold">Lainnya</h1>
      <ul className={`${kartuKelas} flex flex-col`}>
        {daftar.map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              className="flex min-h-12 items-center justify-between border-b border-garis/60 text-base font-bold last:border-b-0"
            >
              {m.label}
              <span aria-hidden>›</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
