'use client';

import { useEffect, useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { useNoteStore } from '@/store/useNoteStore';
import { updateAndSyncNote } from '@/lib/workspaceActions';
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
  Minimize2,
} from 'lucide-react';

interface FloatingPiPContentProps {
  onDock: () => void;
  pipWindow: Window;
}

export default function FloatingPiPContent({ onDock, pipWindow }: FloatingPiPContentProps) {
  const { notes, activeNoteId, syncStatus } = useNoteStore();
  const activeNote = notes.find((n) => n.id === activeNoteId);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedIdRef = useRef<string | null>(null);

  useEffect(() => {
    activeIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2] } }),
      Placeholder.configure({ placeholder: 'Write always-on-top notes...' }),
      Underline,
    ],
    content: activeNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-sm leading-relaxed min-h-[120px]',
      },
    },
    onUpdate: ({ editor: ed }) => {
      const targetId = activeIdRef.current;
      if (!targetId) return;
      const html = ed.getHTML();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        updateAndSyncNote(targetId, { content: html });
      }, 350);
    },
  });

  // Sync external changes from main window when PiP editor isn't focused or note switches
  useEffect(() => {
    if (!editor || !activeNote) return;
    const isFocused = pipWindow.document.activeElement?.closest('.ProseMirror');
    const noteSwitched = activeNote.id !== prevSyncedIdRef.current;
    prevSyncedIdRef.current = activeNote.id;
    if ((noteSwitched || !isFocused) && editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '');
    }
  }, [activeNote, editor, pipWindow]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (!activeNote) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-4 text-center"
        style={{ background: 'var(--bg)', color: 'var(--text-muted)' }}
      >
        <p className="text-xs mb-3">No active note selected.</p>
        <button
          onClick={onDock}
          className="px-3 py-1.5 rounded-md text-xs font-medium text-white"
          style={{ background: 'var(--accent)' }}
        >
          Return to App
        </button>
      </div>
    );
  }

  const toolBtn = (active: boolean) =>
    `p-1 rounded transition-colors cursor-pointer ${
      active
        ? 'text-white'
        : 'hover:opacity-90'
    }`;

  return (
    <div
      className="h-full w-full flex flex-col overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      {/* Slim Always-On-Top Header */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2 border-b shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
            style={{
              background: 'color-mix(in srgb, var(--success) 16%, transparent)',
              color: 'var(--success)',
            }}
            title="True Always-on-Top Picture-in-Picture Window"
          >
            <Pin size={10} />
            ON TOP
          </span>
          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => updateAndSyncNote(activeNote.id, { title: e.target.value })}
            aria-label="Floating note title"
            className="min-w-0 flex-1 bg-transparent text-xs font-semibold outline-none truncate"
            style={{ color: 'var(--text)' }}
          />
        </div>
        <button
          onClick={onDock}
          className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-medium transition-colors shrink-0 cursor-pointer"
          style={{
            background: 'var(--bg-alt)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
          }}
          title="Dock back to main window"
        >
          <Minimize2 size={11} />
          Dock
        </button>
      </div>

      {/* Compact Formatting Bar */}
      {editor && (
        <div
          className="flex items-center gap-0.5 px-2 py-1 border-b overflow-x-auto no-scrollbar shrink-0"
          style={{ background: 'var(--toolbar-bg)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={toolBtn(editor.isActive('bold'))}
            style={{
              background: editor.isActive('bold') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('bold') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Bold"
          >
            <Bold size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={toolBtn(editor.isActive('italic'))}
            style={{
              background: editor.isActive('italic') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('italic') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Italic"
          >
            <Italic size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={toolBtn(editor.isActive('underline'))}
            style={{
              background: editor.isActive('underline') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('underline') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Underline"
          >
            <UnderlineIcon size={13} />
          </button>
          <span className="w-px h-3.5 mx-1" style={{ background: 'var(--border)' }} />
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={toolBtn(editor.isActive('heading', { level: 1 }))}
            style={{
              background: editor.isActive('heading', { level: 1 }) ? 'var(--accent)' : 'transparent',
              color: editor.isActive('heading', { level: 1 }) ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Heading 1"
          >
            <Heading1 size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={toolBtn(editor.isActive('heading', { level: 2 }))}
            style={{
              background: editor.isActive('heading', { level: 2 }) ? 'var(--accent)' : 'transparent',
              color: editor.isActive('heading', { level: 2 }) ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Heading 2"
          >
            <Heading2 size={13} />
          </button>
          <span className="w-px h-3.5 mx-1" style={{ background: 'var(--border)' }} />
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={toolBtn(editor.isActive('bulletList'))}
            style={{
              background: editor.isActive('bulletList') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('bulletList') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Bullet List"
          >
            <List size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={toolBtn(editor.isActive('orderedList'))}
            style={{
              background: editor.isActive('orderedList') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('orderedList') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Numbered List"
          >
            <ListOrdered size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            className={toolBtn(editor.isActive('blockquote'))}
            style={{
              background: editor.isActive('blockquote') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('blockquote') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Quote"
          >
            <Quote size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={toolBtn(editor.isActive('codeBlock'))}
            style={{
              background: editor.isActive('codeBlock') ? 'var(--accent)' : 'transparent',
              color: editor.isActive('codeBlock') ? '#ffffff' : 'var(--toolbar-btn)',
            }}
            title="Code Block"
          >
            <Code size={13} />
          </button>
          <span className="w-px h-3.5 mx-1" style={{ background: 'var(--border)' }} />
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            className={toolBtn(false)}
            style={{ color: 'var(--toolbar-btn)' }}
            title="Undo"
          >
            <Undo2 size={13} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            className={toolBtn(false)}
            style={{ color: 'var(--toolbar-btn)' }}
            title="Redo"
          >
            <Redo2 size={13} />
          </button>
        </div>
      )}

      {/* Scrollable Editor Surface */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3">
        <EditorContent editor={editor} />
      </div>

      {/* Tiny Footer Status */}
      <div
        className="flex items-center justify-between px-3 py-1 border-t text-[10px] shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        <span>Resize or drag anywhere</span>
        <span>
          {syncStatus === 'syncing'
            ? 'Syncing...'
            : syncStatus === 'synced'
              ? 'Synced'
              : syncStatus === 'error'
                ? 'Local backup'
                : 'Auto-saved'}
        </span>
      </div>
    </div>
  );
}
