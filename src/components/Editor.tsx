'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { SITE_DEVELOPER, SITE_WEBSITE } from '@/lib/site';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { useNoteStore } from '@/store/useNoteStore';
import { NOTE_COLORS, getNoteAccentHex } from '@/lib/noteColors';
import {
  exportAsMarkdown,
  exportAsPlainText,
  exportAsHtml,
  htmlToMarkdown,
  htmlToPlainText,
} from '@/lib/exporter';
import { fileToCompressedDataUrl } from '@/lib/imageHelper';
import { markdownToHtml } from '@/lib/markdownHelper';
import {
  createNoteExtensions,
  handleRichDrop,
  handleRichPaste,
} from '@/lib/editorExtensions';
import { subscribeSyncEvents } from '@/lib/floating';
import { createAndSyncNote, reorderNoteAndSync, updateAndSyncNote } from '@/lib/workspaceActions';
import FloatingDock from './FloatingDock';
import FontHeadingControls from './FontHeadingControls';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Quote,
  Code,
  FileText,
  FileCode,
  FileDown,
  Undo2,
  Redo2,
  Menu,
  Folder,
  Palette,
  Plus,
  KeyRound,
  PictureInPicture2,
  ShieldCheck,
  Tag,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  ImagePlus,
  Sigma,
  FileCode2,
  Copy,
  Check,
} from 'lucide-react';

interface EditorToolbarProps {
  editor: TipTapEditor | null;
  markdownMode: boolean;
  onToggleMarkdown: () => void;
  onInsertImageClick: () => void;
  onInsertMathBlock: () => void;
}

function EditorToolbar({
  editor,
  markdownMode,
  onToggleMarkdown,
  onInsertImageClick,
  onInsertMathBlock,
}: EditorToolbarProps) {
  if (!editor) return null;

  const btnStyle = (active: boolean) => ({
    background: active ? 'var(--text)' : 'transparent',
    color: active ? 'var(--bg)' : 'var(--toolbar-btn)',
  });

  const items = [
    { active: editor.isActive('bold'), fn: () => editor.chain().focus().toggleBold().run(), icon: <Bold size={15} />, label: 'Bold (Ctrl+B)' },
    { active: editor.isActive('italic'), fn: () => editor.chain().focus().toggleItalic().run(), icon: <Italic size={15} />, label: 'Italic (Ctrl+I)' },
    { active: editor.isActive('underline'), fn: () => editor.chain().focus().toggleUnderline().run(), icon: <UnderlineIcon size={15} />, label: 'Underline (Ctrl+U)' },
    { divider: true },
    { active: editor.isActive('bulletList'), fn: () => editor.chain().focus().toggleBulletList().run(), icon: <List size={15} />, label: 'Bullet List' },
    { active: editor.isActive('orderedList'), fn: () => editor.chain().focus().toggleOrderedList().run(), icon: <ListOrdered size={15} />, label: 'Ordered List' },
    { divider: true },
    { active: editor.isActive('blockquote'), fn: () => editor.chain().focus().toggleBlockquote().run(), icon: <Quote size={15} />, label: 'Blockquote' },
    { active: editor.isActive('codeBlock'), fn: () => editor.chain().focus().toggleCodeBlock().run(), icon: <Code size={15} />, label: 'Code Block' },
    { divider: true },
    { active: false, fn: onInsertImageClick, icon: <ImagePlus size={15} />, label: 'Insert Image (or Ctrl+V paste)' },
    { active: false, fn: onInsertMathBlock, icon: <Sigma size={15} />, label: 'Insert LaTeX Equation ($...$ or $$...$$)' },
    { divider: true },
    { active: false, fn: () => editor.chain().focus().undo().run(), icon: <Undo2 size={15} />, label: 'Undo' },
    { active: false, fn: () => editor.chain().focus().redo().run(), icon: <Redo2 size={15} />, label: 'Redo' },
  ];

  return (
    <div
      className="flex items-center justify-between gap-2 px-3 sm:px-6 py-1.5 border-b shrink-0"
      style={{ background: 'var(--toolbar-bg)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center gap-0.5 overflow-x-auto no-scrollbar min-w-0">
        {!markdownMode ? (
          <>
            <FontHeadingControls editor={editor} />
            <span
              className="w-px h-4 mx-1.5 shrink-0"
              style={{ background: 'var(--border)' }}
            />
            {items.map((item, idx) =>
              'divider' in item ? (
                <span
                  key={`div-${idx}`}
                  className="w-px h-4 mx-1.5 shrink-0"
                  style={{ background: 'var(--border)' }}
                />
              ) : (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.fn}
                  title={item.label}
                  aria-label={item.label}
                  className="p-2 sm:p-1.5 rounded-md transition-colors cursor-pointer shrink-0"
                  style={btnStyle(item.active)}
                >
                  {item.icon}
                </button>
              )
            )}
          </>
        ) : (
          <span className="text-[11px] font-mono px-1" style={{ color: 'var(--text-muted)' }}>
            Raw Markdown (.md) · Supports $inline$ & $$block$$ LaTeX
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onToggleMarkdown}
        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
        style={
          markdownMode
            ? { background: 'var(--text)', color: 'var(--bg)' }
            : { background: 'var(--bg-alt)', color: 'var(--text-muted)', border: '1px solid var(--border)' }
        }
        title="Toggle Raw Markdown Source / Rich View"
      >
        <FileCode2 size={12} />
        <span>MD</span>
      </button>
    </div>
  );
}

export default function Editor() {
  const {
    notes,
    groups,
    groupColors,
    activeNoteId,
    floatingWindowOpen,
    workspaceMode,
    activeKeyword,
    syncStatus,
    addGroup,
    setMobileSidebarOpen,
    setWorkspaceModalOpen,
  } = useNoteStore();

  const activeNote = notes.find((n) => n.id === activeNoteId);
  const activeNoteIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedNoteIdRef = useRef<string | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const mainEditorWrapRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [groupDraft, setGroupDraft] = useState('');
  const [keywordBannerDismissed, setKeywordBannerDismissed] = useState(false);
  const [markdownMode, setMarkdownMode] = useState(false);
  const [markdownNoteId, setMarkdownNoteId] = useState<string | null>(null);
  const [markdownDraft, setMarkdownDraft] = useState('');
  const [copiedMd, setCopiedMd] = useState(false);

  const isMarkdownActive = Boolean(activeNote && markdownMode && markdownNoteId === activeNote.id);

  useEffect(() => {
    activeNoteIdRef.current = activeNoteId;
  }, [activeNoteId]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createNoteExtensions(
      'Write notes, paste screenshots (Ctrl+V), drop .md files, or type $E=mc^2$ LaTeX...'
    ),
    content: activeNote?.content || '',
    editorProps: {
      attributes: {
        class: 'ProseMirror focus:outline-none max-w-none min-h-[340px] text-[15px]',
      },
      handlePaste: (_view, event) => handleRichPaste(editorRef.current, event),
      handleDrop: (_view, event) => handleRichDrop(editorRef.current, event),
    },
    onCreate: ({ editor: created }) => {
      editorRef.current = created;
    },
    onUpdate: ({ editor: ed }) => {
      const targetId = activeNoteIdRef.current;
      if (!targetId) return;
      const html = ed.getHTML();
      const current = useNoteStore.getState().notes.find((n) => n.id === targetId);
      if (current && current.content === html) return;
      // Update store immediately so floating windows mirror changes live
      updateAndSyncNote(targetId, { content: html });
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Sync note switches and live incoming edits from floating windows (checks real OS window focus!)
  useEffect(() => {
    if (!editor) return;
    if (!activeNote) {
      prevSyncedNoteIdRef.current = null;
      if (editor.getHTML() !== '<p></p>') {
        editor.commands.setContent('', { emitUpdate: false });
      }
      return;
    }

    const noteSwitched = activeNote.id !== prevSyncedNoteIdRef.current;
    prevSyncedNoteIdRef.current = activeNote.id;

    const isActivelyFocusedHere =
      document.hasFocus() && Boolean(mainEditorWrapRef.current?.contains(document.activeElement));

    if ((noteSwitched || !isActivelyFocusedHere) && editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '', { emitUpdate: false });
    }
  }, [activeNote, editor]);

  // Listen to BroadcastChannel & localStorage updates from /floating popup fallback
  useEffect(() => {
    const applyIncoming = (noteId: string, content?: string, title?: string) => {
      if (!noteId) return;
      const store = useNoteStore.getState();
      const patch: Partial<{ content: string; title: string }> = {};
      if (typeof content === 'string') patch.content = content;
      if (typeof title === 'string') patch.title = title;
      if (Object.keys(patch).length > 0) {
        store.updateNote(noteId, patch);
      }
      if (noteId !== activeNoteIdRef.current) return;
      const isActivelyFocusedHere =
        document.hasFocus() && Boolean(mainEditorWrapRef.current?.contains(document.activeElement));
      if (!isActivelyFocusedHere && editor && typeof content === 'string' && editor.getHTML() !== content) {
        editor.commands.setContent(content, { emitUpdate: false });
      }
    };

    const unsubscribe = subscribeSyncEvents((msg) => {
      if (msg.type === 'note-updated') {
        applyIncoming(msg.noteId, msg.content, msg.title);
      }
    });

    let pollTimer: ReturnType<typeof setInterval> | null = null;
    if (floatingWindowOpen) {
      pollTimer = setInterval(() => {
        if (!activeNoteIdRef.current || !editor) return;
        try {
          const raw = localStorage.getItem('floating-notes-storage');
          if (!raw) return;
          const parsed = JSON.parse(raw);
          const storedNote = parsed?.state?.notes?.find(
            (n: { id: string; content?: string; title?: string; updatedAt?: number }) =>
              n.id === activeNoteIdRef.current
          );
          const current = useNoteStore
            .getState()
            .notes.find((n) => n.id === activeNoteIdRef.current);
          if (
            storedNote &&
            current &&
            storedNote.updatedAt > current.updatedAt &&
            (storedNote.content !== current.content || storedNote.title !== current.title)
          ) {
            applyIncoming(storedNote.id, storedNote.content, storedNote.title);
          }
        } catch {}
      }, 400);
    }

    return () => {
      unsubscribe();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [editor, floatingWindowOpen]);

  const handleToggleMarkdown = () => {
    if (!activeNote) return;
    if (!isMarkdownActive) {
      const md = htmlToMarkdown(editor?.getHTML() || activeNote.content || '');
      setMarkdownDraft(md);
      setMarkdownNoteId(activeNote.id);
      setMarkdownMode(true);
    } else {
      const convertedHtml = markdownToHtml(markdownDraft);
      editor?.commands.setContent(convertedHtml, { emitUpdate: false });
      updateAndSyncNote(activeNote.id, { content: convertedHtml }, true);
      setMarkdownMode(false);
      setMarkdownNoteId(null);
    }
  };

  const handleMarkdownDraftChange = (val: string) => {
    setMarkdownDraft(val);
    if (!activeNote) return;
    const html = markdownToHtml(val);
    editor?.commands.setContent(html, { emitUpdate: false });
    updateAndSyncNote(activeNote.id, { content: html });
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editor) return;
    try {
      const src = await fileToCompressedDataUrl(file);
      editor.chain().focus().setImage({ src }).run();
    } catch {}
  };

  const handleInsertMathBlock = () => {
    if (!editor) return;
    editor
      .chain()
      .focus()
      .insertContent({ type: 'blockMath', attrs: { latex: '' } })
      .run();
  };

  const handleCopyMarkdown = async () => {
    if (!activeNote) return;
    const md = isMarkdownActive
      ? markdownDraft
      : htmlToMarkdown(editor?.getHTML() || activeNote.content || '');
    try {
      await navigator.clipboard.writeText(`# ${activeNote.title}\n\n${md}`);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch {}
  };

  const addTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter' || !activeNote) return;
    e.preventDefault();
    const cleaned = tagDraft.trim().toLowerCase().replace(/^#/, '');
    if (!cleaned || activeNote.tags.includes(cleaned)) {
      setTagDraft('');
      return;
    }
    updateAndSyncNote(activeNote.id, { tags: [...activeNote.tags, cleaned] }, true);
    setTagDraft('');
  };

  const removeTag = (tagToRemove: string) => {
    if (!activeNote) return;
    updateAndSyncNote(
      activeNote.id,
      { tags: activeNote.tags.filter((t) => t !== tagToRemove) },
      true
    );
  };

  if (!activeNote) {
    return (
      <main className="flex-1 flex flex-col h-full overflow-y-auto" style={{ background: 'var(--bg)' }}>
        <div
          className="flex items-center justify-between px-4 pb-3 border-b md:hidden"
          style={{
            background: 'var(--bg-sidebar)',
            borderColor: 'var(--border)',
            paddingTop: 'max(0.75rem, var(--safe-top))',
          }}
        >
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
            style={{ color: 'var(--text)' }}
          >
            <Menu size={18} />
            FloatingNote
          </button>
          <button
            type="button"
            onClick={() => void createAndSyncNote()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
            style={{ background: 'var(--text)', color: 'var(--bg)' }}
          >
            <Plus size={14} />
            New Note
          </button>
        </div>

        <div
          className="hidden md:block w-full shrink-0 pwa-drag-region select-none"
          style={{ height: 'max(2.5rem, var(--wco-top))' }}
        />

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-xl w-full space-y-6">
            <div className="text-center space-y-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                style={{
                  background: 'var(--bg-alt)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                <PictureInPicture2 size={13} />
                Side-by-side floating sticky notes
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                FloatingNote &mdash; Free Online Sticky Notes &amp; Always-on-Top Notes.
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Start writing quick notes immediately without login (saved across reloads and tabs),
                float any note always on top above other apps, or sync via Keyword, Email, or Google.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void createAndSyncNote()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
                style={{ background: 'var(--text)', color: 'var(--bg)' }}
              >
                <Plus size={16} />
                New Note
              </button>
              <button
                type="button"
                onClick={() => setWorkspaceModalOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-strong)',
                  color: 'var(--text)',
                }}
              >
                <KeyRound size={15} />
                Keyword / Sign In
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-2">
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <PictureInPicture2 size={18} style={{ color: 'var(--text)' }} />
                <h2 className="text-xs font-semibold mt-2.5">Always On Top</h2>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Float notes as a clean always-on-top window or unpinned multi-window side-by-side.
                </p>
              </div>
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <KeyRound size={18} style={{ color: 'var(--text)' }} />
                <h2 className="text-xs font-semibold mt-2.5">Keyword &amp; Quick Sync</h2>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Type a keyword with zero password for everyday notes anywhere, or use Email/Google.
                </p>
              </div>
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <ShieldCheck size={18} style={{ color: 'var(--text)' }} />
                <h2 className="text-xs font-semibold mt-2.5">Groups, .md &amp; LaTeX</h2>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Organize Edge-style groups, paste screenshots, edit Markdown, and render LaTeX.
                </p>
              </div>
            </div>

            <div
              className="pt-3 flex flex-wrap items-center justify-center gap-4 text-[11px]"
              style={{ color: 'var(--text-muted)' }}
            >
              <Link href="/guide" className="hover:underline" style={{ color: 'var(--text)' }}>
                Guide &amp; FAQ
              </Link>
              <span>&middot;</span>
              <span>
                Developed by{' '}
                <a
                  href={SITE_WEBSITE}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium hover:underline"
                  style={{ color: 'var(--text)' }}
                >
                  {SITE_DEVELOPER}
                </a>
              </span>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const plainText = htmlToPlainText(activeNote.content || '');
  const wordCount = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
  const charCount = plainText.length;

  return (
    <main className="flex-1 flex flex-col h-full overflow-hidden" style={{ background: 'var(--bg)' }}>
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileSelect}
        className="hidden"
      />

      <header
        className="sticky top-0 z-20 px-3 sm:px-6 pb-2 border-b shrink-0 pwa-drag-region"
        style={{
          background: 'var(--bg)',
          borderColor: 'var(--border)',
          paddingTop: 'calc(max(0.5rem, var(--safe-top)) + var(--wco-top))',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 pwa-no-drag">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="p-1.5 rounded-lg md:hidden cursor-pointer shrink-0"
              style={{ color: 'var(--text)' }}
              aria-label="Open notes sidebar"
            >
              <Menu size={18} />
            </button>

            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium truncate"
              style={{ background: 'var(--bg-alt)', color: 'var(--text-muted)' }}
            >
              {syncStatus === 'syncing' ? (
                <>
                  <Loader2 size={11} className="animate-spin" style={{ color: 'var(--accent)' }} />
                  Syncing
                </>
              ) : syncStatus === 'synced' ? (
                <>
                  <CheckCircle2 size={11} style={{ color: 'var(--success)' }} />
                  {workspaceMode === 'keyword' ? `Keyword: ${activeKeyword}` : 'Synced'}
                </>
              ) : syncStatus === 'error' ? (
                <>
                  <AlertCircle size={11} style={{ color: 'var(--warn)' }} />
                  Saved locally
                </>
              ) : (
                'Saved'
              )}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 pwa-no-drag">
            <button
              type="button"
              onClick={handleCopyMarkdown}
              className="p-2 sm:p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{ color: copiedMd ? 'var(--success)' : 'var(--text-muted)' }}
              title="Copy note as Markdown"
              aria-label="Copy Markdown"
            >
              {copiedMd ? <Check size={15} /> : <Copy size={15} />}
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowColorMenu((v) => !v);
                  setShowExportMenu(false);
                }}
                className="p-2 sm:p-1.5 rounded-lg transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Note color accent"
                aria-label="Note color"
              >
                <Palette size={15} />
              </button>
              {showColorMenu && (
                <div
                  className="absolute right-0 top-full mt-1.5 p-2 rounded-xl shadow-xl flex items-center gap-1.5 z-30"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  {NOTE_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        updateAndSyncNote(activeNote.id, { color: c.id }, true);
                        setShowColorMenu(false);
                      }}
                      className="w-5 h-5 rounded-full cursor-pointer transition-transform hover:scale-110"
                      style={{
                        background: c.swatch,
                        outline: activeNote.color === c.id ? '2px solid var(--text)' : 'none',
                        outlineOffset: 2,
                      }}
                      title={c.label}
                      aria-label={`Color ${c.label}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowExportMenu((v) => !v);
                  setShowColorMenu(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                style={{
                  background: 'var(--bg-alt)',
                  color: 'var(--text)',
                  border: '1px solid var(--border)',
                }}
              >
                <FileDown size={13} />
                <span className="hidden sm:inline">Export</span>
              </button>

              {showExportMenu && (
                <div
                  className="absolute right-0 top-full mt-1.5 w-40 rounded-xl shadow-xl overflow-hidden z-30"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-strong)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      exportAsMarkdown(activeNote.title, editor?.getHTML() || activeNote.content);
                      setShowExportMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-left hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    <FileText size={13} /> Markdown (.md)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportAsPlainText(activeNote.title, editor?.getHTML() || activeNote.content);
                      setShowExportMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-left hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    <FileText size={13} /> Plain Text (.txt)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportAsHtml(activeNote.title, editor?.getHTML() || activeNote.content);
                      setShowExportMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2.5 text-xs text-left hover:opacity-80 cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    <FileCode size={13} /> HTML (.html)
                  </button>
                </div>
              )}
            </div>

            <FloatingDock />
          </div>
        </div>
      </header>

      <EditorToolbar
        editor={editor}
        markdownMode={isMarkdownActive}
        onToggleMarkdown={handleToggleMarkdown}
        onInsertImageClick={() => imageInputRef.current?.click()}
        onInsertMathBlock={handleInsertMathBlock}
      />

      {workspaceMode === 'keyword' && !keywordBannerDismissed && (
        <div
          className="px-4 sm:px-6 py-2 border-b flex items-center justify-between gap-2 text-[11px] shrink-0"
          style={{
            background: 'var(--bg-alt)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="truncate">
            Keyword space <strong>{activeKeyword}</strong> is passwordless. Keep everyday notes here; use{' '}
            <button
              type="button"
              onClick={() => setWorkspaceModalOpen(true)}
              className="underline font-medium cursor-pointer"
              style={{ color: 'var(--text)' }}
            >
              Email or Google
            </button>{' '}
            for sensitive notes.
          </span>
          <button
            type="button"
            onClick={() => setKeywordBannerDismissed(true)}
            className="p-0.5 rounded cursor-pointer shrink-0"
            aria-label="Dismiss reminder"
          >
            <X size={13} />
          </button>
        </div>
      )}

      <div
        className="flex-1 overflow-y-auto"
        onClick={() => {
          setShowExportMenu(false);
          setShowColorMenu(false);
        }}
      >
        <div className="max-w-[760px] mx-auto px-4 sm:px-10 py-6 sm:py-9 space-y-4">
          <input
            type="text"
            value={activeNote.title}
            onChange={(e) => updateAndSyncNote(activeNote.id, { title: e.target.value })}
            placeholder="Untitled Note"
            aria-label="Note title"
            className="w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight outline-none"
            style={{ color: 'var(--text)' }}
          />

          <div className="flex items-center flex-wrap gap-1.5">
            {creatingGroup ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const created = addGroup(groupDraft);
                  if (created) {
                    reorderNoteAndSync(activeNote.id, created, 0);
                  }
                  setCreatingGroup(false);
                  setGroupDraft('');
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px]"
                style={{
                  background: 'var(--bg-alt)',
                  border: '1px solid var(--border-strong)',
                }}
              >
                <Folder size={10} style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  autoFocus
                  value={groupDraft}
                  onChange={(e) => setGroupDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setCreatingGroup(false);
                      setGroupDraft('');
                    }
                  }}
                  onBlur={() => {
                    if (!groupDraft.trim()) setCreatingGroup(false);
                  }}
                  placeholder="Name group..."
                  maxLength={40}
                  className="bg-transparent outline-none w-24 text-[11px]"
                  style={{ color: 'var(--text)' }}
                />
                <button
                  type="submit"
                  className="font-semibold cursor-pointer"
                  style={{ color: 'var(--text)' }}
                >
                  Save
                </button>
              </form>
            ) : (
              <label
                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{
                  background: 'var(--bg-alt)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                }}
              >
                {activeNote.group && getNoteAccentHex(groupColors[activeNote.group]) ? (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ background: getNoteAccentHex(groupColors[activeNote.group])! }}
                  />
                ) : (
                  <Folder size={10} />
                )}
                <select
                  aria-label="Note group"
                  value={activeNote.group || ''}
                  onChange={(e) => {
                    if (e.target.value === '__NEW_GROUP__') {
                      setCreatingGroup(true);
                    } else {
                      reorderNoteAndSync(activeNote.id, e.target.value, 0);
                    }
                  }}
                  className="bg-transparent outline-none cursor-pointer text-[11px]"
                  style={{ color: 'var(--text)' }}
                >
                  <option value="" style={{ background: 'var(--bg-card)', color: 'var(--text)' }}>
                    Ungrouped
                  </option>
                  {groups.map((grp) => (
                    <option
                      key={grp}
                      value={grp}
                      style={{ background: 'var(--bg-card)', color: 'var(--text)' }}
                    >
                      {grp}
                    </option>
                  ))}
                  <option value="__NEW_GROUP__" style={{ background: 'var(--bg-card)', color: 'var(--text)' }}>
                    + New group...
                  </option>
                </select>
              </label>
            )}
            {activeNote.tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium"
                style={{ background: 'var(--bg-alt)', color: 'var(--text-muted)' }}
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  className="hover:opacity-75 cursor-pointer"
                  aria-label={`Remove tag ${tag}`}
                >
                  <X size={10} />
                </button>
              </span>
            ))}
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full" style={{ background: 'var(--bg-alt)' }}>
              <Tag size={10} style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={tagDraft}
                onChange={(e) => setTagDraft(e.target.value)}
                onKeyDown={addTag}
                placeholder="Add tag + Enter"
                className="w-24 bg-transparent text-[11px] outline-none"
                style={{ color: 'var(--text)' }}
              />
            </div>
          </div>

          {isMarkdownActive ? (
            <textarea
              value={markdownDraft}
              onChange={(e) => handleMarkdownDraftChange(e.target.value)}
              placeholder="# Markdown source&#10;Write Markdown, $E=mc^2$, or $$\\int_0^1 x^2 dx$$..."
              className="w-full min-h-[380px] p-4 rounded-xl font-mono text-sm leading-relaxed outline-none resize-y"
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text)',
                border: '1px solid var(--border-strong)',
              }}
            />
          ) : (
            <div ref={mainEditorWrapRef} className="pt-2">
              <EditorContent editor={editor} />
            </div>
          )}
        </div>
      </div>

      <footer
        className="px-4 sm:px-6 pt-1.5 border-t flex items-center justify-between text-[11px] shrink-0"
        style={{
          background: 'var(--bg-sidebar)',
          borderColor: 'var(--border)',
          color: 'var(--text-muted)',
          paddingBottom: 'max(0.375rem, var(--safe-bottom))',
        }}
      >
        <span>
          {wordCount} word{wordCount !== 1 ? 's' : ''} · {charCount} chars · Paste image / $LaTeX$ / .md supported
        </span>
        <span>
          Updated {new Date(activeNote.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          {' · '}
          <a
            href={SITE_WEBSITE}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
            style={{ color: 'var(--text-muted)' }}
          >
            {SITE_DEVELOPER}
          </a>
        </span>
      </footer>
    </main>
  );
}
