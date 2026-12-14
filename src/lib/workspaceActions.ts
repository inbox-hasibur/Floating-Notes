import { isSyncedCloudId, Note, useNoteStore } from '@/store/useNoteStore';
import {
  clearAllTempNotes,
  clearKeywordSession,
  CloudMode,
  createCloudNote,
  deleteCloudNoteByMode,
  enterKeywordSession,
  fetchWorkspaceNotes,
  pushLocalNotesToWorkspace,
  updateCloudNote,
} from './migrate';

const syncTimers = new Map<string, ReturnType<typeof setTimeout>>();

function getCloudTarget(): { mode: CloudMode; keyword?: string } | null {
  const { workspaceMode, activeKeyword } = useNoteStore.getState();
  if (workspaceMode === 'account') return { mode: 'account' };
  if (workspaceMode === 'temp') return { mode: 'temp' };
  if (workspaceMode === 'keyword' && activeKeyword) {
    return { mode: 'keyword', keyword: activeKeyword };
  }
  return null;
}

/**
 * Create a note immediately in Zustand and persist it to the active cloud/temp mode.
 */
export async function createAndSyncNote(initial?: Partial<Note>): Promise<Note> {
  const store = useNoteStore.getState();
  const created = store.addNote(initial);
  const target = getCloudTarget();
  if (!target) return created;

  store.setSyncStatus('syncing');
  const serverNote = await createCloudNote(
    {
      title: created.title,
      content: created.content,
      tags: created.tags,
      color: created.color,
      isPinned: created.isPinned,
    },
    target.mode,
    target.keyword
  );

  if (serverNote) {
    useNoteStore.getState().replaceNote(created.id, serverNote);
    useNoteStore.getState().setSyncStatus('synced');
    return serverNote;
  }

  useNoteStore.getState().setSyncStatus('error', 'Saved locally (cloud sync failed)');
  return created;
}

/**
 * Update a note locally right away and debounce cloud/temp persistence.
 */
export function updateAndSyncNote(id: string, updates: Partial<Note>, immediate = false): void {
  const store = useNoteStore.getState();
  store.updateNote(id, updates);

  const target = getCloudTarget();
  if (!target) return;

  const existingTimer = syncTimers.get(id);
  if (existingTimer) clearTimeout(existingTimer);

  const flush = async () => {
    syncTimers.delete(id);
    const currentState = useNoteStore.getState();
    const note = currentState.notes.find((n) => n.id === id);
    if (!note) return;

    const currentTarget = getCloudTarget();
    if (!currentTarget) return;

    currentState.setSyncStatus('syncing');

    if (isSyncedCloudId(note.id)) {
      const updated = await updateCloudNote(
        note.id,
        {
          title: note.title,
          content: note.content,
          tags: note.tags,
          color: note.color,
          isPinned: note.isPinned,
        },
        currentTarget.mode,
        currentTarget.keyword
      );
      useNoteStore
        .getState()
        .setSyncStatus(updated ? 'synced' : 'error', updated ? null : 'Cloud update failed');
    } else {
      const serverNote = await createCloudNote(
        {
          title: note.title,
          content: note.content,
          tags: note.tags,
          color: note.color,
          isPinned: note.isPinned,
        },
        currentTarget.mode,
        currentTarget.keyword
      );
      if (serverNote) {
        useNoteStore.getState().replaceNote(note.id, serverNote);
        useNoteStore.getState().setSyncStatus('synced');
      } else {
        useNoteStore.getState().setSyncStatus('error', 'Cloud create failed');
      }
    }
  };

  if (immediate) {
    void flush();
  } else {
    syncTimers.set(id, setTimeout(() => void flush(), 900));
  }
}

/**
 * Delete a note locally and remove it from cloud/temp storage if synced.
 */
export async function deleteAndSyncNote(id: string): Promise<void> {
  const pendingTimer = syncTimers.get(id);
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    syncTimers.delete(id);
  }

  const target = getCloudTarget();
  useNoteStore.getState().deleteNote(id);

  if (!target || !isSyncedCloudId(id)) return;

  useNoteStore.getState().setSyncStatus('syncing');
  const ok = await deleteCloudNoteByMode(id, target.mode, target.keyword);
  useNoteStore
    .getState()
    .setSyncStatus(ok ? 'synced' : 'error', ok ? null : 'Failed to delete note from cloud');
}

/**
 * Open the IP-scoped 6-minute temporary note space (zero keyword, zero password).
 */
export async function connectTempWorkspace(
  mergeLocal = false,
  autoCreateIfEmpty = true
): Promise<{ ok: boolean; error?: string; count?: number }> {
  const store = useNoteStore.getState();
  store.setSyncStatus('syncing');
  await clearKeywordSession();

  const localToMerge =
    mergeLocal && store.workspaceMode === 'local' ? store.notes : [];

  const notesRes =
    localToMerge.length > 0
      ? await pushLocalNotesToWorkspace(localToMerge, 'temp')
      : await fetchWorkspaceNotes('temp');

  if (!notesRes.ok) {
    store.setSyncStatus('error', notesRes.error || 'Failed to open temporary space');
    return { ok: false, error: notesRes.error };
  }

  store.setWorkspace('temp');

  if (notesRes.notes.length === 0 && autoCreateIfEmpty) {
    const first = await createCloudNote(
      {
        title: 'Temporary Note (6 min)',
        content: '',
        tags: ['temp'],
        color: 'amber',
        isPinned: false,
      },
      'temp'
    );
    const list = first ? [first] : [];
    store.setNotes(list, first?.id ?? null);
    store.setSyncStatus(first ? 'synced' : 'error');
    return { ok: true, count: list.length };
  }

  store.setNotes(notesRes.notes);
  store.setSyncStatus('synced');
  return { ok: true, count: notesRes.notes.length };
}

/**
 * Enter a zero-password keyword space, optionally merging local scratchpad notes.
 */
export async function connectKeywordWorkspace(
  keyword: string,
  mergeLocal: boolean
): Promise<{ ok: boolean; error?: string; count?: number }> {
  const store = useNoteStore.getState();
  store.setSyncStatus('syncing');

  const sessionRes = await enterKeywordSession(keyword);
  if (!sessionRes.ok || !sessionRes.keyword) {
    store.setSyncStatus('error', sessionRes.error || 'Failed to open keyword space');
    return { ok: false, error: sessionRes.error };
  }

  const localToMerge =
    mergeLocal && store.workspaceMode === 'local' ? store.notes : [];

  const notesRes =
    localToMerge.length > 0
      ? await pushLocalNotesToWorkspace(localToMerge, 'keyword', sessionRes.keyword)
      : await fetchWorkspaceNotes('keyword', sessionRes.keyword);

  if (!notesRes.ok) {
    store.setSyncStatus('error', notesRes.error || 'Failed to load keyword notes');
    return { ok: false, error: notesRes.error };
  }

  store.setWorkspace('keyword', sessionRes.keyword);
  store.setNotes(notesRes.notes);
  store.setSyncStatus('synced');
  return { ok: true, count: notesRes.notes.length };
}

/**
 * Hydrate an authenticated Email/Google account workspace, optionally merging local notes.
 */
export async function connectAccountWorkspace(
  mergeLocal: boolean
): Promise<{ ok: boolean; error?: string; count?: number }> {
  const store = useNoteStore.getState();
  store.setSyncStatus('syncing');
  await clearKeywordSession();

  const localToMerge =
    mergeLocal && store.workspaceMode === 'local' ? store.notes : [];

  const notesRes =
    localToMerge.length > 0
      ? await pushLocalNotesToWorkspace(localToMerge, 'account')
      : await fetchWorkspaceNotes('account');

  if (!notesRes.ok) {
    store.setSyncStatus('error', notesRes.error || 'Failed to load account notes');
    return { ok: false, error: notesRes.error };
  }

  store.setWorkspace('account');
  store.setNotes(notesRes.notes);
  store.setSyncStatus('synced');
  return { ok: true, count: notesRes.notes.length };
}

/**
 * Purge expired temporary notes in client state if countdown hits 0.
 */
export function pruneExpiredTempNotes(): boolean {
  const state = useNoteStore.getState();
  if (state.workspaceMode !== 'temp') return false;
  const now = Date.now();
  const valid = state.notes.filter((n) => !n.expiresAt || n.expiresAt > now);
  if (valid.length !== state.notes.length) {
    state.setNotes(valid);
    return true;
  }
  return false;
}

/**
 * Wipe all temporary IP notes immediately and return to clean local mode.
 */
export async function wipeTempWorkspace(): Promise<void> {
  await clearAllTempNotes();
  await disconnectToLocalWorkspace(true);
}

/**
 * Disconnect from cloud workspace (temp, keyword, or signed-out account) back to clean local scratchpad.
 */
export async function disconnectToLocalWorkspace(clearVisibleNotes = true): Promise<void> {
  await clearKeywordSession();
  const store = useNoteStore.getState();
  store.setWorkspace('local');
  if (clearVisibleNotes) {
    store.setNotes([], null);
  }
  store.setSyncStatus('idle');
}

/**
 * Manually refresh notes from the currently connected cloud/temp workspace.
 */
export async function refreshActiveCloudWorkspace(): Promise<boolean> {
  const target = getCloudTarget();
  if (!target) return false;

  const store = useNoteStore.getState();
  store.setSyncStatus('syncing');

  const unsyncedLocal = store.notes.filter((n) => !isSyncedCloudId(n.id));
  const res =
    unsyncedLocal.length > 0
      ? await pushLocalNotesToWorkspace(unsyncedLocal, target.mode, target.keyword)
      : await fetchWorkspaceNotes(target.mode, target.keyword);

  if (!res.ok) {
    store.setSyncStatus('error', res.error || 'Cloud refresh failed');
    return false;
  }

  store.setNotes(res.notes);
  store.setSyncStatus('synced');
  return true;
}
