// CRM di web gabungan: klien "Supabase" server = emulasi database HRMS (/api/db), bukan project Supabase terpisah.
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { DB_API_BASE, DB_API_PATH } from "@/lib/db/config";
import { dbServerFetch } from "@/lib/db/server-fetch";
import { createClient } from "@/utils/supabase/server";

/**
 * Klien kunci server (setara service role) untuk kode CRM yang menulis lintas akun (corp_jobs, storage, b2_register).
 * Memakai SUPABASE_SERVICE_ROLE_KEY sebagai kunci server emulasi /api/db. Supabase Auth Admin (listUsers, ...) tidak
 * tersedia; kode CRM sudah punya jalur cadangan lewat b2_register.is_active.
 */
export function createAdminSupabaseClient() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return null;
  const client = createSupabaseClient(DB_API_BASE, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: dbServerFetch },
  });

  // URL publik file harus bisa dibuka browser: pakai path aplikasi (/api/db/...), bukan host internal db.local.
  const storageFrom = client.storage.from.bind(client.storage);
  client.storage.from = ((bucket: string) => {
    const api = storageFrom(bucket);
    const getPublicUrl = api.getPublicUrl.bind(api);
    api.getPublicUrl = ((path: string, options?: Parameters<typeof getPublicUrl>[1]) => {
      const result = getPublicUrl(path, options);
      result.data.publicUrl = result.data.publicUrl.replace(DB_API_BASE, DB_API_PATH);
      return result;
    }) as typeof api.getPublicUrl;
    return api;
  }) as typeof client.storage.from;

  return client;
}

/** Klien sesi user login (cookie HRMS). */
export async function createServerSupabaseClient() {
  return createClient();
}
