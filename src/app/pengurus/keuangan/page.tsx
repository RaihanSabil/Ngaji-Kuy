import { wajibLogin } from "@/lib/auth";
import { ambilDataKeuangan } from "@/lib/keuangan";
import KeuanganClient from "./KeuanganClient";

export default async function HalamanKeuangan({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string }>;
}) {
  await wajibLogin();
  const params = await searchParams;
  const tahunParam = params.tahun ? Number(params.tahun) : undefined;
  const data = await ambilDataKeuangan(tahunParam);

  return <KeuanganClient data={data} />;
}
