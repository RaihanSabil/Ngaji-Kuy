import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieParaSet = { name: string; value: string; options: CookieOptions };
type BarisProfil = {
  aktif: boolean;
  wajib_ganti_sandi: boolean;
  role: { nama: string } | { nama: string }[] | null;
};

// Menyegarkan sesi login dan menjaga halaman pengurus, admin, dan ganti sandi.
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

  const alihkan = (tujuan: string) => {
    const url = request.nextUrl.clone();
    url.pathname = tujuan;
    url.search = "";
    const hasil = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => hasil.cookies.set(c));
    return hasil;
  };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return alihkan("/masuk");

  const { data } = await supabase
    .from("profil")
    .select("aktif, wajib_ganti_sandi, role:role_id(nama)")
    .eq("id", user.id)
    .single();
  const profil = data as unknown as BarisProfil | null;

  if (!profil || !profil.aktif) {
    await supabase.auth.signOut();
    return alihkan("/masuk");
  }

  const path = request.nextUrl.pathname;
  if (profil.wajib_ganti_sandi && path !== "/ganti-sandi") return alihkan("/ganti-sandi");

  const role = Array.isArray(profil.role) ? profil.role[0] : profil.role;
  if (path.startsWith("/admin") && role?.nama !== "Admin") return alihkan("/pengurus");

  return response;
}

export const config = {
  matcher: ["/pengurus/:path*", "/admin/:path*", "/ganti-sandi"],
};
