import crypto from 'crypto';
import type { SerializedCloudNote } from './note-mapper';

export const TEMP_NOTE_TTL_MS = 6 * 60 * 1000; // 6 minutes

export interface TempMemoryNote extends SerializedCloudNote {
  ipHash: string;
  expiresAt: number;
}

const globalForTemp = globalThis as typeof globalThis & {
  __floatnoteTempStore?: Map<string, TempMemoryNote[]>;
};

function getTempMemoryMap(): Map<string, TempMemoryNote[]> {
  if (!globalForTemp.__floatnoteTempStore) {
    globalForTemp.__floatnoteTempStore = new Map();
  }
  return globalForTemp.__floatnoteTempStore;
}

/**
 * Extract and normalize the client IP address from incoming request headers.
 */
export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const candidate = forwarded
    ? forwarded.split(',')[0].trim()
    : request.headers.get('x-real-ip')?.trim() ||
      request.headers.get('cf-connecting-ip')?.trim() ||
      '127.0.0.1';

  const normalized = candidate.replace(/^::ffff:/i, '');
  return normalized === '::1' || !normalized ? '127.0.0.1' : normalized;
}

/**
 * Derive a deterministic SHA-256 hash for an IP address.
 */
export function hashClientIp(ip: string): string {
  return crypto
    .createHash('sha256')
    .update(`floatnote:temp-ip:v1:${ip}`)
    .digest('hex');
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

function purgeExpiredMemory(ipHash: string): TempMemoryNote[] {
  const store = getTempMemoryMap();
  const now = Date.now();
  const active = (store.get(ipHash) || []).filter((n) => n.expiresAt > now);
  if (active.length === 0) {
    store.delete(ipHash);
  } else {
    store.set(ipHash, active);
  }
  return active;
}

export function listMemoryTempNotes(ipHash: string): TempMemoryNote[] {
  return purgeExpiredMemory(ipHash).sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.updatedAt - a.updatedAt;
  });
}

export function createMemoryTempNote(
  ipHash: string,
  input: {
    title?: string;
    content?: string;
    tags?: string[];
    color?: string;
    group?: string;
    sortOrder?: number;
    isPinned?: boolean;
  }
): TempMemoryNote {
  const active = purgeExpiredMemory(ipHash);
  const now = Date.now();
  const note: TempMemoryNote = {
    id: `tmp-${now}-${crypto.randomBytes(4).toString('hex')}`,
    ipHash,
    title: input.title?.trim() || 'Untitled',
    content: input.content || '',
    tags: Array.isArray(input.tags) ? input.tags : [],
    color: input.color || 'default',
    group: typeof input.group === 'string' ? input.group.trim().slice(0, 40) : '',
    sortOrder: typeof input.sortOrder === 'number' && Number.isFinite(input.sortOrder) ? input.sortOrder : 0,
    isPinned: Boolean(input.isPinned),
    updatedAt: now,
    expiresAt: now + TEMP_NOTE_TTL_MS,
  };
  getTempMemoryMap().set(ipHash, [note, ...active]);
  return note;
}

export function updateMemoryTempNote(
  ipHash: string,
  id: string,
  updates: Partial<Pick<TempMemoryNote, 'title' | 'content' | 'tags' | 'color' | 'group' | 'sortOrder' | 'isPinned'>>
): TempMemoryNote | null {
  const active = purgeExpiredMemory(ipHash);
  const idx = active.findIndex((n) => n.id === id);
  if (idx === -1) return null;

  const current = active[idx];
  const updated: TempMemoryNote = {
    ...current,
    ...(typeof updates.title === 'string' ? { title: updates.title.trim() || 'Untitled' } : {}),
    ...(typeof updates.content === 'string' ? { content: updates.content } : {}),
    ...(Array.isArray(updates.tags) ? { tags: updates.tags } : {}),
    ...(typeof updates.color === 'string' ? { color: updates.color } : {}),
    ...(typeof updates.group === 'string' ? { group: updates.group.trim().slice(0, 40) } : {}),
    ...(typeof updates.sortOrder === 'number' && Number.isFinite(updates.sortOrder)
      ? { sortOrder: updates.sortOrder }
      : {}),
    ...(typeof updates.isPinned === 'boolean' ? { isPinned: updates.isPinned } : {}),
    updatedAt: Date.now(),
  };
  active[idx] = updated;
  getTempMemoryMap().set(ipHash, active);
  return updated;
}

export function deleteMemoryTempNote(ipHash: string, id?: string | null): boolean {
  if (!id) {
    getTempMemoryMap().delete(ipHash);
    return true;
  }
  const active = purgeExpiredMemory(ipHash);
  const remaining = active.filter((n) => n.id !== id);
  if (remaining.length === active.length) return false;
  getTempMemoryMap().set(ipHash, remaining);
  return true;
}
