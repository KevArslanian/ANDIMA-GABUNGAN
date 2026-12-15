import { getModuleUser } from '@/lib/module-access';

// Web gabungan: user penerjemah = user login HRMS (token Bearer dari klien atau cookie sesi).
export async function translationUser(request: Request) {
  try {
    const user = await getModuleUser(request);
    return user ? { id: user.authUserId, email: user.email } : null;
  } catch { return null; }
}

// Best-effort instance-local abuse control; Azure still enforces its resource quota.
const limits = new Map<string, { count: number; reset: number }>();
export function allowTranslation(userId: string) {
  const now = Date.now();
  for (const [key, entry] of limits) if (entry.reset < now) limits.delete(key);
  const entry = limits.get(userId) ?? { count: 0, reset: now + 60_000 };
  if (entry.count >= 20 || (!limits.has(userId) && limits.size >= 5000)) return false;
  entry.count++;
  limits.set(userId, entry);
  return true;
}
