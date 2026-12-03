"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { catatFoto, siapkanUnggah } from "./actions";
import { kompresFoto } from "@/lib/kompres";
import { buatClientBrowser } from "@/lib/supabase/browser";

export default function UnggahFoto({ dokId, sisa }: { dokId: string; sisa: number }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const unggah = async (daftar: FileList | null) => {
    if (!daftar || daftar.length === 0) return;
    const berkas = [...daftar].slice(0, sisa);
    setSibuk(true);
    setPesan(daftar.length > sisa ? `Hanya ${sisa} foto pertama yang diunggah (batas 5 per kegiatan).` : "Mengecilkan foto...");
    try {
      const kecil = await Promise.all(berkas.map((b) => kompresFoto(b)));
      setPesan("Menyiapkan unggahan...");
      const { tiket, error } = await siapkanUnggah(dokId, kecil.length);
      if (error || !tiket) throw new Error(error ?? "Gagal menyiapkan unggahan.");

      const supabase = buatClientBrowser();
      const selesai: { path: string; ukuran: number }[] = [];
      for (const [i, blob] of kecil.entries()) {
        setPesan(`Mengunggah foto ${i + 1} dari ${kecil.length}...`);
        const { error: gagal } = await supabase.storage.from("dokumentasi").uploadToSignedUrl(tiket[i].path, tiket[i].token, blob, { contentType: "image/jpeg" });
        if (gagal) throw new Error("Foto belum terunggah. Periksa sambungan lalu coba lagi.");
        selesai.push({ path: tiket[i].path, ukuran: blob.size });
      }
      const hasil = await catatFoto(dokId, selesai);
      if (hasil?.error) throw new Error(hasil.error);
      setPesan(`${selesai.length} foto tersimpan.`);
      router.refresh();
    } catch (e) {
      setPesan(e instanceof Error ? e.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setSibuk(false);
      if (input.current) input.current.value = "";
    }
  };

  if (sisa <= 0) return <p className="rounded-xl bg-neutral-100 px-3 py-2 text-sm text-redup">Sudah 5 foto. Hapus salah satu untuk menambah yang baru.</p>;

  return (
    <div className="flex flex-col gap-2">
      <input ref={input} type="file" accept="image/*" multiple disabled={sibuk} onChange={(e) => void unggah(e.target.files)}
        className="block w-full rounded-2xl border-2 border-dashed border-garis bg-krem p-4 text-sm file:mr-3 file:rounded-xl file:border-0 file:bg-hijau file:px-4 file:py-2 file:font-extrabold file:text-white" />
      <p className="text-xs text-redup">Maksimal {sisa} foto lagi. Foto dikecilkan otomatis sebelum diunggah.</p>
      {pesan && <p role="status" className="rounded-xl bg-hijau-muda px-3 py-2 text-sm font-bold text-hijau-tua">{pesan}</p>}
    </div>
  );
}
