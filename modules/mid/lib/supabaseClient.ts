// MID di web gabungan memakai sesi login HRMS (emulasi Supabase di /api/db), bukan project Supabase terpisah.
import { createClient } from '@/utils/supabase/client';

export const supabase = createClient();
