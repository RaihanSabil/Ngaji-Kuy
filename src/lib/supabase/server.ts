import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";

type CookieParaSet = { name: string; value: string; options: CookieOptions };

// Klien Supabase untuk server (membaca sesi login dari cookie).
export async function buatClientServer() {
  const penyimpanan = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return penyimpanan.getAll();
        },
        setAll(daftar: CookieParaSet[]) {
          try {
            daftar.forEach(({ name, value, options }) => penyimpanan.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component: aman diabaikan, middleware yang menyegarkan sesi.
          }
        },
      },
    },
  );
}
