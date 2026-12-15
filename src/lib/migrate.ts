import type { Note, NoteColor } from '@/store/useNoteStore';

export type CloudMode = 'account' | 'keyword' | 'temp';

export interface CloudNote {
  id?: string;
  _id?: string;
  title: string;
  content: string;
  tags: string[];
  color: string;
  group?: string;
  sortOrder?: number;
  isPinned?: boolean;
  updatedAt: number | string;
  expiresAt?: number | string | null;
}

const VALID_COLORS = new Set<NoteColor>(['default', 'blue', 'emerald', 'amber', 'rose', 'violet']);

function normalizeCloudNote(raw: CloudNote): Note {
  const id = raw.id || (raw._id ? String(raw._id) : `cloud-${Date.now()}`);
  const color = VALID_COLORS.has(raw.color as NoteColor) ? (raw.color as NoteColor) : 'default';
  const updatedAt =
    typeof raw.updatedAt === 'number'
      ? raw.updatedAt
      : raw.updatedAt
        ? new Date(raw.updatedAt).getTime()
        : Date.now();
  const expiresAt =
    typeof raw.expiresAt === 'number'
      ? raw.expiresAt
      : raw.expiresAt
        ? new Date(raw.expiresAt).getTime()
        : null;

  return {
    id,
    title: raw.title || 'Untitled',
    content: raw.content || '',
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    color,
    group: typeof raw.group === 'string' ? raw.group.trim() : '',
    sortOrder: typeof raw.sortOrder === 'number' && Number.isFinite(raw.sortOrder) ? raw.sortOrder : 0,
    isPinned: Boolean(raw.isPinned),
    updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now(),
    ...(expiresAt && Number.isFinite(expiresAt) ? { expiresAt } : {}),
  };
}

function getEndpoint(mode: CloudMode): string {
  if (mode === 'keyword') return '/api/keyword/notes';
  if (mode === 'temp') return '/api/temp/notes';
  return '/api/notes';
}

function buildHeaders(mode: CloudMode, keyword?: string, json = false): HeadersInit {
  const headers: Record<string, string> = {};
  if (json) headers['Content-Type'] = 'application/json';
  if (mode === 'keyword' && keyword) {
    headers['x-floatnote-keyword'] = encodeURIComponent(keyword);
  }
  return headers;
}

/**
 * Open/validate a keyword workspace on the server (sets keyword session cookie).
 */
export async function enterKeywordSession(keyword: string): Promise<{
  ok: boolean;
  keyword?: string;
  noteCount?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/keyword/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || 'Could not open keyword workspace.' };
    }
    return {
      ok: true,
      keyword: data.keyword,
      noteCount: data.noteCount ?? 0,
    };
  } catch {
    return { ok: false, error: 'Network error while opening keyword workspace.' };
  }
}

/**
 * Clear the active keyword session cookie.
 */
export async function clearKeywordSession(): Promise<void> {
  try {
    await fetch('/api/keyword/session', { method: 'DELETE' });
  } catch {}
}

/**
 * Fetch all active notes from Account, Keyword, or IP-scoped Temporary space.
 */
export async function fetchWorkspaceNotes(
  mode: CloudMode,
  keyword?: string
): Promise<{ ok: boolean; notes: Note[]; error?: string }> {
  try {
    const res = await fetch(getEndpoint(mode), {
      headers: buildHeaders(mode, keyword),
      cache: 'no-store',
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return { ok: false, notes: [], error: data.error || 'Failed to load cloud notes.' };
    }
    const data = await res.json();
    const notes = Array.isArray(data.notes) ? data.notes.map(normalizeCloudNote) : [];
    return { ok: true, notes };
  } catch {
    return { ok: false, notes: [], error: 'Network error loading cloud notes.' };
  }
}

/**
 * Bulk-push local scratchpad notes into a cloud workspace, then return the full list.
 */
export async function pushLocalNotesToWorkspace(
  localNotes: Note[],
  mode: CloudMode,
  keyword?: string
): Promise<{ ok: boolean; notes: Note[]; error?: string }> {
  try {
    if (localNotes.length > 0) {
      const res = await fetch(getEndpoint(mode), {
        method: 'POST',
        headers: buildHeaders(mode, keyword, true),
        body: JSON.stringify({
          notes: localNotes.map((n) => ({
            title: n.title || 'Untitled',
            content: n.content || '',
            tags: n.tags || [],
            color: n.color || 'default',
            group: n.group || '',
            sortOrder: n.sortOrder ?? 0,
            isPinned: Boolean(n.isPinned),
          })),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return { ok: false, notes: [], error: data.error || 'Failed to sync local notes.' };
      }
    }

    return fetchWorkspaceNotes(mode, keyword);
  } catch {
    return { ok: false, notes: [], error: 'Network error syncing local notes.' };
  }
}

/**
 * Create a single note in the active cloud workspace.
 */
export async function createCloudNote(
  note: Pick<Note, 'title' | 'content' | 'tags' | 'color' | 'group' | 'sortOrder' | 'isPinned'>,
  mode: CloudMode,
  keyword?: string
): Promise<Note | null> {
  try {
    const res = await fetch(getEndpoint(mode), {
      method: 'POST',
      headers: buildHeaders(mode, keyword, true),
      body: JSON.stringify(note),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.note ? normalizeCloudNote(data.note) : null;
  } catch {
    return null;
  }
}

/**
 * Sync updates for an existing cloud note.
 */
export async function updateCloudNote(
  id: string,
  updates: Partial<Pick<Note, 'title' | 'content' | 'tags' | 'color' | 'group' | 'sortOrder' | 'isPinned'>>,
  mode: CloudMode,
  keyword?: string
): Promise<Note | null> {
  try {
    const res = await fetch(getEndpoint(mode), {
      method: 'PUT',
      headers: buildHeaders(mode, keyword, true),
      body: JSON.stringify({ id, ...updates }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.note ? normalizeCloudNote(data.note) : null;
  } catch {
    return null;
  }
}

/**
 * Delete a note from the active cloud workspace.
 */
export async function deleteCloudNoteByMode(
  id: string,
  mode: CloudMode,
  keyword?: string
): Promise<boolean> {
  try {
    const res = await fetch(`${getEndpoint(mode)}?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: buildHeaders(mode, keyword),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Clear all temporary IP notes immediately.
 */
export async function clearAllTempNotes(): Promise<boolean> {
  try {
    const res = await fetch('/api/temp/notes?all=true', { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function migrateLocalToCloud(): Promise<Note[]> {
  const stored = localStorage.getItem('floating-notes-storage');
  if (!stored) return [];

  let localNotes: Note[] = [];
  try {
    const parsed = JSON.parse(stored);
    localNotes = parsed?.state?.notes || [];
  } catch {
    return [];
  }

  const result = await pushLocalNotesToWorkspace(localNotes, 'account');
  return result.notes;
}

export async function fetchCloudNotes(): Promise<Note[]> {
  const result = await fetchWorkspaceNotes('account');
  return result.notes;
}

export async function syncNoteToCloud(note: {
  id: string;
  title: string;
  content: string;
}): Promise<boolean> {
  const updated = await updateCloudNote(note.id, { title: note.title, content: note.content }, 'account');
  return Boolean(updated);
}

export async function deleteCloudNote(id: string): Promise<boolean> {
  return deleteCloudNoteByMode(id, 'account');
}
