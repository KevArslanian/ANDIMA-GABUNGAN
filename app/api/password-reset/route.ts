// Lupa password lewat scan wajah (disalin dari PISD-B, disesuaikan untuk web gabungan).
// Alur: email dicek di b2_register (Aiven) -> auth_user_id diambil -> wajah dicocokkan dengan
// d3_face_biometric_templates milik auth_user_id itu -> password baru disimpan ke b2_register.
// Web gabungan login langsung ke b2_register (lib/db/auth.ts), jadi tidak ada sinkron ke Supabase.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getPool } from '@/lib/db/pool';

export const runtime = 'nodejs';

const EMAIL_REGEX = /^[^\s@]+@andima\.co\.id$/i;
const PASSWORD_STRONG_REGEX = /^(?=.*[a-zA-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]).+$/;
// Use a more tolerant reset-password match while requiring several supporting
// template samples and multiple live camera frames.
const FACE_MATCH_THRESHOLD = 0.50;
const TEMPLATE_TOP_MATCHES = 3;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RESET_VERIFICATION_TTL_SECONDS = 5 * 60;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const rateLimits = new Map<string, { count: number; expiresAt: number }>();

type ResetAction = 'check-email' | 'check-password' | 'verify-face' | 'complete';
type RequestBody = {
  action?: unknown;
  email?: unknown;
  password?: unknown;
  embedding?: unknown;
  embeddings?: unknown;
  verificationToken?: unknown;
};

function responseError(error: string, status: number, code?: string) {
  return Response.json({ error, ...(code ? { code } : {}) }, { status });
}

// Token verifikasi wajah ditandatangani AUTH_SECRET (kunci yang sama dengan token login web gabungan),
// diberi awalan konteks agar tanda tangannya tidak bisa dipakai sebagai token lain.
function resetSignature(payload: string) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error('Password reset signing key is not configured.');
  return createHmac('sha256', secret).update(`password-reset:${payload}`);
}

function signFaceVerificationToken(authUserId: string, email: string) {
  const payload = Buffer.from(JSON.stringify({
    sub: authUserId,
    email,
    exp: Math.floor(Date.now() / 1000) + RESET_VERIFICATION_TTL_SECONDS,
  })).toString('base64url');
  const signature = resetSignature(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function verifyFaceVerificationToken(token: string) {
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  let expected: Buffer;
  try {
    expected = resetSignature(payload).digest();
  } catch {
    return null;
  }
  let provided: Buffer;
  try {
    provided = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      sub?: unknown;
      email?: unknown;
      exp?: unknown;
    };
    if (
      typeof claims.sub !== 'string'
      || typeof claims.email !== 'string'
      || typeof claims.exp !== 'number'
      || claims.exp <= Math.floor(Date.now() / 1000)
    ) return null;
    return { authUserId: claims.sub, email: claims.email };
  } catch {
    return null;
  }
}

function getClientIp(request: Request) {
  const realIp = request.headers.get('x-real-ip')?.trim();
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return realIp || forwarded || null;
}

function withinRateLimit(request: Request, action: ResetAction) {
  // Face scans can need repeated attempts while users adjust their pose or lighting.
  // Keep the configured limits for the other reset actions, but do not rate-limit face verification.
  if (action === 'verify-face') return true;

  const ip = getClientIp(request) ?? 'unknown';
  const key = `${action}:${ip}`;
  const now = Date.now();
  for (const [storedKey, value] of rateLimits) {
    if (value.expiresAt <= now) rateLimits.delete(storedKey);
  }
  const current = rateLimits.get(key);
  const maxAttempts = action === 'check-email' ? 12 : 6;
  if (!current || current.expiresAt <= now) {
    rateLimits.set(key, { count: 1, expiresAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (current.count >= maxAttempts) return false;
  current.count += 1;
  return true;
}

type AivenRegisterIdentity = {
  id: string;
  auth_user_id: string | null;
  email: string;
  is_active: boolean | null;
};

async function findAivenRegisterByEmail(email: string) {
  const { rows } = await getPool().query<AivenRegisterIdentity>(
    `SELECT id::text AS id, auth_user_id::text AS auth_user_id, email, is_active
     FROM public.b2_register
     WHERE lower(btrim(email)) = $1
     ORDER BY created_at DESC NULLS LAST
     LIMIT 2`,
    [email],
  );
  if (rows.length > 1) throw new Error('Multiple Aiven B2 accounts matched the email.');
  return rows[0] ?? null;
}

// Password lama bisa berupa teks biasa (akun lama) atau hash bcrypt (pgcrypto); cara cek sama dengan login.
async function isCurrentPassword(registerId: string, authUserId: string, email: string, password: string) {
  const { rows } = await getPool().query<{ same: boolean }>(
    `SELECT CASE WHEN password LIKE '$2%' THEN password = crypt($4, password) ELSE password = $4 END AS same
     FROM public.b2_register
     WHERE id = $1::uuid
       AND auth_user_id = $2::uuid
       AND lower(btrim(email)) = $3
     LIMIT 1`,
    [registerId, authUserId, email, password],
  );
  return rows[0] ? rows[0].same === true : null;
}

function isNumberArray(value: unknown): value is number[] {
  return Array.isArray(value)
    && value.length > 0
    && value.every((item) => typeof item === 'number' && Number.isFinite(item));
}

function cosineSimilarity(first: number[], second: number[]) {
  if (first.length !== second.length || first.length === 0) return 0;
  let dot = 0;
  let firstMagnitude = 0;
  let secondMagnitude = 0;
  for (let index = 0; index < first.length; index += 1) {
    dot += first[index] * second[index];
    firstMagnitude += first[index] * first[index];
    secondMagnitude += second[index] * second[index];
  }
  if (firstMagnitude === 0 || secondMagnitude === 0) return 0;
  return Math.max(-1, Math.min(1, dot / (Math.sqrt(firstMagnitude) * Math.sqrt(secondMagnitude))));
}

function templateSimilarity(embedding: number[], descriptors: number[][]) {
  const scores = descriptors
    .filter((descriptor) => descriptor.length === embedding.length)
    .map((descriptor) => cosineSimilarity(embedding, descriptor))
    .sort((first, second) => second - first);
  if (scores.length === 0) return 0;

  // Match HRMS attendance: use the median of the nearest compatible
  // enrollment descriptors so one unusually high sample cannot decide alone.
  const nearest = scores.slice(0, Math.min(TEMPLATE_TOP_MATCHES, scores.length));
  const middle = Math.floor(nearest.length / 2);
  return nearest.length % 2 === 0
    ? (nearest[middle - 1] + nearest[middle]) / 2
    : nearest[middle];
}

function validPassword(password: string) {
  const passwordForPolicy = password.trim();
  if (
    passwordForPolicy.length < 8
    || passwordForPolicy.length > 15
    || !PASSWORD_STRONG_REGEX.test(passwordForPolicy)
  ) {
    return 'Password must be 8 to 15 characters long and include letters, numbers, and special characters.';
  }
  return null;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 100_000) return responseError('Request is too large.', 413);

  let body: RequestBody;
  try {
    body = await request.json() as RequestBody;
  } catch {
    return responseError('Request body must be valid JSON.', 400);
  }

  if (body.action !== 'check-email' && body.action !== 'check-password' && body.action !== 'verify-face' && body.action !== 'complete') {
    return responseError('Invalid reset action.', 400);
  }
  const action = body.action as ResetAction;
  if (!withinRateLimit(request, action)) {
    return responseError('Too many attempts. Please wait a few minutes and try again.', 429, 'RATE_LIMITED');
  }

  if (typeof body.email !== 'string') return responseError('Email are required.', 400);
  const email = body.email.trim().toLowerCase();
  if (!email) return responseError('Email are required.', 400);
  if (!EMAIL_REGEX.test(email)) return responseError('Invalid email format (example: name@andima.co.id).', 400);

  try {
    // Resolve the account from Aiven B2 and use its Auth ID for the face-template lookup.
    let aivenAccount: AivenRegisterIdentity | null;
    try {
      aivenAccount = await findAivenRegisterByEmail(email);
    } catch (accountLookupError) {
      console.error('Password reset Aiven account lookup failed.', {
        error: accountLookupError instanceof Error ? accountLookupError.name : 'unknown',
      });
      return responseError('Account could not be checked. Please try again.', 503, 'REGISTER_LOOKUP_FAILED');
    }
    if (!aivenAccount) return responseError('Email not found', 404, 'EMAIL_NOT_FOUND');
    if (!aivenAccount.auth_user_id || !UUID_REGEX.test(aivenAccount.auth_user_id)) {
      return responseError('This account is not linked to a valid Auth user.', 409, 'REGISTER_AUTH_ID_MISSING');
    }
    const authUserId = aivenAccount.auth_user_id;

    if (action === 'check-email') return Response.json({ ok: true });

    if (action === 'check-password') {
      if (typeof body.password !== 'string' || !body.password) {
        return responseError('New password are required.', 400, 'NEW_PASSWORD_REQUIRED');
      }
      let samePassword: boolean | null;
      try {
        samePassword = await isCurrentPassword(aivenAccount.id, authUserId, email, body.password);
      } catch (registerError) {
        console.error('Password reuse check failed.', { error: registerError instanceof Error ? registerError.name : 'unknown' });
        return responseError('Password could not be checked. Please try again.', 500, 'PASSWORD_CHECK_FAILED');
      }
      if (samePassword === null) {
        return responseError('No matching ANDIMA account was found for this email.', 404, 'REGISTER_NOT_FOUND');
      }
      if (samePassword) {
        return responseError('You used this password recently, Try a different password', 409, 'PASSWORD_REUSED');
      }
      return Response.json({ ok: true });
    }

    if (action === 'verify-face') {
      const embeddings = Array.isArray(body.embeddings)
        ? body.embeddings.every(isNumberArray) ? body.embeddings as number[][] : []
        : isNumberArray(body.embedding) ? [body.embedding] : [];
      if (
        embeddings.length === 0
        || embeddings.length > 8
        || embeddings.some((embedding) => embedding.length > 2048)
      ) {
        return responseError('Live face data is invalid. Please scan again.', 400, 'EMBEDDING_INVALID');
      }

      let template: { auth_user_id: string; embedding_model: string; descriptors: unknown } | undefined;
      try {
        const { rows } = await getPool().query<{ auth_user_id: string; embedding_model: string; descriptors: unknown }>(
          `SELECT auth_user_id::text AS auth_user_id, embedding_model, descriptors
           FROM public.d3_face_biometric_templates
           WHERE auth_user_id = $1::uuid
           LIMIT 1`,
          [authUserId],
        );
        template = rows[0];
      } catch (templateError) {
        console.error('Password reset template lookup failed.', { error: templateError instanceof Error ? templateError.name : 'unknown' });
        return responseError('Face template could not be checked. Please try again.', 500, 'TEMPLATE_LOOKUP_FAILED');
      }
      if (!template || template.auth_user_id !== authUserId) {
        return responseError('Face template is not registered for this email.', 404, 'TEMPLATE_NOT_FOUND');
      }
      if (template.embedding_model !== 'insightface-mobilenet-swish' || !Array.isArray(template.descriptors)) {
        return responseError('The saved face template is not compatible with this scanner.', 409, 'TEMPLATE_INCOMPATIBLE');
      }
      const descriptors = template.descriptors.filter(isNumberArray);
      if (descriptors.length < 5 || descriptors.length > 30) {
        return responseError('The saved face template is incomplete. Contact HR Admin.', 409, 'TEMPLATE_INVALID');
      }

      const frameSimilarities = embeddings.map((embedding) => templateSimilarity(embedding, descriptors));
      frameSimilarities.sort((first, second) => first - second);
      const middle = Math.floor(frameSimilarities.length / 2);
      const similarity = frameSimilarities.length % 2 === 0
        ? (frameSimilarities[middle - 1] + frameSimilarities[middle]) / 2
        : frameSimilarities[middle];
      if (similarity < FACE_MATCH_THRESHOLD) {
        return responseError('Your face does not match the email, please rescan or enter the correct email.', 422, 'FACE_MISMATCH');
      }

      return Response.json({ ok: true, verificationToken: signFaceVerificationToken(authUserId, email) });
    }

    if (typeof body.password !== 'string' || !body.password) {
      return responseError('New password are required.', 400, 'NEW_PASSWORD_REQUIRED');
    }
    const passwordError = validPassword(body.password);
    if (passwordError) return responseError(passwordError, 400, 'PASSWORD_INVALID');
    if (typeof body.verificationToken !== 'string') {
      return responseError('Complete face verification before resetting your password.', 403, 'FACE_VERIFICATION_REQUIRED');
    }
    const faceVerification = verifyFaceVerificationToken(body.verificationToken);
    if (!faceVerification || faceVerification.authUserId !== authUserId || faceVerification.email !== email) {
      return responseError('Face verification expired. Please verify your face again.', 403, 'FACE_VERIFICATION_EXPIRED');
    }

    if (aivenAccount.is_active === false) {
      return responseError('This account is inactive. Contact HR Admin.', 403, 'ACCOUNT_INACTIVE');
    }
    let samePassword: boolean | null;
    try {
      samePassword = await isCurrentPassword(aivenAccount.id, authUserId, email, body.password);
    } catch (registerLookupError) {
      console.error('Password reset B2 lookup failed.', { error: registerLookupError instanceof Error ? registerLookupError.name : 'unknown' });
      return responseError('Account profile could not be checked. Please try again.', 500, 'REGISTER_LOOKUP_FAILED');
    }
    if (samePassword === null) {
      return responseError('No matching ANDIMA account was found for this email.', 404, 'REGISTER_NOT_FOUND');
    }
    if (samePassword) {
      return responseError('You used this password recently, Try a different password', 409, 'PASSWORD_REUSED');
    }

    // Disimpan sebagai hash bcrypt (pgcrypto), sama seperti signup dan ganti password di lib/db/auth.ts.
    let updatedRegister: { id: string } | undefined;
    try {
      const { rows } = await getPool().query<{ id: string }>(
        `UPDATE public.b2_register
         SET password = crypt($1, gen_salt('bf'))
         WHERE id = $2::uuid
           AND auth_user_id = $3::uuid
           AND lower(btrim(email)) = $4
         RETURNING id::text AS id`,
        [body.password, aivenAccount.id, authUserId, email],
      );
      updatedRegister = rows[0];
    } catch (updateError) {
      console.error('Password reset B2 update failed.', { error: updateError instanceof Error ? updateError.name : 'unknown' });
      return responseError('Password could not be updated. Please try again.', 500, 'PASSWORD_UPDATE_FAILED');
    }
    if (!updatedRegister) return responseError('Password could not be updated. Please try again.', 500, 'PASSWORD_UPDATE_FAILED');

    return Response.json({ ok: true });
  } catch {
    console.error('Password reset API configuration or account lookup failed.');
    return responseError('Password reset service is unavailable. Please try again later.', 500, 'RESET_SERVICE_UNAVAILABLE');
  }
}
