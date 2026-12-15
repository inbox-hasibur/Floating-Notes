'use client';

import { useState, useRef, useEffect, useSyncExternalStore } from 'react';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { useTheme } from 'next-themes';
import { useNoteStore } from '@/store/useNoteStore';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { htmlToMarkdown, htmlToPlainText } from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { getNoteAccentHex } from '@/lib/noteColors';
import {
  isVideoPiPSupported,
  startCanvasPiPSession,
  type CanvasPiPSession,
} from '@/lib/canvasPiP';
import { updateAndSyncNote } from '@/lib/workspaceActions';
import FloatingToolbar from './FloatingToolbar';
import {
  GripHorizontal,
  Minus,
  Maximize2,
  X,
  Type,
  Copy,
  Check,
  PictureInPicture2,
} from 'lucide-react';

function getInitialGeometry() {
  if (typeof window === 'undefined') {
    return { pos: { x: 16, y: 80 }, size: { width: 320, height: 240 } };
  }
  const w = Math.min(340, window.innerWidth - 24);
  const h = Math.min(250, Math.round(window.innerHeight * 0.44));
  return {
    size: { width: w, height: h },
    pos: {
      x: Math.max(12, window.innerWidth - w - 20),
      y: Math.max(64, window.innerHeight - h - 24),
    },
  };
}

function FloatingMiniPadInner() {
  const { notes, activeNoteId, setMobileFloatingOpen } = useNoteStore();
  const { resolvedTheme } = useTheme();
  const activeNote = notes.find((n) => n.id === activeNoteId);

  const [collapsed, setCollapsed] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false);
  const [copied, setCopied] = useState(false);
  const [videoPipActive, setVideoPipActive] = useState(false);
  const [pos, setPos] = useState(() => getInitialGeometry().pos);
  const [size, setSize] = useState(() => getInitialGeometry().size);

  const videoPipSupported = useSyncExternalStore(
    () => () => {},
    () => isVideoPiPSupported(),
    () => false
  );

  const dragState = useRef({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const resizeState = useRef({
    active: false,
    startX: 0,
    startY: 0,
    origW: 0,
    origH: 0,
  });
  const activeIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedIdRef = useRef<string | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const padWrapperRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const canvasPipRef = useRef<CanvasPiPSession | null>(null);

  useEffect(() => {
    activeIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions('Write note... (paste image / $LaTeX$)', [1, 2]),
    content: activeNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-[13px] leading-relaxed min-h-[100px]',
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

  // Live bidirectional sync + live redraw of mobile Canvas-to-Video PiP when active
  useEffect(() => {
    if (!editor || !activeNote) return;
    const isFocusedInsidePad = Boolean(
      padWrapperRef.current?.contains(document.activeElement)
    );
    const noteSwitched = activeNote.id !== prevSyncedIdRef.current;
    prevSyncedIdRef.current = activeNote.id;

    if ((noteSwitched || !isFocusedInsidePad) && editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '', { emitUpdate: false });
    }

    if (canvasPipRef.current) {
      canvasPipRef.current.update(
        activeNote.title,
        htmlToPlainText(activeNote.content || ''),
        getNoteAccentHex(activeNote.color),
        resolvedTheme !== 'light'
      );
    }
  }, [activeNote, editor, resolvedTheme]);

  useEffect(() => {
    return () => {
      if (canvasPipRef.current) {
        void canvasPipRef.current.close();
        canvasPipRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (dragState.current.active) {
        const dx = e.clientX - dragState.current.startX;
        const dy = e.clientY - dragState.current.startY;
        const maxX = Math.max(8, window.innerWidth - size.width - 8);
        const maxY = Math.max(8, window.innerHeight - 40);
        setPos({
          x: Math.min(maxX, Math.max(8, dragState.current.origX + dx)),
          y: Math.min(maxY, Math.max(8, dragState.current.origY + dy)),
        });
      }
      if (resizeState.current.active) {
        const dx = e.clientX - resizeState.current.startX;
        const dy = e.clientY - resizeState.current.startY;
        const maxW = window.innerWidth - pos.x - 8;
        const maxH = window.innerHeight - pos.y - 8;
        setSize({
          width: Math.min(maxW, Math.max(220, resizeState.current.origW + dx)),
          height: Math.min(maxH, Math.max(140, resizeState.current.origH + dy)),
        });
      }
    };

    const onPointerUp = () => {
      dragState.current.active = false;
      resizeState.current.active = false;
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [pos.x, pos.y, size.width]);

  if (!activeNote) return null;

  const accentHex = getNoteAccentHex(activeNote.color);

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
      await navigator.clipboard.writeText(`# ${activeNote.title}\n\n${md}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const handleToggleMobilePip = async () => {
    if (canvasPipRef.current) {
      await canvasPipRef.current.close();
      canvasPipRef.current = null;
      setVideoPipActive(false);
      return;
    }
    const session = await startCanvasPiPSession(
      activeNote.title,
      htmlToPlainText(activeNote.content || ''),
      getNoteAccentHex(activeNote.color),
      resolvedTheme !== 'light',
      () => {
        canvasPipRef.current = null;
        setVideoPipActive(false);
      }
    );
    if (session) {
      canvasPipRef.current = session;
      setVideoPipActive(true);
    }
  };

  return (
    <div
      ref={padWrapperRef}
      className="fixed z-50 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      style={{
        left: pos.x,
        top: pos.y,
        width: collapsed ? Math.min(size.width, 230) : size.width,
        height: collapsed ? 34 : size.height,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 20px 50px var(--popup-shadow)',
      }}
    >
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImagePick}
        className="hidden"
      />

      {/* Drag Header for in-viewport mobile/fallback floating */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input')) return;
          dragState.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className="flex items-center justify-between gap-1.5 px-2.5 h-[34px] border-b touch-none select-none cursor-grab active:cursor-grabbing shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <GripHorizontal size={13} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          {accentHex && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: accentHex }} />}
          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => updateAndSyncNote(activeNote.id, { title: e.target.value })}
            aria-label="Floating card title"
            className="min-w-0 flex-1 bg-transparent text-[11.5px] font-semibold outline-none truncate"
            style={{ color: 'var(--text)' }}
          />
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {!collapsed && (
            <>
              {videoPipSupported && (
                <button
                  type="button"
                  onClick={handleToggleMobilePip}
                  className="p-1 rounded cursor-pointer"
                  style={{
                    background: videoPipActive ? 'var(--text)' : 'transparent',
                    color: videoPipActive ? 'var(--bg)' : 'var(--text-muted)',
                  }}
                  title="Pin read-only note over other mobile apps (Video PiP)"
                  aria-label="Pin over other apps"
                >
                  <PictureInPicture2 size={11.5} />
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
                title="Toggle formatting toolbar"
              >
                <Type size={11.5} />
              </button>
              <button
                type="button"
                onClick={handleCopyMd}
                className="p-1 rounded cursor-pointer"
                style={{ color: copied ? 'var(--text)' : 'var(--text-muted)' }}
                title="Copy as Markdown"
              >
                {copied ? <Check size={11.5} /> : <Copy size={11.5} />}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            title={collapsed ? 'Expand' : 'Minimize'}
          >
            {collapsed ? <Maximize2 size={11.5} /> : <Minus size={11.5} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileFloatingOpen(false)}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            title="Dock note"
          >
            <X size={12} />
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {showToolbar && (
            <FloatingToolbar
              editor={editor}
              onInsertImage={() => imageInputRef.current?.click()}
              onInsertMath={() =>
                editor?.chain().focus().insertContent({ type: 'blockMath', attrs: { latex: '' } }).run()
              }
            />
          )}

          <div className="flex-1 overflow-y-auto px-3 py-2.5">
            <EditorContent editor={editor} />
          </div>

          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              resizeState.current = {
                active: true,
                startX: e.clientX,
                startY: e.clientY,
                origW: size.width,
                origH: size.height,
              };
            }}
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize touch-none"
            style={{
              borderRight: '2.5px solid var(--text-muted)',
              borderBottom: '2.5px solid var(--text-muted)',
              opacity: 0.4,
            }}
            title="Resize floating card"
          />
        </>
      )}
    </div>
  );
}

export default function FloatingMiniPad() {
  const { mobileFloatingOpen, activeNoteId } = useNoteStore();
  if (!mobileFloatingOpen || !activeNoteId) return null;
  return <FloatingMiniPadInner />;
}
