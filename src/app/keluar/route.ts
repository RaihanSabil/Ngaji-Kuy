import { NextResponse, type NextRequest } from "next/server";
import { buatClientServer } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await buatClientServer();
  await supabase.auth.signOut();
  const arah = NextResponse.redirect(new URL("/masuk", request.url), 303);
  arah.cookies.delete("aktif_terakhir");
  return arah;
}
