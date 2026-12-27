import crypto from 'crypto';
import { cookies } from 'next/headers';

const SECRET = process.env.ADMIN_SECRET || 'equipark-admin-secret-2026';
const COOKIE_NAME = 'equipark_admin_session';

export function signSession(payload: { id: number; email: string; name: string }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifySession(token: string | undefined): { id: number; email: string; name: string } | null {
  if (!token) return null;
  const [data, sig] = token.split('.');
  if (!data || !sig) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return verifySession(token);
}

export { COOKIE_NAME };
