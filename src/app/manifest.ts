import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Ngaji Kuy! Absensi dan Materi",
    short_name: "Ngaji Kuy!",
    description: "Sistem absensi dan materi Pengajian Remaja",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f3ea",
    theme_color: "#0b3b2e",
    lang: "id",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
