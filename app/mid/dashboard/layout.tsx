import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import ActivityTracker from '@/modules/mid/components/activity-tracker';
import { LanguageProvider } from '@/modules/mid/components/language';
import { getModuleUser, type ModuleUser } from '@/lib/module-access';
import { NeonMidPreviewProvider } from './neon-preview-context';
import '@/modules/mid/mid.css';

// MID di web gabungan: login HRMS, akses sesuai card landing (Direktur). Data dibaca lewat /api/mid/*
// dengan cookie sesi (mode "sesi Neon" MID asli), jadi tidak perlu token Supabase.
export default async function MidDashboardLayout({ children }: { children: ReactNode }) {
  let user: ModuleUser | null | undefined;
  try {
    user = await getModuleUser();
  } catch {
    // Database sibuk: halaman tetap dibuka; API /api/mid/* tetap memeriksa akses sendiri.
    user = undefined;
  }
  if (user === null) redirect('/login');
  if (user && !user.modules.includes('mid')) redirect('/?akses=modul');

  return (
    <LanguageProvider>
      <NeonMidPreviewProvider>
        <ActivityTracker />
        {children}
      </NeonMidPreviewProvider>
    </LanguageProvider>
  );
}
