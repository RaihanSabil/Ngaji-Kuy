import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieParaSet = { name: string; value: string; options: CookieOptions };

const BATAS_DIAM_MS = 60 * 60 * 1000; // keluar otomatis jika 1 jam tidak ada aktivitas

// Menyegarkan sesi, memastikan sudah login, dan mengakhiri sesi yang lama tidak dipakai.
// Pemeriksaan role, status aktif, dan kewajiban ganti sandi ada di layout (satu kali per permintaan).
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

  const keLogin = () => {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = "";
    const arah = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => arah.cookies.set(c));
    arah.cookies.delete("aktif_terakhir");
    return arah;
  };

  const terakhir = Number(request.cookies.get("aktif_terakhir")?.value);
  if (terakhir && Date.now() - terakhir > BATAS_DIAM_MS) {
    await supabase.auth.signOut();
    return keLogin();
  }

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return keLogin();

  response.cookies.set("aktif_terakhir", String(Date.now()), {
    httpOnly: true, sameSite: "lax", path: "/", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export const config = {
  matcher: ["/pengurus/:path*", "/admin/:path*", "/ganti-sandi", "/presentasi/:path*", "/cetak/:path*"],
};
