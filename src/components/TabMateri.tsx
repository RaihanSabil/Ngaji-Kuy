import Link from "next/link";
import type { Kelompok } from "@/lib/materi-server";

const TAB = [
  { kunci: "hari-ini", label: "Hari ini", path: "/pengurus/materi" },
  { kunci: "riwayat", label: "Riwayat", path: "/pengurus/materi/riwayat" },
  { kunci: "target", label: "Target", path: "/pengurus/materi/target" },
  { kunci: "catatan", label: "Catatan", path: "/pengurus/materi/catatan" },
] as const;

type Props = { aktif: (typeof TAB)[number]["kunci"]; daftar: Kelompok[]; dipilih: Kelompok };

// Judul, pilihan kelompok, dan tab menu Materi.
export default function TabMateri({ aktif, daftar, dipilih }: Props) {
  const tab = TAB.find((t) => t.kunci === aktif)!;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Materi</h1>
        <div className="flex gap-2">
          {daftar.map((k) => (
            <Link
              key={k.id}
              href={`${tab.path}?kelompok=${k.nama}`}
              className={`inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-extrabold ${k.id === dipilih.id ? "bg-hijau text-white" : "border-[1.5px] border-garis bg-white text-hijau-tua"}`}
            >
              {k.nama}
            </Link>
          ))}
        </div>
      </div>
      <nav aria-label="Menu materi" className="flex gap-1 rounded-2xl bg-hijau-muda p-1">
        {TAB.map((t) => (
          <Link
            key={t.kunci}
            href={`${t.path}?kelompok=${dipilih.nama}`}
            aria-current={t.kunci === aktif ? "page" : undefined}
            className={`flex min-h-11 flex-1 items-center justify-center rounded-xl text-sm font-extrabold ${t.kunci === aktif ? "bg-hijau text-white" : "text-hijau-tua"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
