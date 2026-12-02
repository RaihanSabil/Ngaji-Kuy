"use client";

export default function TombolCetak() {
  return (
    <button type="button" onClick={() => window.print()} className="h-11 rounded-xl bg-hijau px-5 text-sm font-extrabold text-white print:hidden">
      Cetak atau simpan PDF
    </button>
  );
}
