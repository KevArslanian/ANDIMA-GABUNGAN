import { getModuleUser } from '@/lib/module-access';
import { getPrisma } from '@/lib/db/prisma';

export const runtime = 'nodejs';

const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

function fail(error: string, status: number, code?: string) {
  return Response.json({ error, ...(code ? { code } : {}) }, { status, headers });
}

// Profil akun sendiri (tab Profil SMKI/MID). Data dari b2_register untuk user login HRMS.
export async function GET(request: Request) {
  try {
    const user = await getModuleUser(request);
    if (!user) return fail('Please log in to view your profile.', 401, 'AUTH_REQUIRED');
    const account = await getPrisma().b2_register.findUnique({ where: { id: user.registerId }, select: { phone: true } });
    return Response.json({
      profile: {
        full_name: user.fullName,
        email: user.email,
        phone: account?.phone ?? null,
        position_id: user.positionId,
        position: user.positionTitle,
        department: user.departmentName,
      },
    }, { headers });
  } catch (error) {
    console.error('Profile lookup failed.', { error: error instanceof Error ? error.name : 'unknown' });
    return fail('Profile data could not be loaded. Please try again.', 503, 'PROFILE_LOOKUP_FAILED');
  }
}
