import crypto from 'crypto';
import { validateKeyword } from './keyword';

export const KEYWORD_COOKIE_NAME = 'floatnote_keyword';

/**
 * Derive a deterministic SHA-256 hash from a normalized keyword string.
 */
export function hashKeyword(normalizedKeyword: string): string {
  return crypto
    .createHash('sha256')
    .update(`floatnote:kw:v1:${normalizedKeyword}`)
    .digest('hex');
}

/**
 * Parse a specific cookie value from a Cookie header string.
 */
function readCookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      const rawVal = part.slice(idx + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

/**
 * Extract and validate the active keyword from request header or cookie.
 */
export function resolveKeywordFromRequest(request: Request): {
  ok: boolean;
  normalized?: string;
  keywordHash?: string;
  error?: string;
} {
  const headerVal = request.headers.get('x-floatnote-keyword');
  let rawKeyword: string | null = null;

  if (headerVal) {
    try {
      rawKeyword = decodeURIComponent(headerVal);
    } catch {
      rawKeyword = headerVal;
    }
  } else {
    rawKeyword = readCookieValue(request.headers.get('cookie'), KEYWORD_COOKIE_NAME);
  }

  if (!rawKeyword) {
    return { ok: false, error: 'No active keyword workspace provided.' };
  }

  const check = validateKeyword(rawKeyword);
  if (!check.ok) {
    return { ok: false, error: check.error };
  }

  return {
    ok: true,
    normalized: check.normalized,
    keywordHash: hashKeyword(check.normalized),
  };
}
