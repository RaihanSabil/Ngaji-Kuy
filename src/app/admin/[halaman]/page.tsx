import { kartuKelas } from "@/components/gaya";

// Sementara untuk menu Admin yang belum dibangun (pengaturan, log).
export default async function BelumAda({ params }: { params: Promise<{ halaman: string }> }) {
  const { halaman } = await params;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-extrabold capitalize">{decodeURIComponent(halaman)}</h1>
      <div className={kartuKelas}>
        <p className="text-redup">Halaman ini dibangun di modul berikutnya.</p>
      </div>
    </div>
  );
}
