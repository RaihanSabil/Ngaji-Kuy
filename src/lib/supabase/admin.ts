import "server-only";
import { createClient } from "@supabase/supabase-js";

// Klien dengan kunci rahasia (service role). Hanya boleh dipakai di server.
export function buatClientAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
