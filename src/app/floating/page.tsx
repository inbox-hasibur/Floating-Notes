'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { broadcastSyncEvent, subscribeSyncEvents } from '@/lib/floating';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { updateCloudNote } from '@/lib/migrate';
import { getNoteAccentHex } from '@/lib/noteColors';
import FloatingToolbar from '@/components/FloatingToolbar';
import { GripHorizontal, Pin, Type, Copy, Check, X } from 'lucide-react';

interface StoredNoteItem {
  id: string;
  title?: string;
  content?: string;
  color?: string;
  updatedAt?: number;
}

interface StoredWorkspace {
  state?: {
    notes?: StoredNoteItem[];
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
  const noteIdRef = useRef<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pinRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const initialNoteId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('noteId') || ''
      : '';
  const initialStored = initialNoteId ? readStoredWorkspace() : null;
  const initialNote = initialStored?.state?.notes?.find((n) => n.id === initialNoteId);

  const [noteTitle, setNoteTitle] = useState(() => initialNote?.title || 'Note');
  const [noteColor, setNoteColor] = useState(() => initialNote?.color || 'default');
  const [isPinned, setIsPinned] = useState(true);
  const [showToolbar, setShowToolbar] = useState(false);
  const [copied, setCopied] = useState(false);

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
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        void updateCloudNote(
          id,
          nextTitle !== undefined ? { content: html, title: nextTitle } : { content: html },
          targetMode,
          activeKeyword
        );
      }, 600);
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Write note... (paste image / $LaTeX$ / .md)', [1, 2]),
    content: initialNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-[13.5px] leading-relaxed min-h-[120px]',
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
    const id = noteIdRef.current;
    if (!id || !editor) return;
    const parsed = readStoredWorkspace();
    const note = parsed?.state?.notes?.find((n) => n.id === id);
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

  useEffect(() => {
    if (!isPinned) {
      if (pinRef.current) clearInterval(pinRef.current);
      pinRef.current = null;
      return;
    }

    pinRef.current = setInterval(() => {
      try {
        if (!window.closed && document.visibilityState === 'visible') {
          window.focus();
        }
      } catch {}
    }, 600);

    return () => {
      if (pinRef.current) clearInterval(pinRef.current);
    };
  }, [isPinned]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('noteId');
    noteIdRef.current = id;
    document.title = `${params.get('title') || 'Note'} - FloatNote`;

    const poll = setInterval(syncFromStorage, 500);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'floating-notes-storage') syncFromStorage();
    };
    window.addEventListener('storage', onStorage);

    const unsubscribe = subscribeSyncEvents((msg) => {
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
      clearInterval(poll);
      window.removeEventListener('storage', onStorage);
      unsubscribe();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [editor, syncFromStorage]);

  const accentHex = getNoteAccentHex(noteColor) || 'var(--accent)';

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

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      <div
        className="flex items-center justify-between gap-1.5 px-2.5 h-[34px] border-b shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <GripHorizontal size={13} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: accentHex }} />
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => {
              const next = e.target.value;
              setNoteTitle(next);
              saveContent(editor?.getHTML() || '', next);
            }}
            aria-label="Popup note title"
            className="min-w-0 flex-1 bg-transparent text-[11.5px] font-semibold outline-none truncate"
            style={{ color: 'var(--text)' }}
          />
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setIsPinned((p) => !p)}
            className="p-1 rounded cursor-pointer"
            style={{
              background: isPinned ? 'var(--accent-soft)' : 'transparent',
              color: isPinned ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={isPinned ? 'Unpin focus mode' : 'Pin window focus'}
          >
            <Pin size={11.5} />
          </button>
          <button
            type="button"
            onClick={() => setShowToolbar((v) => !v)}
            className="p-1 rounded cursor-pointer"
            style={{
              background: showToolbar ? 'var(--accent-soft)' : 'transparent',
              color: showToolbar ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={showToolbar ? 'Hide formatting toolbar' : 'Show formatting toolbar'}
          >
            <Type size={11.5} />
          </button>
          <button
            type="button"
            onClick={handleCopyMd}
            className="p-1 rounded cursor-pointer"
            style={{ color: copied ? 'var(--success)' : 'var(--text-muted)' }}
            title="Copy as Markdown"
          >
            {copied ? <Check size={11.5} /> : <Copy size={11.5} />}
          </button>
          <button
            type="button"
            onClick={() => window.close()}
            className="p-1 rounded hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title="Close floating window"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {showToolbar && (
        <FloatingToolbar
          editor={editor}
          onInsertImage={() => imageInputRef.current?.click()}
          onInsertMath={() =>
            editor?.chain().focus().insertContent({ type: 'blockMath', attrs: { latex: '' } }).run()
          }
        />
      )}

      <div className="flex-1 overflow-y-auto px-3 py-2">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
