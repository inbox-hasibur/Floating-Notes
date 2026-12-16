'use client';

import { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { applyThemeToWindow, broadcastSyncEvent } from '@/lib/floating';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { useNoteStore } from '@/store/useNoteStore';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { getNoteAccentHex } from '@/lib/noteColors';
import { updateAndSyncNote } from '@/lib/workspaceActions';
import FloatingToolbar from './FloatingToolbar';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Pin,
  Type,
  Sun,
  Moon,
} from 'lucide-react';

interface FloatingPiPContentProps {
  onDock: () => void;
  onUnpin: () => void;
  pipWindow: Window;
}

export default function FloatingPiPContent({
  onDock,
  onUnpin,
  pipWindow,
}: FloatingPiPContentProps) {
  const { notes, activeNoteId, setActiveNoteId } = useNoteStore();
  const activeIndex = notes.findIndex((n) => n.id === activeNoteId);
  const activeNote = activeIndex >= 0 ? notes[activeIndex] : undefined;

  const activeIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedIdRef = useRef<string | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [showToolbar, setShowToolbar] = useState(false);
  const [copied, setCopied] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const mode = theme === 'dark' ? 'dark' : 'light';
    applyThemeToWindow(pipWindow, mode);
  }, [theme, pipWindow]);

  const togglePiPTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    broadcastSyncEvent({ type: 'theme-changed', noteId: '', theme: next });
  };

  useEffect(() => {
    activeIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Write note... (paste image / $LaTeX$ / .md)'),
    content: activeNote?.content || '',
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
      const targetId = activeIdRef.current;
      if (!targetId) return;
      const html = ed.getHTML();
      const current = useNoteStore.getState().notes.find((n) => n.id === targetId);
      if (current && current.content === html) return;
      updateAndSyncNote(targetId, { content: html });
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Live bidirectional sync with main workspace and other floating windows
  useEffect(() => {
    if (!editor || !activeNote) return;
    const isFocusedHere =
      pipWindow.document.hasFocus() &&
      Boolean(pipWindow.document.activeElement?.closest('.ProseMirror'));
    const noteSwitched = activeNote.id !== prevSyncedIdRef.current;
    prevSyncedIdRef.current = activeNote.id;

    if ((noteSwitched || !isFocusedHere) && editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '', { emitUpdate: false });
    }
  }, [activeNote, editor, pipWindow]);

  if (!activeNote) {
    return (
      <div
        className="h-full w-full flex flex-col items-center justify-center p-4 text-center"
        style={{ background: 'var(--bg-card)', color: 'var(--text-muted)' }}
      >
        <p className="text-xs mb-3">No active note selected.</p>
        <button
          onClick={onDock}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          style={{ background: 'var(--text)', color: 'var(--bg)' }}
        >
          Return to App
        </button>
      </div>
    );
  }

  const accentHex = getNoteAccentHex(activeNote.color);

  const cycleNote = (dir: -1 | 1) => {
    if (notes.length <= 1) return;
    const nextIdx = (activeIndex + dir + notes.length) % notes.length;
    setActiveNoteId(notes[nextIdx].id);
  };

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
    const md = htmlToMarkdown(editor?.getHTML() || activeNote.content || '');
    try {
      await pipWindow.navigator.clipboard.writeText(`# ${activeNote.title}\n\n${md}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <div
      className="group h-full w-full flex flex-col overflow-hidden"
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

      <div className="flex-1 overflow-y-auto px-3.5 pt-2.5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            {accentHex && (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: accentHex }}
              />
            )}
            <input
              type="text"
              value={activeNote.title}
              onChange={(e) => updateAndSyncNote(activeNote.id, { title: e.target.value })}
              aria-label="Floating note title"
              placeholder="Untitled"
              className="min-w-0 flex-1 bg-transparent text-[14px] font-bold tracking-tight outline-none truncate"
              style={{ color: 'var(--text)' }}
            />
          </div>

          <div
            className={`flex items-center gap-0.5 shrink-0 transition-opacity duration-150 ${
              showToolbar || copied ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'
            }`}
          >
            {notes.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => cycleNote(-1)}
                  className="p-1 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  title="Previous note"
                >
                  <ChevronLeft size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => cycleNote(1)}
                  className="p-1 rounded hover:opacity-80 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  title="Next note"
                >
                  <ChevronRight size={12} />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onUnpin}
              className="p-1 rounded cursor-pointer transition-colors"
              style={{
                background: 'var(--text)',
                color: 'var(--bg)',
              }}
              title="Always-on-top mode (click to unpin into a normal floating window)"
              aria-label="Unpin always on top"
            >
              <Pin size={12} />
            </button>

            <button
              type="button"
              onClick={() => setShowToolbar((v) => !v)}
              className="p-1 rounded cursor-pointer transition-colors"
              style={{
                background: showToolbar ? 'var(--bg-alt)' : 'transparent',
                color: showToolbar ? 'var(--text)' : 'var(--text-muted)',
                border: showToolbar ? '1px solid var(--border-strong)' : '1px solid transparent',
              }}
              title={showToolbar ? 'Hide formatting toolbar' : 'Show formatting toolbar'}
            >
              <Type size={12} />
            </button>

            <button
              type="button"
              onClick={togglePiPTheme}
              className="p-1 rounded cursor-pointer transition-colors"
              style={{ color: 'var(--text-muted)' }}
              title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun size={12} /> : <Moon size={12} />}
            </button>

            <button
              type="button"
              onClick={handleCopyMd}
              className="p-1 rounded cursor-pointer transition-colors"
              style={{ color: copied ? 'var(--text)' : 'var(--text-muted)' }}
              title="Copy as Markdown"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
            </button>
          </div>
        </div>

        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
