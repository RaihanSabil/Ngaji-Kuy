import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieParaSet = { name: string; value: string; options: CookieOptions };

// Hanya menyegarkan sesi dan memastikan sudah login. Pemeriksaan role, status aktif, dan
// kewajiban ganti sandi dilakukan di layout (satu kali per permintaan) agar navigasi tetap cepat.
export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(daftar: CookieParaSet[]) {
          daftar.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          daftar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = "";
    const arah = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => arah.cookies.set(c));
    return arah;
  }
  return response;
}

export const config = {
  matcher: ["/pengurus/:path*", "/admin/:path*", "/ganti-sandi", "/presentasi/:path*", "/cetak/:path*"],
};
