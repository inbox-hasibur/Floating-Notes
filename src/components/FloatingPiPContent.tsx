'use client';

import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { useNoteStore } from '@/store/useNoteStore';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown, htmlToPlainText } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { getNoteAccentHex } from '@/lib/noteColors';
import { updateAndSyncNote } from '@/lib/workspaceActions';
import FloatingToolbar from './FloatingToolbar';
import TempCountdown from './TempCountdown';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Minimize2,
  Pin,
  SlidersHorizontal,
} from 'lucide-react';

interface FloatingPiPContentProps {
  onDock: () => void;
  pipWindow: Window;
}

export default function FloatingPiPContent({ onDock, pipWindow }: FloatingPiPContentProps) {
  const { notes, activeNoteId, syncStatus, setActiveNoteId } = useNoteStore();
  const activeIndex = notes.findIndex((n) => n.id === activeNoteId);
  const activeNote = activeIndex >= 0 ? notes[activeIndex] : undefined;

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedIdRef = useRef<string | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [showToolbar, setShowToolbar] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    activeIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Always-on-top note (paste image / $LaTeX$ / .md)...', [1, 2]),
    content: activeNote?.content || '',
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
      const targetId = activeIdRef.current;
      if (!targetId) return;
      const html = ed.getHTML();
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        updateAndSyncNote(targetId, { content: html });
      }, 350);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Sync external edits or note switching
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
          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
          style={{ background: 'var(--accent)' }}
        >
          Return to App
        </button>
      </div>
    );
  }

  const accentHex = getNoteAccentHex(activeNote.color) || 'var(--accent)';
  const plainText = htmlToPlainText(activeNote.content || '');
  const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;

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
      className="h-full w-full flex flex-col overflow-hidden"
      style={{ background: 'var(--bg)', color: 'var(--text)' }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* 2px Note Color Accent Strip */}
      <div className="h-[2.5px] w-full shrink-0" style={{ background: accentHex }} />

      {/* Sleek FIFA-Widget Header */}
      <div
        className="flex items-center justify-between gap-1.5 px-2.5 h-[38px] border-b shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <span
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9.5px] font-bold tracking-wide shrink-0"
            style={{
              background: 'color-mix(in srgb, var(--success) 16%, transparent)',
              color: 'var(--success)',
            }}
            title="Always-on-Top OS Window"
          >
            <Pin size={9} />
            ON TOP
          </span>

          {notes.length > 1 && (
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => cycleNote(-1)}
                className="p-0.5 rounded hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Previous note"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => cycleNote(1)}
                className="p-0.5 rounded hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Next note"
              >
                <ChevronRight size={13} />
              </button>
            </div>
          )}

          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => updateAndSyncNote(activeNote.id, { title: e.target.value })}
            aria-label="Floating note title"
            className="min-w-0 flex-1 bg-transparent text-xs font-semibold outline-none truncate"
            style={{ color: 'var(--text)' }}
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowToolbar((v) => !v)}
            className="p-1 rounded-md cursor-pointer transition-colors"
            style={{
              background: showToolbar ? 'var(--accent-soft)' : 'transparent',
              color: showToolbar ? 'var(--accent)' : 'var(--text-muted)',
            }}
            title={showToolbar ? 'Minimal reading view (hide toolbar)' : 'Show formatting toolbar'}
          >
            <SlidersHorizontal size={12} />
          </button>

          <button
            type="button"
            onClick={handleCopyMd}
            className="p-1 rounded-md cursor-pointer transition-colors"
            style={{ color: copied ? 'var(--success)' : 'var(--text-muted)' }}
            title="Copy note as Markdown"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
          </button>

          <button
            type="button"
            onClick={onDock}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors shrink-0 cursor-pointer"
            style={{
              background: 'var(--bg-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
            }}
            title="Dock back into main workspace"
          >
            <Minimize2 size={10} />
            Dock
          </button>
        </div>
      </div>

      {/* Collapsible Rich Toolbar */}
      {showToolbar && (
        <FloatingToolbar
          editor={editor}
          onInsertImage={() => imageInputRef.current?.click()}
          onInsertMath={() =>
            editor?.chain().focus().insertContent({ type: 'blockMath', attrs: { latex: '' } }).run()
          }
        />
      )}

      {/* Scrollable Note Canvas */}
      <div className="flex-1 overflow-y-auto px-3.5 py-2.5">
        <EditorContent editor={editor} />
      </div>

      {/* Compact Footer */}
      <div
        className="flex items-center justify-between px-3 py-1 border-t text-[10px] shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        <span>{words} word{words !== 1 ? 's' : ''}</span>
        <div className="flex items-center gap-2">
          {activeNote.expiresAt && <TempCountdown expiresAt={activeNote.expiresAt} compact />}
          <span>
            {syncStatus === 'syncing'
              ? 'Syncing...'
              : syncStatus === 'synced'
                ? 'Synced'
                : 'Auto-saved'}
          </span>
        </div>
      </div>
    </div>
  );
}
