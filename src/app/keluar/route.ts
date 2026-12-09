import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";
import { buatClientAdmin } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const sesiId = cookieStore.get("sesi_perangkat")?.value;

  if (sesiId) {
    const db = buatClientAdmin();
    await db.from("sesi_aktif").delete().eq("id", sesiId);
  }

  const supabase = await buatClientServer();
  await supabase.auth.signOut({ scope: "local" });

  const response = NextResponse.redirect(new URL("/masuk", request.url), 303);
  response.cookies.delete("sesi_perangkat");
  response.cookies.delete("aktif_terakhir");
  return response;
}
