// Mengecilkan foto di browser sebelum diunggah (sisi terpanjang 1600 px, JPEG, target di bawah 1,5 MB).
function keBlob(kanvas: HTMLCanvasElement, mutu: number): Promise<Blob> {
  return new Promise((selesai, gagal) => kanvas.toBlob((b) => (b ? selesai(b) : gagal(new Error("gagal"))), "image/jpeg", mutu));
}

export async function kompresFoto(berkas: File, sisiMaks = 1600): Promise<Blob> {
  const gambar = await createImageBitmap(berkas);
  const skala = Math.min(1, sisiMaks / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  kanvas.width = Math.round(gambar.width * skala);
  kanvas.height = Math.round(gambar.height * skala);
  kanvas.getContext("2d")!.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);

  let mutu = 0.8;
  let blob = await keBlob(kanvas, mutu);
  while (blob.size > 1_500_000 && mutu > 0.4) {
    mutu -= 0.1;
    blob = await keBlob(kanvas, mutu);
  }
  return blob;
}
