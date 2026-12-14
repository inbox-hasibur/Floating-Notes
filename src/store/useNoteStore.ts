import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type NoteColor = 'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet';
export type WorkspaceMode = 'local' | 'temp' | 'keyword' | 'account';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  color: NoteColor;
  isPinned: boolean;
  updatedAt: number;
  expiresAt?: number | null;
}

interface NoteState {
  notes: Note[];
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

export const useNoteStore = create<NoteState>()(
  persist(
    (set, get) => ({
      notes: [],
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
        set({
          notes,
          activeNoteId: activeExists ? currentActive : notes[0]?.id ?? null,
        });
      },

      addNote: (initial) => {
        const now = Date.now();
        const newNote: Note = {
          id: initial?.id || `local-${now}-${Math.random().toString(36).slice(2, 6)}`,
          title: initial?.title || 'Untitled Note',
          content: initial?.content || '',
          tags: initial?.tags || [],
          color: initial?.color || 'default',
          isPinned: Boolean(initial?.isPinned),
          updatedAt: initial?.updatedAt || now,
          ...(initial?.expiresAt ? { expiresAt: initial.expiresAt } : {}),
        };
        set((state) => ({
          notes: [newNote, ...state.notes],
          activeNoteId: newNote.id,
        }));
        return newNote;
      },

      replaceNote: (tempId, serverNote) => {
        set((state) => {
          const exists = state.notes.some((n) => n.id === tempId);
          if (!exists) return state;
          return {
            notes: state.notes.map((n) =>
              n.id === tempId
                ? {
                    ...serverNote,
                    title: n.updatedAt > serverNote.updatedAt ? n.title : serverNote.title,
                    content: n.updatedAt > serverNote.updatedAt ? n.content : serverNote.content,
                  }
                : n
            ),
            activeNoteId: state.activeNoteId === tempId ? serverNote.id : state.activeNoteId,
          };
        });
      },

      updateNote: (id, updates) => {
        set((state) => ({
          notes: state.notes.map((note) =>
            note.id === id
              ? { ...note, ...updates, updatedAt: Date.now() }
              : note
          ),
        }));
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
        activeNoteId: state.activeNoteId,
        searchQuery: state.searchQuery,
        workspaceMode: state.workspaceMode,
        activeKeyword: state.activeKeyword,
      }),
    }
  )
);
