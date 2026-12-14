/**
 * Keyword Workspace Utilities (Client & Server Safe)
 *
 * Keyword mode enables instant zero-password note spaces across devices.
 * Notes in a keyword space are accessible to anyone who enters the same
 * keyword, so keyword mode should only be used for everyday non-sensitive notes.
 */

export const KEYWORD_MIN_LENGTH = 3;
export const KEYWORD_MAX_LENGTH = 64;

const COMMON_WEAK_KEYWORDS = new Set([
  'test',
  'testing',
  'note',
  'notes',
  'todo',
  'admin',
  'user',
  'demo',
  'hello',
  'password',
  '1234',
  '12345',
  '123456',
  'qwerty',
  'abc',
  'default',
  'public',
  'private',
  'secret',
  'floating',
  'floatnote',
]);

const SUGGESTION_ADJECTIVES = [
  'amber',
  'brisk',
  'cedar',
  'cloud',
  'cobalt',
  'copper',
  'frost',
  'lunar',
  'maple',
  'misty',
  'olive',
  'quiet',
  'silver',
  'solar',
  'timber',
];

const SUGGESTION_NOUNS = [
  'anchor',
  'beacon',
  'breeze',
  'canvas',
  'compass',
  'falcon',
  'harbor',
  'lantern',
  'meadow',
  'notebook',
  'pebble',
  'pocket',
  'river',
  'sketch',
  'summit',
];

/**
 * Normalize a user-entered keyword for deterministic space matching.
 */
export function normalizeKeyword(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Validate a keyword string before opening or syncing a keyword space.
 */
export function validateKeyword(raw: string): {
  ok: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeKeyword(raw);

  if (normalized.length < KEYWORD_MIN_LENGTH) {
    return {
      ok: false,
      normalized,
      error: `Keyword must be at least ${KEYWORD_MIN_LENGTH} characters.`,
    };
  }

  if (normalized.length > KEYWORD_MAX_LENGTH) {
    return {
      ok: false,
      normalized,
      error: `Keyword must be ${KEYWORD_MAX_LENGTH} characters or fewer.`,
    };
  }

  return { ok: true, normalized };
}

/**
 * Estimate how hard a keyword is to guess casually.
 */
export function assessKeywordStrength(raw: string): {
  level: 'weak' | 'fair' | 'strong';
  hint: string;
} {
  const normalized = normalizeKeyword(raw);

  if (!normalized) {
    return {
      level: 'weak',
      hint: 'Enter a unique phrase (avoid common single words).',
    };
  }

  if (COMMON_WEAK_KEYWORDS.has(normalized) || normalized.length < 6) {
    return {
      level: 'weak',
      hint: 'Easy to guess. Combine 2-3 words or numbers (e.g. cedar-pocket-48).',
    };
  }

  const hasSeparatorOrDigit = /[\d\-_. ]/.test(normalized);
  if (normalized.length >= 12 && hasSeparatorOrDigit) {
    return {
      level: 'strong',
      hint: 'Good obscurity for everyday notes. Avoid storing sensitive secrets.',
    };
  }

  return {
    level: 'fair',
    hint: 'Moderate. Adding a number or second word makes accidental collisions unlikely.',
  };
}

/**
 * Generate a memorable 3-part keyword suggestion for quick everyday use.
 */
export function generateKeywordSuggestion(): string {
  const adj = SUGGESTION_ADJECTIVES[Math.floor(Math.random() * SUGGESTION_ADJECTIVES.length)];
  const noun = SUGGESTION_NOUNS[Math.floor(Math.random() * SUGGESTION_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}-${noun}-${num}`;
}
