// File links open without the Authorization header, so the sign-in is also
// kept in a cookie that only the file links receive.
import { ServerResponse } from 'http';
import { JwtPayload, verifyJwt } from '../backend/src/lib/jwt';

const NAME = 'mumkin_files';
const OPTIONS = 'Path=/api/uploads; HttpOnly; Secure; SameSite=Strict';

export function readToken(token: unknown): (JwtPayload & { exp?: number }) | null {
  try {
    return verifyJwt(String(token || '').replace(/^Bearer /, ''));
  } catch {
    return null;
  }
}

export function rememberSignIn(res: ServerResponse, token: unknown): void {
  const user = readToken(token);
  if (!user) return;
  const value = String(token).replace(/^Bearer /, '');
  const age = user.exp ? `; Max-Age=${Math.max(0, user.exp - Math.floor(Date.now() / 1000))}` : '';
  res.setHeader('Set-Cookie', `${NAME}=${value}; ${OPTIONS}${age}`);
}

export function forgetSignIn(res: ServerResponse): void {
  res.setHeader('Set-Cookie', `${NAME}=; ${OPTIONS}; Max-Age=0`);
}

export function userFromCookie(cookies: string | undefined) {
  const found = (cookies || '').split(/;\s*/).find((c) => c.startsWith(`${NAME}=`));
  return found ? readToken(found.slice(NAME.length + 1)) : null;
}
