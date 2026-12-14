'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { broadcastSyncEvent, subscribeSyncEvents } from '@/lib/floating';
import { updateCloudNote } from '@/lib/migrate';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Code,
  Undo2,
  Redo2,
  Pin,
  X,
} from 'lucide-react';

interface StoredWorkspace {
  state?: {
    notes?: Array<{
      id: string;
      title?: string;
      content?: string;
      updatedAt?: number;
    }>;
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
  const initialNoteId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('noteId') || ''
      : '';
  const initialStored = initialNoteId ? readStoredWorkspace() : null;
  const initialNote = initialStored?.state?.notes?.find((n) => n.id === initialNoteId);

  const [noteTitle, setNoteTitle] = useState(() => initialNote?.title || 'Note');
  const [isPinned, setIsPinned] = useState(true);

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

    // If connected to cloud workspace and using MongoDB ObjectId, sync directly too
    if (/^[a-f0-9]{24}$/i.test(id) && (workspaceMode === 'account' || workspaceMode === 'keyword')) {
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
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2] } }),
      Placeholder.configure({ placeholder: 'Write floating note...' }),
      Underline,
    ],
    content: initialNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-sm leading-relaxed min-h-[100px]',
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (!noteIdRef.current) return;
      const html = ed.getHTML();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        saveContent(html);
      }, 400);
    },
  });

  const syncFromStorage = useCallback(() => {
    const id = noteIdRef.current;
    if (!id || !editor) return;
    const parsed = readStoredWorkspace();
    const note = parsed?.state?.notes?.find((n) => n.id === id);
    if (!note) return;

    if (note.title) setNoteTitle(note.title);
    if (typeof note.content === 'string') {
      const isFocused = document.activeElement?.closest('.ProseMirror');
      if (!isFocused && editor.getHTML() !== note.content) {
        editor.commands.setContent(note.content);
      }
    }
  }, [editor]);

  // Always-on-top focus assist for fallback popup window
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

    syncFromStorage();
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

  return (
    <div
      className="h-screen w-screen flex flex-col overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Title Header */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 border-b shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setIsPinned((p) => !p)}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold cursor-pointer shrink-0"
            style={{
              background: isPinned
                ? 'color-mix(in srgb, var(--success) 16%, transparent)'
                : 'var(--bg-alt)',
              color: isPinned ? 'var(--success)' : 'var(--text-muted)',
            }}
            title={isPinned ? 'Unpin focus mode' : 'Pin window focus'}
          >
            <Pin size={10} />
            {isPinned ? 'PINNED' : 'PIN'}
          </button>
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
            {noteTitle}
          </span>
        </div>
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

      {/* Formatting Toolbar */}
      {editor && (
        <div
          className="flex items-center gap-0.5 px-2 py-1 border-b overflow-x-auto no-scrollbar shrink-0"
          style={{ background: 'var(--toolbar-bg)', borderColor: 'var(--border)' }}
        >
          {[
            { active: editor.isActive('bold'), fn: () => editor.chain().focus().toggleBold().run(), icon: <Bold size={13} />, label: 'Bold' },
            { active: editor.isActive('italic'), fn: () => editor.chain().focus().toggleItalic().run(), icon: <Italic size={13} />, label: 'Italic' },
            { active: editor.isActive('underline'), fn: () => editor.chain().focus().toggleUnderline().run(), icon: <UnderlineIcon size={13} />, label: 'Underline' },
            { active: editor.isActive('heading', { level: 1 }), fn: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), icon: <Heading1 size={13} />, label: 'H1' },
            { active: editor.isActive('heading', { level: 2 }), fn: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), icon: <Heading2 size={13} />, label: 'H2' },
            { active: editor.isActive('bulletList'), fn: () => editor.chain().focus().toggleBulletList().run(), icon: <List size={13} />, label: 'Bullets' },
            { active: editor.isActive('orderedList'), fn: () => editor.chain().focus().toggleOrderedList().run(), icon: <ListOrdered size={13} />, label: 'Numbers' },
            { active: editor.isActive('blockquote'), fn: () => editor.chain().focus().toggleBlockquote().run(), icon: <Quote size={13} />, label: 'Quote' },
            { active: editor.isActive('codeBlock'), fn: () => editor.chain().focus().toggleCodeBlock().run(), icon: <Code size={13} />, label: 'Code' },
            { active: false, fn: () => editor.chain().focus().undo().run(), icon: <Undo2 size={13} />, label: 'Undo' },
            { active: false, fn: () => editor.chain().focus().redo().run(), icon: <Redo2 size={13} />, label: 'Redo' },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.fn}
              title={item.label}
              className="p-1.5 rounded cursor-pointer transition-colors"
              style={{
                background: item.active ? 'var(--accent)' : 'transparent',
                color: item.active ? '#ffffff' : 'var(--toolbar-btn)',
              }}
            >
              {item.icon}
            </button>
          ))}
        </div>
      )}

      {/* Editor Canvas */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
