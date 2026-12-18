'use client';

import DashboardShell from '../dashboard-shell';
import ProfileContent from '@/modules/mid/components/profile/ProfileContent';

// Profil pengguna MID (salinan app/profile Andima-MID); header & sidebar MID web gabungan.
export default function MidProfilePage() {
  return <DashboardShell activePage="profile"><ProfileContent /></DashboardShell>;
}
