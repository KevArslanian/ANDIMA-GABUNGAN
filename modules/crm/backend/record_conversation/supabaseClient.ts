// Web gabungan: layanan record conversation (server) memakai klien kunci server database bersama (lib/db),
// menggantikan klien anon project Supabase CRM.
import { createAdminSupabaseClient } from "@/modules/crm/lib/supabase/server";

const client = createAdminSupabaseClient();
if (!client) throw new Error("SUPABASE_SERVICE_ROLE_KEY belum diisi (kunci server database).");

export const supabase = client;
