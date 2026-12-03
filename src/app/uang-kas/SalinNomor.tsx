"use client";

import { useState } from "react";

export default function SalinNomor({ nomor }: { nomor: string }) {
  const [tersalin, setTersalin] = useState(false);
  const salin = async () => {
    try {
      await navigator.clipboard.writeText(nomor);
      setTersalin(true);
      setTimeout(() => setTersalin(false), 2000);
    } catch {
      window.prompt("Salin nomor ini:", nomor);
    }
  };
  return (
    <button type="button" onClick={salin} className="inline-flex h-11 shrink-0 items-center rounded-xl bg-hijau-muda px-4 text-sm font-extrabold text-hijau-tua">
      {tersalin ? "Tersalin" : "Salin"}
    </button>
  );
}
