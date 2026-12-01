// Tampilan kerangka yang muncul seketika saat berpindah menu, sebelum data selesai dimuat.
export default function Rangka() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-busy="true" aria-label="Memuat">
      <div className="h-9 w-48 rounded-xl bg-hijau-muda" />
      <div className="h-24 rounded-3xl bg-white" />
      <div className="grid gap-2 md:grid-cols-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-16 rounded-2xl bg-white" />
        ))}
      </div>
    </div>
  );
}
