import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { tutupSesiLewat } from "@/lib/sesi-server";
import { hapusFotoKedaluwarsa } from "@/lib/penyimpanan";

export const dynamic = "force-dynamic";

function diizinkan(request: NextRequest): boolean {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia) return false;
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : request.nextUrl.searchParams.get("token");
  if (!token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(rahasia);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Dipanggil cron-job.org (tiap 10 menit) dan cron harian Vercel. Juga menjaga database tetap aktif.
export async function GET(request: NextRequest) {
  if (!diizinkan(request)) return new NextResponse("Tidak diizinkan", { status: 401 });
  const hasil = await tutupSesiLewat();
  const fotoDihapus = await hapusFotoKedaluwarsa();
  return NextResponse.json({ ok: true, ...hasil, fotoDihapus });
}

export const POST = GET;
