import type { ReactNode } from "react";
import Logo from "./Logo";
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
  { href: "/pengurus/keuangan", label: "Keuangan" },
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
      <button type="submit" className={kelas}>Keluar</button>
    </form>
  );
}

// Kerangka halaman: menu samping kaca di layar lebar, menu bawah melayang di HP.
export default function Shell({ profil, children }: { profil: Profil; children: ReactNode }) {
  const admin = profil.peran === "Admin";
  const samping = [
    ...menuUtama.filter((m) => m.label !== "Lainnya"),
    ...menuTambahan,
    ...(admin ? menuAdmin : []),
  ];

  return (
    <div className="min-h-dvh md:flex">
      <aside className="hidden w-64 shrink-0 flex-col justify-between gap-3 overflow-hidden rounded-r-3xl bg-white p-4 md:sticky md:top-0 md:flex md:h-dvh">
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="shrink-0 px-2 pb-3 pt-1">
            <Logo varian="kata" lebar={165} />
          </div>
          <nav
            className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto pr-1"
            aria-label="Menu utama"
          >
            {samping.map((m) => (
              <NavLink key={m.href} href={m.href} varian="sisi">{m.label}</NavLink>
            ))}
          </nav>
        </div>

        <div className="shrink-0 rounded-2xl border border-garis/50 bg-white/70 p-3">
          <p className="truncate text-sm font-extrabold leading-tight text-teks">
            {profil.nama_lengkap}
          </p>
          <p className="mt-0.5 text-xs text-redup">{profil.peran}</p>
          <div className="mt-2.5">
            <TombolKeluar kelas="min-h-10 w-full rounded-full border-[1.5px] border-garis bg-white px-3 text-sm font-extrabold text-hijau-tua hover:border-hijau" />
          </div>
        </div>
      </aside>

      <div className="flex-1 pb-28 md:pb-0">
        <header className="flex items-center justify-between gap-3 px-4 pt-5 md:hidden">
          <div className="flex items-center gap-3">
            <Logo varian="ikon" lebar={42} kelas="rounded-xl shadow-md" />
            <div>
              <p className="text-sm font-extrabold leading-tight">{profil.nama_lengkap}</p>
              <p className="text-xs text-redup">{profil.peran}</p>
            </div>
          </div>
          <TombolKeluar kelas="min-h-11 rounded-full border-[1.5px] border-garis bg-white px-4 text-sm font-extrabold text-hijau-tua" />
        </header>
        <main className="mx-auto w-full max-w-5xl p-4 md:p-8">{children}</main>
      </div>

      <nav
        aria-label="Menu bawah"
        className="fixed inset-x-3 bottom-3 z-30 flex gap-1 rounded-full bg-white p-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        {menuUtama.map((m) => (
          <NavLink key={m.href} href={m.href} varian="bawah">{m.label}</NavLink>
        ))}
      </nav>
    </div>
  );
}
