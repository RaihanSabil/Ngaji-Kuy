import { createBrowserClient } from "@supabase/ssr";

// Dipakai di browser hanya untuk mengunggah foto lewat tautan bertanda tangan dari server.
export function buatClientBrowser() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
}
