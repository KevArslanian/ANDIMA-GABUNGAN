// CCR di web gabungan: klien "Supabase" browser = emulasi database HRMS (/api/db) dengan sesi login HRMS.
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient as createHrmsClient } from "@/utils/supabase/client";

let client: SupabaseClient | undefined;

export function createClient(): SupabaseClient {
  client ??= createHrmsClient() as unknown as SupabaseClient;
  return client;
}
