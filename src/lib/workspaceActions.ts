import { compareNotesOrder, isSyncedCloudId, Note, useNoteStore } from '@/store/useNoteStore';
import { broadcastSyncEvent } from './floating';
import {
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

function getSyncTarget(): { mode: CloudMode; keyword?: string } {
  const { workspaceMode, activeKeyword } = useNoteStore.getState();
  if (workspaceMode === 'account') return { mode: 'account' };
  if (workspaceMode === 'keyword' && activeKeyword) {
    return { mode: 'keyword', keyword: activeKeyword };
  }
  // Guest / default mode seamlessly backs up notes by IP (~6-min TTL) across reloads & tabs
  return { mode: 'temp' };
}

/**
 * Create a note immediately in Zustand and persist it to the active workspace (or IP temp backup).
 */
export async function createAndSyncNote(initial?: Partial<Note>): Promise<Note> {
  const store = useNoteStore.getState();
  const created = store.addNote(initial);
  const target = getSyncTarget();

  if (target.mode !== 'temp') {
    store.setSyncStatus('syncing');
  }

  const serverNote = await createCloudNote(
    {
      title: created.title,
      content: created.content,
      tags: created.tags,
      color: created.color,
      group: created.group || '',
      sortOrder: created.sortOrder ?? 0,
      isPinned: created.isPinned,
    },
    target.mode,
    target.keyword
  );

  if (serverNote) {
    useNoteStore.getState().replaceNote(created.id, serverNote);
    useNoteStore.getState().setSyncStatus(target.mode === 'temp' ? 'idle' : 'synced');
    return serverNote;
  }

  if (target.mode !== 'temp') {
    useNoteStore.getState().setSyncStatus('error', 'Saved locally (cloud sync failed)');
  }
  return created;
}

/**
 * Update a note in Zustand immediately (zero latency for live floating sync)
 * and debounce remote server persistence.
 */
export function updateAndSyncNote(id: string, updates: Partial<Note>, immediate = false): void {
  const store = useNoteStore.getState();
  store.updateNote(id, updates);

  broadcastSyncEvent({
    type: 'note-updated',
    noteId: id,
    ...(typeof updates.content === 'string' ? { content: updates.content } : {}),
    ...(typeof updates.title === 'string' ? { title: updates.title } : {}),
    updatedAt: Date.now(),
  });

  const existingTimer = syncTimers.get(id);
  if (existingTimer) clearTimeout(existingTimer);

  const flush = async () => {
    syncTimers.delete(id);
    const currentState = useNoteStore.getState();
    const note = currentState.notes.find((n) => n.id === id);
    if (!note) return;

    const currentTarget = getSyncTarget();
    if (currentTarget.mode !== 'temp') {
      currentState.setSyncStatus('syncing');
    }

    if (isSyncedCloudId(note.id)) {
      const updated = await updateCloudNote(
        note.id,
        {
          title: note.title,
          content: note.content,
          tags: note.tags,
          color: note.color,
          group: note.group || '',
          sortOrder: note.sortOrder ?? 0,
          isPinned: note.isPinned,
        },
        currentTarget.mode,
        currentTarget.keyword
      );
      if (updated) {
        useNoteStore.getState().setSyncStatus(currentTarget.mode === 'temp' ? 'idle' : 'synced');
      } else if (currentTarget.mode === 'temp') {
        // Temp server copy expired after 6 min -> recreate silently so edits stay preserved
        const recreated = await createCloudNote(
          {
            title: note.title,
            content: note.content,
            tags: note.tags,
            color: note.color,
            group: note.group || '',
            sortOrder: note.sortOrder ?? 0,
            isPinned: note.isPinned,
          },
          'temp'
        );
        if (recreated) {
          useNoteStore.getState().replaceNote(note.id, recreated);
        }
      } else {
        useNoteStore.getState().setSyncStatus('error', 'Cloud update failed');
      }
    } else {
      const serverNote = await createCloudNote(
        {
          title: note.title,
          content: note.content,
          tags: note.tags,
          color: note.color,
          group: note.group || '',
          sortOrder: note.sortOrder ?? 0,
          isPinned: note.isPinned,
        },
        currentTarget.mode,
        currentTarget.keyword
      );
      if (serverNote) {
        useNoteStore.getState().replaceNote(note.id, serverNote);
        useNoteStore.getState().setSyncStatus(currentTarget.mode === 'temp' ? 'idle' : 'synced');
      } else if (currentTarget.mode !== 'temp') {
        useNoteStore.getState().setSyncStatus('error', 'Cloud create failed');
      }
    }
  };

  if (immediate) {
    void flush();
  } else {
    syncTimers.set(id, setTimeout(() => void flush(), 800));
  }
}

/**
 * Delete a note locally and remove it from remote storage if synced.
 */
export async function deleteAndSyncNote(id: string): Promise<void> {
  const pendingTimer = syncTimers.get(id);
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    syncTimers.delete(id);
  }

  const target = getSyncTarget();
  useNoteStore.getState().deleteNote(id);

  if (!isSyncedCloudId(id)) return;

  if (target.mode !== 'temp') {
    useNoteStore.getState().setSyncStatus('syncing');
  }
  const ok = await deleteCloudNoteByMode(id, target.mode, target.keyword);
  if (target.mode !== 'temp') {
    useNoteStore
      .getState()
      .setSyncStatus(ok ? 'synced' : 'error', ok ? null : 'Failed to delete note from cloud');
  }
}

async function flushGroupOrderBatch(modifiedNotes: Note[]): Promise<void> {
  if (modifiedNotes.length === 0) return;
  const target = getSyncTarget();
  const synced = modifiedNotes.filter((n) => isSyncedCloudId(n.id));
  if (synced.length === 0) return;

  if (target.mode !== 'temp') {
    useNoteStore.getState().setSyncStatus('syncing');
  }

  await Promise.all(
    synced.map((n) =>
      updateCloudNote(
        n.id,
        { group: n.group || '', sortOrder: n.sortOrder ?? 0 },
        target.mode,
        target.keyword
      )
    )
  );

  if (target.mode !== 'temp') {
    useNoteStore.getState().setSyncStatus('synced');
  }
}

export function reorderNoteAndSync(
  draggedId: string,
  targetGroup: string,
  rawTargetIndex: number
): void {
  const changed = useNoteStore.getState().reorderNote(draggedId, targetGroup, rawTargetIndex);
  if (changed.length > 0) {
    void flushGroupOrderBatch(changed);
  }
}

export function renameGroupAndSync(oldName: string, newName: string): void {
  const changed = useNoteStore.getState().renameGroup(oldName, newName);
  if (changed.length > 0) {
    void flushGroupOrderBatch(changed);
  }
}

export function deleteGroupAndSync(name: string): void {
  const changed = useNoteStore.getState().deleteGroup(name);
  if (changed.length > 0) {
    void flushGroupOrderBatch(changed);
  }
}

/**
 * Silently restore/merge IP-scoped temporary notes on page load or new tab when in local guest mode.
 */
export async function hydrateGuestTempWorkspace(): Promise<void> {
  const store = useNoteStore.getState();
  if (store.workspaceMode !== 'local') return;

  const res = await fetchWorkspaceNotes('temp');
  if (!res.ok) return;

  const latestStore = useNoteStore.getState();
  if (latestStore.workspaceMode !== 'local') return;

  const mergedMap = new Map<string, Note>();
  for (const n of latestStore.notes) {
    mergedMap.set(n.id, n);
  }
  for (const srv of res.notes) {
    const existing = mergedMap.get(srv.id);
    if (!existing || srv.updatedAt > existing.updatedAt) {
      mergedMap.set(srv.id, srv);
    }
  }

  const merged = Array.from(mergedMap.values()).sort(compareNotesOrder);
  if (merged.length > 0) {
    latestStore.setNotes(merged);
  }
}

/**
 * Enter a zero-password keyword space, optionally merging local/temp notes.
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
  store.setGroups([]);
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
  store.setGroups([]);
  store.setNotes(notesRes.notes);
  store.setSyncStatus('synced');
  return { ok: true, count: notesRes.notes.length };
}

/**
 * Disconnect from Keyword or Account workspace back to clean local/guest scratchpad.
 */
export async function disconnectToLocalWorkspace(clearVisibleNotes = true): Promise<void> {
  await clearKeywordSession();
  const store = useNoteStore.getState();
  store.setWorkspace('local');
  if (clearVisibleNotes) {
    store.setGroups([]);
    store.setNotes([], null);
  }
  store.setSyncStatus('idle');
}

/**
 * Manually refresh notes from the currently connected cloud workspace.
 */
export async function refreshActiveCloudWorkspace(): Promise<boolean> {
  const target = getSyncTarget();
  if (target.mode === 'temp') {
    await hydrateGuestTempWorkspace();
    return true;
  }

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
