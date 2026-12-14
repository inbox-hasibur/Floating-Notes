'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { broadcastSyncEvent, subscribeSyncEvents } from '@/lib/floating';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown, htmlToPlainText } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { updateCloudNote } from '@/lib/migrate';
import { getNoteAccentHex } from '@/lib/noteColors';
import FloatingToolbar from '@/components/FloatingToolbar';
import TempCountdown from '@/components/TempCountdown';
import { Pin, SlidersHorizontal, Copy, Check, X } from 'lucide-react';

interface StoredNoteItem {
  id: string;
  title?: string;
  content?: string;
  color?: string;
  updatedAt?: number;
  expiresAt?: number | null;
}

interface StoredWorkspace {
  state?: {
    notes?: StoredNoteItem[];
    workspaceMode?: 'local' | 'temp' | 'keyword' | 'account';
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
  const [expiresAt, setExpiresAt] = useState<number | null>(() => initialNote?.expiresAt || null);
  const [isPinned, setIsPinned] = useState(true);
  const [showToolbar, setShowToolbar] = useState(true);
  const [copied, setCopied] = useState(false);
  const [wordCount, setWordCount] = useState(() => {
    const txt = htmlToPlainText(initialNote?.content || '');
    return txt ? txt.split(/\s+/).filter(Boolean).length : 0;
  });

  const saveContent = useCallback((html: string, nextTitle?: string) => {
    const id = noteIdRef.current;
    if (!id) return;

    const now = Date.now();
    let workspaceMode: 'local' | 'temp' | 'keyword' | 'account' = 'local';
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

    if (
      (/^[a-f0-9]{24}$/i.test(id) || id.startsWith('tmp-')) &&
      (workspaceMode === 'account' || workspaceMode === 'keyword' || workspaceMode === 'temp')
    ) {
      void updateCloudNote(
        id,
        nextTitle !== undefined ? { content: html, title: nextTitle } : { content: html },
        workspaceMode,
        activeKeyword
      );
    }
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Write floating note (paste image / $LaTeX$ / .md)...', [1, 2]),
    content: initialNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-[13.5px] leading-relaxed min-h-[110px]',
      },
      handlePaste: (_view, event) => handleRichPaste(editorRef.current, event),
      handleDrop: (_view, event) => handleRichDrop(editorRef.current, event),
    },
    onCreate: ({ editor: ed }) => {
      editorRef.current = ed;
    },
    onUpdate: ({ editor: ed }) => {
      if (!noteIdRef.current) return;
      const html = ed.getHTML();
      const txt = htmlToPlainText(html);
      setWordCount(txt ? txt.split(/\s+/).filter(Boolean).length : 0);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        saveContent(html);
      }, 400);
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
    setExpiresAt(note.expiresAt || null);
    if (typeof note.content === 'string') {
      const isFocused = document.activeElement?.closest('.ProseMirror');
      if (!isFocused && editor.getHTML() !== note.content) {
        editor.commands.setContent(note.content);
        const txt = htmlToPlainText(note.content);
        setWordCount(txt ? txt.split(/\s+/).filter(Boolean).length : 0);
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

    const poll = setInterval(syncFromStorage, 800);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'floating-notes-storage') syncFromStorage();
    };
    window.addEventListener('storage', onStorage);

    const unsubscribe = subscribeSyncEvents((msg) => {
      if (msg.type === 'note-updated' && msg.noteId === noteIdRef.current) {
        if (typeof msg.title === 'string') setNoteTitle(msg.title);
        const isFocused = document.activeElement?.closest('.ProseMirror');
        if (!isFocused && editor && typeof msg.content === 'string' && editor.getHTML() !== msg.content) {
          editor.commands.setContent(msg.content);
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
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* Top Accent Strip */}
      <div className="h-[2.5px] w-full shrink-0" style={{ background: accentHex }} />

      {/* Header */}
      <div
        className="flex items-center justify-between gap-2 px-2.5 h-[38px] border-b shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setIsPinned((p) => !p)}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold cursor-pointer shrink-0"
            style={{
              background: isPinned
                ? 'color-mix(in srgb, var(--success) 16%, transparent)'
                : 'var(--bg-alt)',
              color: isPinned ? 'var(--success)' : 'var(--text-muted)',
            }}
            title={isPinned ? 'Unpin focus mode' : 'Pin window focus'}
          >
            <Pin size={9} />
            {isPinned ? 'PINNED' : 'PIN'}
          </button>
          <input
            type="text"
            value={noteTitle}
            onChange={(e) => {
              const next = e.target.value;
              setNoteTitle(next);
              saveContent(editor?.getHTML() || '', next);
            }}
            aria-label="Popup note title"
            className="min-w-0 flex-1 bg-transparent text-xs font-semibold outline-none truncate"
            style={{ color: 'var(--text)' }}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowToolbar((v) => !v)}
            className="p-1 rounded-md cursor-pointer"
            style={{
              background: showToolbar ? 'var(--accent-soft)' : 'transparent',
              color: showToolbar ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={showToolbar ? 'Hide formatting bar' : 'Show formatting bar'}
          >
            <SlidersHorizontal size={12} />
          </button>
          <button
            type="button"
            onClick={handleCopyMd}
            className="p-1 rounded-md cursor-pointer"
            style={{ color: copied ? 'var(--success)' : 'var(--text-muted)' }}
            title="Copy as Markdown"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
          </button>
          <button
            type="button"
            onClick={() => window.close()}
            className="p-1 rounded hover:opacity-80 cursor-pointer shrink-0"
            style={{ color: 'var(--text-muted)' }}
            title="Close floating window"
          >
            <X size={14} />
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

      <div className="flex-1 overflow-y-auto px-3.5 py-2.5">
        <EditorContent editor={editor} />
      </div>

      <div
        className="flex items-center justify-between px-3 py-1 border-t text-[10px] shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        <span>{wordCount} word{wordCount !== 1 ? 's' : ''}</span>
        {expiresAt ? <TempCountdown expiresAt={expiresAt} compact /> : <span>Synced</span>}
      </div>
    </div>
  );
}
