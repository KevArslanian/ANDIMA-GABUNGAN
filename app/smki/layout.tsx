import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import ActivityTracker from '@/modules/mid/components/activity-tracker';
import { LanguageProvider } from '@/modules/mid/components/language';
import { getModuleUser, type ModuleUser } from '@/lib/module-access';
import '@/modules/mid/mid.css';

// SMKI di web gabungan: login HRMS + modul IT (departemen/jabatan IT, bukan Direktur; lib/landing-modules.ts).
// Pengganti AuthTabGuard SMKI asli (yang mewajibkan login ulang per tab lewat halaman login SMKI).
export default async function SmkiLayout({ children }: { children: ReactNode }) {
  let user: ModuleUser | null | undefined;
  try {
    user = await getModuleUser();
  } catch {
    // Database sibuk: halaman tetap dibuka; API /api/smki/* tetap memeriksa akses sendiri.
    user = undefined;
  }
  if (user === null) redirect('/login');
  if (user && !user.modules.includes('it')) redirect('/?akses=modul');

  return (
    <LanguageProvider>
      <ActivityTracker />
      {children}
    </LanguageProvider>
  );
}
