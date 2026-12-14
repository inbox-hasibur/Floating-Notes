'use client';

import { useState, useRef, useEffect } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Underline from '@tiptap/extension-underline';
import { useNoteStore } from '@/store/useNoteStore';
import { updateAndSyncNote } from '@/lib/workspaceActions';
import { GripHorizontal, Minus, Maximize2, X, Bold, Italic, List } from 'lucide-react';

function getInitialGeometry() {
  if (typeof window === 'undefined') {
    return { pos: { x: 16, y: 80 }, size: { width: 320, height: 260 } };
  }
  const w = Math.min(340, window.innerWidth - 24);
  const h = Math.min(280, Math.round(window.innerHeight * 0.45));
  return {
    size: { width: w, height: h },
    pos: {
      x: Math.max(12, window.innerWidth - w - 16),
      y: Math.max(64, window.innerHeight - h - 24),
    },
  };
}

function FloatingMiniPadInner() {
  const { notes, activeNoteId, setMobileFloatingOpen } = useNoteStore();
  const activeNote = notes.find((n) => n.id === activeNoteId);

  const [collapsed, setCollapsed] = useState(false);
  const [pos, setPos] = useState(() => getInitialGeometry().pos);
  const [size, setSize] = useState(() => getInitialGeometry().size);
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
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeIdRef = useRef<string | null>(activeNoteId);

  useEffect(() => {
    activeIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2] } }),
      Placeholder.configure({ placeholder: 'Quick floating note...' }),
      Underline,
    ],
    content: activeNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none text-xs leading-relaxed min-h-[100px]',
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

  useEffect(() => {
    if (!editor || !activeNote) return;
    if (editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '');
    }
  }, [activeNote, editor]);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (dragState.current.active) {
        const dx = e.clientX - dragState.current.startX;
        const dy = e.clientY - dragState.current.startY;
        const maxX = Math.max(8, window.innerWidth - size.width - 8);
        const maxY = Math.max(8, window.innerHeight - 48);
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
          width: Math.min(maxW, Math.max(240, resizeState.current.origW + dx)),
          height: Math.min(maxH, Math.max(160, resizeState.current.origH + dy)),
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

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  if (!activeNote) return null;

  return (
    <div
      className="fixed z-50 rounded-xl shadow-2xl flex flex-col overflow-hidden"
      style={{
        left: pos.x,
        top: pos.y,
        width: collapsed ? Math.min(size.width, 240) : size.width,
        height: collapsed ? 42 : size.height,
        background: 'var(--bg-card)',
        border: '1px solid var(--border-strong)',
        boxShadow: '0 18px 48px var(--popup-shadow)',
      }}
    >
      {/* Drag Header */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragState.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: pos.x,
            origY: pos.y,
          };
        }}
        className="flex items-center justify-between gap-2 px-2.5 h-[42px] border-b touch-none select-none cursor-grab active:cursor-grabbing shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <GripHorizontal size={14} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
          <span className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
            {activeNote.title || 'Untitled Note'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            title={collapsed ? 'Expand' : 'Minimize'}
          >
            {collapsed ? <Maximize2 size={13} /> : <Minus size={13} />}
          </button>
          <button
            type="button"
            onClick={() => setMobileFloatingOpen(false)}
            className="p-1 rounded hover:opacity-80 cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            title="Dock note"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {!collapsed && (
        <>
          {editor && (
            <div
              className="flex items-center gap-1 px-2 py-1 border-b shrink-0"
              style={{ background: 'var(--toolbar-bg)', borderColor: 'var(--border)' }}
            >
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className="p-1 rounded cursor-pointer"
                style={{
                  background: editor.isActive('bold') ? 'var(--accent)' : 'transparent',
                  color: editor.isActive('bold') ? '#ffffff' : 'var(--toolbar-btn)',
                }}
              >
                <Bold size={12} />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className="p-1 rounded cursor-pointer"
                style={{
                  background: editor.isActive('italic') ? 'var(--accent)' : 'transparent',
                  color: editor.isActive('italic') ? '#ffffff' : 'var(--toolbar-btn)',
                }}
              >
                <Italic size={12} />
              </button>
              <button
                type="button"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className="p-1 rounded cursor-pointer"
                style={{
                  background: editor.isActive('bulletList') ? 'var(--accent)' : 'transparent',
                  color: editor.isActive('bulletList') ? '#ffffff' : 'var(--toolbar-btn)',
                }}
              >
                <List size={12} />
              </button>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-3 py-2.5">
            <EditorContent editor={editor} />
          </div>

          {/* Corner Resize Handle */}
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
              opacity: 0.45,
            }}
            title="Resize floating note"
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
