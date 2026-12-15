import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type NoteColor = 'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
export type WorkspaceMode = 'local' | 'keyword' | 'account';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  color: NoteColor;
  group?: string;
  sortOrder?: number;
  isPinned: boolean;
  updatedAt: number;
}

export function compareNotesOrder(
  a: Pick<Note, 'sortOrder' | 'updatedAt'>,
  b: Pick<Note, 'sortOrder' | 'updatedAt'>
): number {
  const ao = typeof a.sortOrder === 'number' && Number.isFinite(a.sortOrder) ? a.sortOrder : 0;
  const bo = typeof b.sortOrder === 'number' && Number.isFinite(b.sortOrder) ? b.sortOrder : 0;
  if (ao !== bo) return ao - bo;
  return (b.updatedAt || 0) - (a.updatedAt || 0);
}

interface NoteState {
  notes: Note[];
  groups: string[];
  groupColors: Record<string, NoteColor>;
  collapsedGroups: string[];
  activeNoteId: string | null;
  searchQuery: string;
  workspaceMode: WorkspaceMode;
  activeKeyword: string;

  // Ephemeral UI & sync state (not persisted across hard reloads)
  floatingWindowOpen: boolean;
  mobileFloatingOpen: boolean;
  mobileSidebarOpen: boolean;
  workspaceModalOpen: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;

  setNotes: (notes: Note[], preferredActiveId?: string | null) => void;
  setGroups: (groups: string[]) => void;
  addGroup: (name: string, color?: NoteColor) => string | null;
  setGroupColor: (name: string, color: NoteColor) => void;
  renameGroup: (oldName: string, newName: string) => Note[];
  deleteGroup: (name: string) => Note[];
  toggleGroupCollapsed: (name: string) => void;
  reorderNote: (draggedId: string, targetGroup: string, rawTargetIndex: number) => Note[];
  addNote: (initial?: Partial<Note>) => Note;
  replaceNote: (tempId: string, serverNote: Note) => void;
  updateNote: (id: string, updates: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  setActiveNoteId: (id: string | null) => void;
  setSearchQuery: (query: string) => void;
  setWorkspace: (mode: WorkspaceMode, keyword?: string) => void;
  setFloatingWindowOpen: (open: boolean) => void;
  setMobileFloatingOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setWorkspaceModalOpen: (open: boolean) => void;
  setSyncStatus: (status: SyncStatus, error?: string | null) => void;
}

export function isMongoId(id: string): boolean {
  return /^[a-f0-9]{24}$/i.test(id);
}

export function isSyncedCloudId(id: string): boolean {
  return isMongoId(id) || id.startsWith('tmp-');
}

function mergeDerivedGroups(existing: string[], notes: Note[]): string[] {
  const seen = new Set(existing.map((g) => g.trim()).filter(Boolean));
  for (const n of notes) {
    const g = (n.group || '').trim();
    if (g) seen.add(g);
  }
  return Array.from(seen);
}

export const useNoteStore = create<NoteState>()(
  persist(
    (set, get) => ({
      notes: [],
      groups: [],
      groupColors: {},
      collapsedGroups: [],
      activeNoteId: null,
      searchQuery: '',
      workspaceMode: 'local',
      activeKeyword: '',

      floatingWindowOpen: false,
      mobileFloatingOpen: false,
      mobileSidebarOpen: false,
      workspaceModalOpen: false,
      syncStatus: 'idle',
      syncError: null,

      setNotes: (notes, preferredActiveId) => {
        const currentActive = preferredActiveId !== undefined ? preferredActiveId : get().activeNoteId;
        const activeExists = currentActive && notes.some((n) => n.id === currentActive);
        set((state) => ({
          notes,
          groups: mergeDerivedGroups(state.groups, notes),
          activeNoteId: activeExists ? currentActive : notes[0]?.id ?? null,
        }));
      },

      setGroups: (groups) => set({ groups, groupColors: {}, collapsedGroups: [] }),

      addGroup: (name, color = 'default') => {
        const clean = name.trim().slice(0, 40);
        if (!clean) return null;
        const existing = get().groups;
        const match = existing.find((g) => g.toLowerCase() === clean.toLowerCase());
        if (match) {
          if (color !== 'default') {
            set((state) => ({ groupColors: { ...state.groupColors, [match]: color } }));
          }
          return match;
        }
        set((state) => ({
          groups: [...existing, clean],
          groupColors:
            color && color !== 'default'
              ? { ...state.groupColors, [clean]: color }
              : state.groupColors,
        }));
        return clean;
      },

      setGroupColor: (name, color) => {
        const clean = name.trim();
        if (!clean) return;
        set((state) => ({
          groupColors: { ...state.groupColors, [clean]: color },
        }));
      },

      renameGroup: (oldName, newName) => {
        const cleanOld = oldName.trim();
        const cleanNew = newName.trim().slice(0, 40);
        if (!cleanOld || !cleanNew || cleanOld === cleanNew) return [];
        const existingGroups = get().groups;
        if (existingGroups.some((g) => g.toLowerCase() === cleanNew.toLowerCase() && g !== cleanOld)) {
          return [];
        }

        const modified: Note[] = [];
        const now = Date.now();
        const nextNotes = get().notes.map((n) => {
          if ((n.group || '').trim() === cleanOld) {
            const updated = { ...n, group: cleanNew, updatedAt: now };
            modified.push(updated);
            return updated;
          }
          return n;
        });

        set((state) => {
          const nextColors = { ...state.groupColors };
          if (nextColors[cleanOld]) {
            nextColors[cleanNew] = nextColors[cleanOld];
            delete nextColors[cleanOld];
          }
          return {
            groups: state.groups.map((g) => (g === cleanOld ? cleanNew : g)),
            groupColors: nextColors,
            collapsedGroups: state.collapsedGroups.map((g) => (g === cleanOld ? cleanNew : g)),
            notes: nextNotes,
          };
        });
        return modified;
      },

      deleteGroup: (name) => {
        const clean = name.trim();
        if (!clean) return [];
        const modified: Note[] = [];
        const now = Date.now();
        const existingUngrouped = get()
          .notes.filter((n) => !(n.group || '').trim())
          .sort(compareNotesOrder);
        let nextOrder =
          existingUngrouped.length > 0
            ? Math.max(...existingUngrouped.map((n) => n.sortOrder ?? 0)) + 1
            : 0;

        const movedFromDeleted = get()
          .notes.filter((n) => (n.group || '').trim() === clean)
          .sort(compareNotesOrder);
        const orderMap = new Map<string, number>();
        for (const m of movedFromDeleted) {
          orderMap.set(m.id, nextOrder++);
        }

        const nextNotes = get().notes.map((n) => {
          if (orderMap.has(n.id)) {
            const updated = {
              ...n,
              group: '',
              sortOrder: orderMap.get(n.id)!,
              updatedAt: now,
            };
            modified.push(updated);
            return updated;
          }
          return n;
        });

        set((state) => {
          const nextColors = { ...state.groupColors };
          delete nextColors[clean];
          return {
            groups: state.groups.filter((g) => g !== clean),
            groupColors: nextColors,
            collapsedGroups: state.collapsedGroups.filter((g) => g !== clean),
            notes: nextNotes,
          };
        });
        return modified;
      },

      toggleGroupCollapsed: (name) => {
        set((state) => {
          const isCollapsed = state.collapsedGroups.includes(name);
          return {
            collapsedGroups: isCollapsed
              ? state.collapsedGroups.filter((g) => g !== name)
              : [...state.collapsedGroups, name],
          };
        });
      },

      reorderNote: (draggedId, targetGroup, rawTargetIndex) => {
        const cleanTarget = targetGroup.trim().slice(0, 40);
        const state = get();
        const dragged = state.notes.find((n) => n.id === draggedId);
        if (!dragged) return [];

        const sourceGroup = (dragged.group || '').trim();
        const targetBucketAll = state.notes
          .filter((n) => (n.group || '').trim() === cleanTarget)
          .sort(compareNotesOrder);
        const prevIdxInTarget =
          sourceGroup === cleanTarget ? targetBucketAll.findIndex((n) => n.id === draggedId) : -1;

        const filteredTarget = targetBucketAll.filter((n) => n.id !== draggedId);
        const adjustedIndex =
          prevIdxInTarget !== -1 && prevIdxInTarget < rawTargetIndex
            ? rawTargetIndex - 1
            : rawTargetIndex;
        const insertIdx = Math.max(0, Math.min(adjustedIndex, filteredTarget.length));

        const nextTargetBucket = [...filteredTarget];
        nextTargetBucket.splice(insertIdx, 0, { ...dragged, group: cleanTarget });

        const patchMap = new Map<string, { group: string; sortOrder: number }>();
        nextTargetBucket.forEach((n, idx) => {
          if ((n.group || '').trim() !== cleanTarget || (n.sortOrder ?? 0) !== idx || n.id === draggedId) {
            patchMap.set(n.id, { group: cleanTarget, sortOrder: idx });
          }
        });

        if (sourceGroup !== cleanTarget) {
          const sourceRemaining = state.notes
            .filter((n) => n.id !== draggedId && (n.group || '').trim() === sourceGroup)
            .sort(compareNotesOrder);
          sourceRemaining.forEach((n, idx) => {
            if ((n.sortOrder ?? 0) !== idx) {
              patchMap.set(n.id, { group: sourceGroup, sortOrder: idx });
            }
          });
        }

        const changedNotes: Note[] = [];
        const nextNotes = state.notes.map((n) => {
          const patch = patchMap.get(n.id);
          if (!patch) return n;
          const updated = { ...n, group: patch.group, sortOrder: patch.sortOrder };
          changedNotes.push(updated);
          return updated;
        });

        set((curr) => ({
          notes: nextNotes,
          groups:
            cleanTarget && !curr.groups.includes(cleanTarget)
              ? [...curr.groups, cleanTarget]
              : curr.groups,
        }));

        return changedNotes;
      },

      addNote: (initial) => {
        const now = Date.now();
        const cleanGroup = typeof initial?.group === 'string' ? initial.group.trim().slice(0, 40) : '';
        const existingInBucket = get().notes.filter((n) => (n.group || '').trim() === cleanGroup);
        const minOrder =
          existingInBucket.length > 0
            ? Math.min(...existingInBucket.map((n) => n.sortOrder ?? 0)) - 1
            : 0;

        const newNote: Note = {
          id: initial?.id || `local-${now}-${Math.random().toString(36).slice(2, 6)}`,
          title: initial?.title || 'Untitled Note',
          content: initial?.content || '',
          tags: initial?.tags || [],
          color: initial?.color || 'default',
          group: cleanGroup,
          sortOrder:
            typeof initial?.sortOrder === 'number' && Number.isFinite(initial.sortOrder)
              ? initial.sortOrder
              : minOrder,
          isPinned: Boolean(initial?.isPinned),
          updatedAt: initial?.updatedAt || now,
        };
        set((state) => ({
          notes: [newNote, ...state.notes],
          groups:
            cleanGroup && !state.groups.includes(cleanGroup)
              ? [...state.groups, cleanGroup]
              : state.groups,
          activeNoteId: newNote.id,
        }));
        return newNote;
      },

      replaceNote: (tempId, serverNote) => {
        set((state) => {
          const exists = state.notes.some((n) => n.id === tempId);
          if (!exists) return state;
          const updated = state.notes.map((n) =>
            n.id === tempId
              ? {
                  ...serverNote,
                  title: n.updatedAt > serverNote.updatedAt ? n.title : serverNote.title,
                  content: n.updatedAt > serverNote.updatedAt ? n.content : serverNote.content,
                  group: n.group !== undefined ? n.group : serverNote.group,
                  sortOrder: n.sortOrder !== undefined ? n.sortOrder : serverNote.sortOrder,
                }
              : n
          );
          return {
            notes: updated,
            groups: mergeDerivedGroups(state.groups, updated),
            activeNoteId: state.activeNoteId === tempId ? serverNote.id : state.activeNoteId,
          };
        });
      },

      updateNote: (id, updates) => {
        set((state) => {
          const nextNotes = state.notes.map((note) =>
            note.id === id
              ? { ...note, ...updates, updatedAt: Date.now() }
              : note
          );
          return {
            notes: nextNotes,
            groups: mergeDerivedGroups(state.groups, nextNotes),
          };
        });
      },

      deleteNote: (id) => {
        set((state) => {
          const remaining = state.notes.filter((note) => note.id !== id);
          return {
            notes: remaining,
            activeNoteId: state.activeNoteId === id ? remaining[0]?.id ?? null : state.activeNoteId,
          };
        });
      },

      setActiveNoteId: (id) => set({ activeNoteId: id }),
      setSearchQuery: (query) => set({ searchQuery: query }),
      setWorkspace: (mode, keyword = '') =>
        set({
          workspaceMode: mode,
          activeKeyword: mode === 'keyword' ? keyword : '',
        }),
      setFloatingWindowOpen: (open) => set({ floatingWindowOpen: open }),
      setMobileFloatingOpen: (open) => set({ mobileFloatingOpen: open }),
      setMobileSidebarOpen: (open) => set({ mobileSidebarOpen: open }),
      setWorkspaceModalOpen: (open) => set({ workspaceModalOpen: open }),
      setSyncStatus: (status, error = null) => set({ syncStatus: status, syncError: error }),
    }),
    {
      name: 'floating-notes-storage',
      partialize: (state) => ({
        notes: state.notes,
        groups: state.groups,
        groupColors: state.groupColors,
        collapsedGroups: state.collapsedGroups,
        activeNoteId: state.activeNoteId,
        searchQuery: state.searchQuery,
        workspaceMode: state.workspaceMode,
        activeKeyword: state.activeKeyword,
      }),
    }
  )
);
