"use client";

// CRM di web gabungan: klien "Supabase" browser = emulasi database HRMS (/api/db) dengan sesi login HRMS.
import { createClient } from "@/utils/supabase/client";

export const hasSupabaseConfig = true;

export const supabase = createClient();
