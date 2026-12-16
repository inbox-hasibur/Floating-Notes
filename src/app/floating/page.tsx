'use client';

import { useEffect, useRef, useState, useCallback, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { broadcastSyncEvent, subscribeSyncEvents } from '@/lib/floating';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { createCloudNote, updateCloudNote } from '@/lib/migrate';
import { getNoteAccentHex } from '@/lib/noteColors';
import FloatingToolbar from '@/components/FloatingToolbar';
import { useTheme } from 'next-themes';
import { ArrowLeft, Pin, Plus, Type, Copy, Check, Sun, Moon } from 'lucide-react';

interface StoredNoteItem {
  id: string;
  title?: string;
  content?: string;
  tags?: string[];
  color?: string;
  group?: string;
  sortOrder?: number;
  isPinned?: boolean;
  updatedAt?: number;
}

interface StoredWorkspace {
  state?: {
    notes?: StoredNoteItem[];
    activeNoteId?: string | null;
    workspaceMode?: 'local' | 'keyword' | 'account';
    activeKeyword?: string;
  };
}

function readStoredWorkspace(): StoredWorkspace | null {
  try {
    const raw = localStorage.getItem('floating-notes-storage');
    return raw ? (JSON.parse(raw) as StoredWorkspace) : null;
  } catch {
    return null;
  }
}

export default function FloatingPage() {
  const router = useRouter();
  const noteIdRef = useRef<string | null>(null);
  const lastOptionsKeyRef = useRef('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingCloudSyncRef = useRef<(() => Promise<unknown>) | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isAndroidOverlay = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get('android') === '1',
    () => false
  );

  const isEmbeddedNav = useSyncExternalStore(
    () => () => {},
    () =>
      !isAndroidOverlay &&
      (!window.opener ||
        new URLSearchParams(window.location.search).get('mobile') === '1'),
    () => false
  );

  const [noteTitle, setNoteTitle] = useState('Note');
  const [noteColor, setNoteColor] = useState('default');
  const [noteOptions, setNoteOptions] = useState<Array<{ id: string; title: string }>>([]);
  const [currentIdState, setCurrentIdState] = useState('');
  const [pinHint, setPinHint] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false);
  const [copied, setCopied] = useState(false);
  const { theme, setTheme } = useTheme();

  const toggleFloatingTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    broadcastSyncEvent({ type: 'theme-changed', noteId: '', theme: next });
  };

  const saveContent = useCallback((html: string, nextTitle?: string) => {
    const id = noteIdRef.current;
    if (!id) return;

    const now = Date.now();
    let workspaceMode: 'local' | 'keyword' | 'account' = 'local';
    let activeKeyword = '';

    try {
      const parsed = readStoredWorkspace();
      const state = parsed?.state;
      if (state?.notes) {
        workspaceMode = state.workspaceMode || 'local';
        activeKeyword = state.activeKeyword || '';
        const idx = state.notes.findIndex((n) => n.id === id);
        if (idx !== -1) {
          state.notes[idx].content = html;
          if (typeof nextTitle === 'string') state.notes[idx].title = nextTitle;
          state.notes[idx].updatedAt = now;
          localStorage.setItem('floating-notes-storage', JSON.stringify(parsed));
        }
      }
    } catch {}

    broadcastSyncEvent({
      type: 'note-updated',
      noteId: id,
      content: html,
      title: nextTitle,
      updatedAt: now,
    });

    if (/^[a-f0-9]{24}$/i.test(id) || id.startsWith('tmp-')) {
      const targetMode =
        workspaceMode === 'account' ? 'account' : workspaceMode === 'keyword' ? 'keyword' : 'temp';
      const flushSync = () =>
        updateCloudNote(
          id,
          nextTitle !== undefined ? { content: html, title: nextTitle } : { content: html },
          targetMode,
          activeKeyword
        );
      pendingCloudSyncRef.current = flushSync;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        pendingCloudSyncRef.current = null;
        void flushSync();
      }, 600);
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Write note... (paste image / $LaTeX$ / .md)'),
    content: '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-[13.5px] leading-relaxed min-h-[140px]',
      },
      handlePaste: (_view, event) => handleRichPaste(editorRef.current, event),
      handleDrop: (_view, event) => handleRichDrop(editorRef.current, event),
    },
    onCreate: ({ editor: ed }) => {
      editorRef.current = ed;
    },
    onUpdate: ({ editor: ed }) => {
      if (!noteIdRef.current) return;
      saveContent(ed.getHTML());
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  const syncFromStorage = useCallback(() => {
    const parsed = readStoredWorkspace();
    const list = parsed?.state?.notes || [];
    const optionsKey = list.map((n) => `${n.id}:${n.title || 'Untitled'}`).join('|');
    if (optionsKey !== lastOptionsKeyRef.current) {
      lastOptionsKeyRef.current = optionsKey;
      setNoteOptions(list.map((n) => ({ id: n.id, title: n.title || 'Untitled' })));
    }

    let id = noteIdRef.current;
    if (!id || !list.some((n) => n.id === id)) {
      const fallback = parsed?.state?.activeNoteId || list[0]?.id || '';
      if (fallback) {
        id = fallback;
        noteIdRef.current = fallback;
      }
    }
    if (!id || !editor) return;

    setCurrentIdState((prev) => (prev === id ? prev : id));
    const note = list.find((n) => n.id === id);
    if (!note) return;

    if (note.title) setNoteTitle(note.title);
    if (note.color) setNoteColor(note.color);
    if (typeof note.content === 'string') {
      const isFocusedHere =
        document.hasFocus() && Boolean(document.activeElement?.closest('.ProseMirror'));
      if (!isFocusedHere && editor.getHTML() !== note.content) {
        editor.commands.setContent(note.content, { emitUpdate: false });
      }
    }
  }, [editor]);

  // Notify main workspace when this standalone unpinned popup opens or closes
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('noteId');
    if (!id) return;
    broadcastSyncEvent({ type: 'popup-opened', noteId: id });

    const notifyClose = () => {
      broadcastSyncEvent({ type: 'popup-closed', noteId: id });
    };
    window.addEventListener('beforeunload', notifyClose);
    return () => {
      window.removeEventListener('beforeunload', notifyClose);
      notifyClose();
    };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('noteId');
    noteIdRef.current = id;
    document.title = `${params.get('title') || 'Note'} - FloatingNote`;

    const rafId = requestAnimationFrame(syncFromStorage);
    const poll = setInterval(syncFromStorage, 500);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'floating-notes-storage') syncFromStorage();
    };
    window.addEventListener('storage', onStorage);

    const unsubscribe = subscribeSyncEvents((msg) => {
      if (msg.type === 'close-popup' && (!msg.noteId || msg.noteId === noteIdRef.current)) {
        window.close();
        return;
      }
      if (msg.type === 'note-updated' && msg.noteId === noteIdRef.current) {
        if (typeof msg.title === 'string') setNoteTitle(msg.title);
        const isFocusedHere =
          document.hasFocus() && Boolean(document.activeElement?.closest('.ProseMirror'));
        if (!isFocusedHere && editor && typeof msg.content === 'string' && editor.getHTML() !== msg.content) {
          editor.commands.setContent(msg.content, { emitUpdate: false });
        }
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      clearInterval(poll);
      window.removeEventListener('storage', onStorage);
      unsubscribe();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [editor, syncFromStorage]);

  const accentHex = getNoteAccentHex(noteColor);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;
    try {
      const src = await fileToCompressedDataUrl(file);
      editor.chain().focus().setImage({ src }).run();
    } catch {}
  };

  const handleCopyMd = async () => {
    const md = htmlToMarkdown(editor?.getHTML() || '');
    try {
      await navigator.clipboard.writeText(`# ${noteTitle}\n\n${md}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const handleRequestRepin = () => {
    const id = noteIdRef.current;
    if (!id) return;
    broadcastSyncEvent({ type: 'request-repin', noteId: id });
    setPinHint(true);
    setTimeout(() => setPinHint(false), 3500);
    try {
      window.opener?.focus();
    } catch {}
  };

  const handleSwitchNote = (nextId: string) => {
    if (!nextId || nextId === noteIdRef.current) return;
    const parsed = readStoredWorkspace();
    const nextNote = parsed?.state?.notes?.find((n) => n.id === nextId);
    if (!nextNote) return;

    noteIdRef.current = nextId;
    setCurrentIdState(nextId);
    setNoteTitle(nextNote.title || 'Untitled');
    setNoteColor(nextNote.color || 'default');
    if (editor) {
      editor.commands.setContent(nextNote.content || '', { emitUpdate: false });
    }
    try {
      if (parsed?.state) {
        parsed.state.activeNoteId = nextId;
        localStorage.setItem('floating-notes-storage', JSON.stringify(parsed));
      }
    } catch {}
    broadcastSyncEvent({ type: 'note-switched', noteId: nextId });
  };

  const handleCreateQuickNote = async () => {
    const now = Date.now();
    const parsed = readStoredWorkspace() || { state: { notes: [], workspaceMode: 'local' } };
    const state = parsed.state || { notes: [], workspaceMode: 'local' };
    const localNote: StoredNoteItem = {
      id: `local-${now}-${Math.random().toString(36).slice(2, 6)}`,
      title: 'Untitled',
      content: '',
      tags: [],
      color: 'default',
      group: '',
      sortOrder: 0,
      isPinned: false,
      updatedAt: now,
    };

    const existing = state.notes || [];
    state.notes = [localNote, ...existing];
    state.activeNoteId = localNote.id;
    parsed.state = state;
    try {
      localStorage.setItem('floating-notes-storage', JSON.stringify(parsed));
    } catch {}

    noteIdRef.current = localNote.id;
    setCurrentIdState(localNote.id);
    setNoteTitle('Untitled');
    setNoteColor('default');
    setNoteOptions(state.notes.map((n) => ({ id: n.id, title: n.title || 'Untitled' })));
    editor?.commands.setContent('', { emitUpdate: true });
    editor?.commands.focus();

    const targetMode =
      state.workspaceMode === 'account'
        ? 'account'
        : state.workspaceMode === 'keyword'
          ? 'keyword'
          : 'temp';
    const created = await createCloudNote(
      {
        title: 'Untitled',
        content: '',
        tags: [],
        color: 'default',
        group: '',
        sortOrder: 0,
        isPinned: false,
      },
      targetMode,
      state.activeKeyword
    );
    if (created) {
      try {
        const latest = readStoredWorkspace();
        if (latest?.state?.notes) {
          latest.state.notes = latest.state.notes.map((n) =>
            n.id === localNote.id ? { ...n, id: created.id } : n
          );
          if (latest.state.activeNoteId === localNote.id) {
            latest.state.activeNoteId = created.id;
          }
          localStorage.setItem('floating-notes-storage', JSON.stringify(latest));
        }
      } catch {}
      if (noteIdRef.current === localNote.id) {
        noteIdRef.current = created.id;
        setCurrentIdState(created.id);
      }
    }
  };

  const handleBackToWorkspace = async () => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (pendingCloudSyncRef.current) {
      const flush = pendingCloudSyncRef.current;
      pendingCloudSyncRef.current = null;
      await flush().catch(() => {});
    }
    router.push('/');
  };

  return (
    <div
      className="group h-[100dvh] w-screen flex flex-col overflow-hidden"
      style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      {showToolbar && (
        <FloatingToolbar
          editor={editor}
          onInsertImage={() => imageInputRef.current?.click()}
          onInsertMath={() =>
            editor?.chain().focus().insertContent({ type: 'blockMath', attrs: { latex: '' } }).run()
          }
        />
      )}

      {/* Seamless single-layer canvas without double top bar */}
      <div
        className="flex-1 overflow-y-auto px-3.5"
        style={{
          paddingTop: isEmbeddedNav ? 'max(0.625rem, var(--safe-top))' : '0.625rem',
          paddingBottom: isEmbeddedNav ? 'max(0.75rem, var(--safe-bottom))' : '0.75rem',
        }}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {isEmbeddedNav && (
              <button
                type="button"
                onClick={() => void handleBackToWorkspace()}
                className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer shrink-0"
                style={{
                  background: 'var(--bg-alt)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
                title="Back to full workspace"
                aria-label="Back to workspace"
              >
                <ArrowLeft size={12} />
                <span>Notes</span>
              </button>
            )}
            {accentHex && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: accentHex }} />}
            <input
              type="text"
              value={noteTitle}
              onChange={(e) => {
                const next = e.target.value;
                setNoteTitle(next);
                saveContent(editor?.getHTML() || '', next);
              }}
              aria-label="Popup note title"
              placeholder="Untitled"
              className="min-w-0 flex-1 bg-transparent text-[14px] font-bold tracking-tight outline-none truncate"
              style={{ color: 'var(--text)' }}
            />
          </div>

          <div
            className={`flex items-center gap-0.5 shrink-0 transition-opacity duration-150 ${
              isAndroidOverlay || isEmbeddedNav || showToolbar || copied || pinHint
                ? 'opacity-100'
                : 'opacity-40 group-hover:opacity-100'
            }`}
          >
            {(isAndroidOverlay || isEmbeddedNav) && (
              <>
                {noteOptions.length > 1 && (
                  <select
                    value={currentIdState}
                    onChange={(e) => handleSwitchNote(e.target.value)}
                    aria-label="Switch active note"
                    className="max-w-[92px] px-1.5 py-0.5 rounded text-[11px] font-medium outline-none cursor-pointer truncate"
                    style={{
                      background: 'var(--bg-alt)',
                      color: 'var(--text)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {noteOptions.map((item) => (
                      <option
                        key={item.id}
                        value={item.id}
                        style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
                      >
                        {item.title}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  onClick={() => void handleCreateQuickNote()}
                  className="p-1 rounded cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  title="New note"
                  aria-label="Create new note"
                >
                  <Plus size={12} />
                </button>
              </>
            )}
            {!isAndroidOverlay && !isEmbeddedNav && (
              <button
                type="button"
                onClick={handleRequestRepin}
                className="p-1 rounded cursor-pointer"
                style={{
                  background: pinHint ? 'var(--bg-alt)' : 'transparent',
                  color: pinHint ? 'var(--text)' : 'var(--text-muted)',
                  border: pinHint ? '1px solid var(--border-strong)' : '1px solid transparent',
                }}
                title="Normal floating mode (click to pin Always-on-Top from workspace)"
              >
                <Pin size={12} />
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowToolbar((v) => !v)}
              className="p-1 rounded cursor-pointer"
              style={{
                background: showToolbar ? 'var(--bg-alt)' : 'transparent',
                color: showToolbar ? 'var(--text)' : 'var(--text-muted)',
                border: showToolbar ? '1px solid var(--border-strong)' : '1px solid transparent',
              }}
              title={showToolbar ? 'Hide formatting toolbar' : 'Show formatting toolbar'}
            >
              <Type size={12} />
            </button>
            {!isAndroidOverlay && (
              <button
                type="button"
                onClick={toggleFloatingTheme}
                className="p-1 rounded cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopyMd}
              className="p-1 rounded cursor-pointer"
              style={{ color: copied ? 'var(--text)' : 'var(--text-muted)' }}
              title="Copy as Markdown"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </div>
        </div>

        {pinHint && (
          <div
            className="mb-1.5 px-2 py-1 rounded text-[11px] font-medium"
            style={{
              background: 'var(--bg-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border-strong)',
            }}
          >
            Click &ldquo;Pin on top&rdquo; in the main workspace bar to dock Always-on-Top.
          </div>
        )}

        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
