// Web gabungan: layanan record conversation (server) memakai klien kunci server database bersama (lib/db),
// menggantikan klien anon project Supabase CRM.
// Klien dibuat saat pertama dipakai (bukan saat file dimuat), supaya `next build` di CI tanpa env tetap berhasil.
import { createAdminSupabaseClient } from "@/modules/crm/lib/supabase/server";

type AdminClient = NonNullable<ReturnType<typeof createAdminSupabaseClient>>;

let cached: AdminClient | null = null;

function getClient(): AdminClient {
  cached ??= createAdminSupabaseClient();
  if (!cached) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi (kunci server database).");
  return cached;
}

export const supabase: AdminClient = new Proxy({} as AdminClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
