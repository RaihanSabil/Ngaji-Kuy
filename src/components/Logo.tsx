/* eslint-disable @next/next/no-img-element */
type Props = { varian: "kata" | "login" | "ikon"; lebar: number; kelas?: string };

const SUMBER = {
  kata: { src: "/logo/wordmark.png", rasio: 1850 / 3840, alt: "Ngaji Kuy! Absensi dan Materi" },
  login: { src: "/logo/login.png", rasio: 2560 / 2241, alt: "Ngaji Kuy! Sistem Absensi dan Materi" },
  ikon: { src: "/icons/icon-192.png", rasio: 1, alt: "Ngaji Kuy!" },
} as const;

export default function Logo({ varian, lebar, kelas = "" }: Props) {
  const s = SUMBER[varian];
  return <img src={s.src} alt={s.alt} width={lebar} height={Math.round(lebar * s.rasio)} className={`block h-auto ${kelas}`} />;
}
