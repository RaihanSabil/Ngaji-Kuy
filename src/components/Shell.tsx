import type { ReactNode } from "react";
import NavLink from "./NavLink";
import type { Profil } from "@/lib/auth";

export const menuUtama = [
  { href: "/pengurus", label: "Beranda" },
  { href: "/pengurus/peserta", label: "Peserta" },
  { href: "/pengurus/materi", label: "Materi" },
  { href: "/pengurus/laporan", label: "Laporan" },
  { href: "/pengurus/lainnya", label: "Lainnya" },
];

export const menuTambahan = [
  { href: "/pengurus/jadwal", label: "Jadwal sesi" },
  { href: "/pengurus/mustin", label: "Mustin PH" },
  { href: "/pengurus/dokumentasi", label: "Dokumentasi" },
];

export const menuAdmin = [
  { href: "/admin/akun", label: "Akun" },
  { href: "/admin/pengaturan", label: "Pengaturan" },
  { href: "/admin/log", label: "Activity log" },
  { href: "/admin/cadangan", label: "Cadangan" },
];

function TombolKeluar({ kelas }: { kelas: string }) {
  return (
    <form action="/keluar" method="post">
      <button type="submit" className={kelas}>
        Keluar
      </button>
    </form>
  );
}

// Kerangka halaman: menu samping di layar lebar, menu bawah di HP.
export default function Shell({ profil, children }: { profil: Profil; children: ReactNode }) {
  const admin = profil.peran === "Admin";
  const samping = [
    ...menuUtama.filter((m) => m.label !== "Lainnya"),
    ...menuTambahan,
    ...(admin ? menuAdmin : []),
  ];

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-garis bg-white p-4 md:sticky md:top-0 md:flex md:h-dvh">
        <nav className="flex flex-col gap-1" aria-label="Menu utama">
          <p className="px-3 pb-3 text-lg font-extrabold">Pengajian Remaja</p>
          {samping.map((m) => (
            <NavLink key={m.href} href={m.href} varian="sisi">
              {m.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex flex-col gap-2 border-t border-garis pt-3">
          <p className="px-3 text-sm font-bold">{profil.nama_lengkap}</p>
          <p className="px-3 text-xs text-redup">{profil.peran}</p>
          <TombolKeluar kelas="min-h-11 w-full rounded-xl border-[1.5px] border-garis px-3 text-sm font-extrabold text-hijau-tua" />
        </div>
      </aside>

      <div className="flex-1 pb-24 md:pb-0">
        <header className="flex items-center justify-between px-4 pt-6 md:hidden">
          <div>
            <p className="text-sm font-bold">{profil.nama_lengkap}</p>
            <p className="text-xs text-redup">{profil.peran}</p>
          </div>
          <TombolKeluar kelas="min-h-11 rounded-xl border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua" />
        </header>
        <main className="mx-auto w-full max-w-5xl p-4 md:p-8">{children}</main>
      </div>

      <nav
        aria-label="Menu bawah"
        className="fixed inset-x-0 bottom-0 flex border-t border-garis bg-white px-2 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {menuUtama.map((m) => (
          <NavLink key={m.href} href={m.href} varian="bawah">
            {m.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
