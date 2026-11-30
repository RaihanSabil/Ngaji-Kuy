import Link from "next/link";
import { wajibLogin } from "@/lib/auth";
import FormImpor from "./FormImpor";

export default async function ImporPeserta() {
  await wajibLogin();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <Link href="/pengurus/peserta" className="text-sm font-bold text-hijau-tua">← Peserta</Link>
      <h1 className="text-3xl font-extrabold">Impor dari Excel</h1>
      <FormImpor />
    </div>
  );
}
