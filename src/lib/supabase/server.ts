import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { BoothError } from "@/lib/errors";

export const PHOTO_BUCKET = "booth-photos";

let admin: SupabaseClient | null = null;

/**
 * Service-role client. Bypasses RLS, so it must only ever be imported from
 * server code (route handlers). The "server-only" import enforces that.
 */
export function getAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new BoothError("backend_unavailable");
  if (!admin) {
    admin = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return admin;
}
