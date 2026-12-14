'use client';

import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, type Editor as TipTapEditor } from '@tiptap/react';
import { useNoteStore } from '@/store/useNoteStore';
import { NOTE_COLORS } from '@/lib/noteColors';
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
import {
  connectTempWorkspace,
  createAndSyncNote,
  updateAndSyncNote,
  wipeTempWorkspace,
} from '@/lib/workspaceActions';
import FloatingDock from './FloatingDock';
import TempCountdown from './TempCountdown';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Quote,
  Code,
  FileText,
  FileCode,
  FileDown,
  Undo2,
  Redo2,
  Menu,
  Pin,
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
  Clock,
  Copy,
  Check,
  Trash2,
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
    background: active ? 'var(--accent)' : 'transparent',
    color: active ? '#ffffff' : 'var(--toolbar-btn)',
  });

  const items = [
    { active: editor.isActive('bold'), fn: () => editor.chain().focus().toggleBold().run(), icon: <Bold size={15} />, label: 'Bold (Ctrl+B)' },
    { active: editor.isActive('italic'), fn: () => editor.chain().focus().toggleItalic().run(), icon: <Italic size={15} />, label: 'Italic (Ctrl+I)' },
    { active: editor.isActive('underline'), fn: () => editor.chain().focus().toggleUnderline().run(), icon: <UnderlineIcon size={15} />, label: 'Underline (Ctrl+U)' },
    { divider: true },
    { active: editor.isActive('heading', { level: 1 }), fn: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), icon: <Heading1 size={15} />, label: 'Heading 1' },
    { active: editor.isActive('heading', { level: 2 }), fn: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), icon: <Heading2 size={15} />, label: 'Heading 2' },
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
          items.map((item, idx) =>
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
          )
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
            ? { background: 'var(--accent)', color: '#ffffff' }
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
    activeNoteId,
    floatingWindowOpen,
    workspaceMode,
    activeKeyword,
    syncStatus,
    setMobileSidebarOpen,
    setWorkspaceModalOpen,
  } = useNoteStore();

  const activeNote = notes.find((n) => n.id === activeNoteId);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeNoteIdRef = useRef<string | null>(activeNoteId);
  const prevSyncedNoteIdRef = useRef<string | null>(null);
  const editorRef = useRef<TipTapEditor | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [tagDraft, setTagDraft] = useState('');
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

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        updateAndSyncNote(targetId, { content: html });
      }, 450);
    },
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Update TipTap content when switching active notes or receiving cloud updates
  useEffect(() => {
    if (!editor) return;
    if (!activeNote) {
      prevSyncedNoteIdRef.current = null;
      if (editor.getHTML() !== '<p></p>') editor.commands.setContent('');
      return;
    }
    const isFocused = document.activeElement?.closest('.ProseMirror');
    const noteSwitched = activeNote.id !== prevSyncedNoteIdRef.current;
    prevSyncedNoteIdRef.current = activeNote.id;
    if ((noteSwitched || !isFocused) && editor.getHTML() !== activeNote.content) {
      editor.commands.setContent(activeNote.content || '');
    }
  }, [activeNote, editor]);

  // Listen to BroadcastChannel & localStorage updates from /floating popup fallback
  useEffect(() => {
    const applyIncoming = (noteId: string, content?: string, title?: string) => {
      if (!noteId || noteId !== activeNoteIdRef.current) return;
      const store = useNoteStore.getState();
      const patch: Partial<{ content: string; title: string }> = {};
      if (typeof content === 'string') patch.content = content;
      if (typeof title === 'string') patch.title = title;
      if (Object.keys(patch).length > 0) {
        store.updateNote(noteId, patch);
      }
      const isFocused = document.activeElement?.closest('.ProseMirror');
      if (!isFocused && editor && typeof content === 'string' && editor.getHTML() !== content) {
        editor.commands.setContent(content);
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
            (n: { id: string; content?: string; updatedAt?: number }) =>
              n.id === activeNoteIdRef.current
          );
          const current = useNoteStore
            .getState()
            .notes.find((n) => n.id === activeNoteIdRef.current);
          if (
            storedNote &&
            current &&
            storedNote.updatedAt > current.updatedAt &&
            storedNote.content !== current.content
          ) {
            applyIncoming(storedNote.id, storedNote.content, storedNote.title);
          }
        } catch {}
      }, 900);
    }

    return () => {
      unsubscribe();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [editor, floatingWindowOpen]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const handleToggleMarkdown = () => {
    if (!activeNote) return;
    if (!isMarkdownActive) {
      const md = htmlToMarkdown(editor?.getHTML() || activeNote.content || '');
      setMarkdownDraft(md);
      setMarkdownNoteId(activeNote.id);
      setMarkdownMode(true);
    } else {
      const convertedHtml = markdownToHtml(markdownDraft);
      editor?.commands.setContent(convertedHtml);
      updateAndSyncNote(activeNote.id, { content: convertedHtml }, true);
      setMarkdownMode(false);
      setMarkdownNoteId(null);
    }
  };

  const handleMarkdownDraftChange = (val: string) => {
    setMarkdownDraft(val);
    if (!activeNote) return;
    const id = activeNote.id;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      const html = markdownToHtml(val);
      editor?.commands.setContent(html);
      updateAndSyncNote(id, { content: html });
    }, 450);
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
          className="flex items-center justify-between px-4 py-3 border-b md:hidden"
          style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
        >
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer"
            style={{ color: 'var(--text)' }}
          >
            <Menu size={18} />
            FloatNote
          </button>
          <button
            type="button"
            onClick={() => void createAndSyncNote()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer"
            style={{ background: 'var(--accent)' }}
          >
            <Plus size={14} />
            New Note
          </button>
        </div>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full space-y-6">
            <div className="text-center space-y-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
              >
                <PictureInPicture2 size={13} />
                Side-by-side floating workspace
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                Write notes that stay on top of your work.
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Supports rich text, pasted images, Markdown, and LaTeX math. Float any note above other apps, start a 6-minute IP temp note with zero login, or open a Keyword/Account workspace.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void createAndSyncNote()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer transition-opacity hover:opacity-95"
                style={{ background: 'var(--accent)' }}
              >
                <Plus size={16} />
                Create Note
              </button>
              <button
                type="button"
                onClick={() => void connectTempWorkspace(false, true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
                style={{
                  background: 'color-mix(in srgb, var(--warn) 12%, transparent)',
                  border: '1px solid color-mix(in srgb, var(--warn) 35%, transparent)',
                  color: 'var(--warn)',
                }}
              >
                <Clock size={15} />
                Temp 6m Note (No Keyword)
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

            <div className="grid sm:grid-cols-4 gap-3 pt-2">
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <PictureInPicture2 size={18} style={{ color: 'var(--accent)' }} />
                <h3 className="text-xs font-semibold mt-2.5">Always On Top</h3>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Resizable live floating note over code, docs, or videos.
                </p>
              </div>
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <Clock size={18} style={{ color: 'var(--warn)' }} />
                <h3 className="text-xs font-semibold mt-2.5">6-Min IP Temp</h3>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Zero-keyword scratchpad on your IP that self-deletes after 6 min.
                </p>
              </div>
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <KeyRound size={18} style={{ color: 'var(--accent)' }} />
                <h3 className="text-xs font-semibold mt-2.5">Keyword Space</h3>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Enter a memorable keyword for passwordless everyday notes.
                </p>
              </div>
              <div
                className="p-4 rounded-2xl"
                style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
              >
                <ShieldCheck size={18} style={{ color: 'var(--success)' }} />
                <h3 className="text-xs font-semibold mt-2.5">Images + .md + LaTeX</h3>
                <p className="text-[11px] mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Paste screenshots, import/edit Markdown, and write $LaTeX$ math.
                </p>
              </div>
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

      {/* Top Contextual Bar */}
      <header
        className="sticky top-0 z-20 px-3 sm:px-6 py-2 border-b shrink-0"
        style={{
          background: 'color-mix(in srgb, var(--bg) 90%, transparent)',
          backdropFilter: 'blur(8px)',
          borderColor: 'var(--border)',
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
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
                  {workspaceMode === 'keyword'
                    ? `Keyword: ${activeKeyword}`
                    : workspaceMode === 'temp'
                      ? 'Temp IP note'
                      : 'Cloud synced'}
                </>
              ) : syncStatus === 'error' ? (
                <>
                  <AlertCircle size={11} style={{ color: 'var(--warn)' }} />
                  Saved locally
                </>
              ) : (
                'Local saved'
              )}
            </span>

            {activeNote.expiresAt && <TempCountdown expiresAt={activeNote.expiresAt} />}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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

            <button
              type="button"
              onClick={() =>
                updateAndSyncNote(activeNote.id, { isPinned: !activeNote.isPinned }, true)
              }
              className="p-2 sm:p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{
                background: activeNote.isPinned ? 'var(--accent-soft)' : 'transparent',
                color: activeNote.isPinned ? 'var(--accent)' : 'var(--text-muted)',
              }}
              title={activeNote.isPinned ? 'Unpin note' : 'Pin note to top'}
              aria-label="Pin note"
            >
              <Pin size={15} />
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

      {/* Keyword or Temporary Mode Info Strip */}
      {workspaceMode === 'keyword' && !keywordBannerDismissed && (
        <div
          className="px-4 sm:px-6 py-2 border-b flex items-center justify-between gap-2 text-[11px] shrink-0"
          style={{
            background: 'color-mix(in srgb, var(--warn) 8%, transparent)',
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

      {workspaceMode === 'temp' && (
        <div
          className="px-4 sm:px-6 py-2 border-b flex items-center justify-between gap-2 text-[11px] shrink-0"
          style={{
            background: 'color-mix(in srgb, var(--warn) 10%, transparent)',
            borderColor: 'var(--border)',
            color: 'var(--text-muted)',
          }}
        >
          <span className="truncate">
            Temporary IP space (no keyword): auto-deletes after 6 minutes. Do not store sensitive info.
          </span>
          <button
            type="button"
            onClick={() => void wipeTempWorkspace()}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium cursor-pointer shrink-0"
            style={{ color: 'var(--danger)', background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <Trash2 size={11} />
            Clear Now
          </button>
        </div>
      )}

      {/* Centered Writing Surface */}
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
            <div className="pt-2">
              <EditorContent editor={editor} />
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer
        className="px-4 sm:px-6 py-1.5 border-t flex items-center justify-between text-[11px] shrink-0"
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}
      >
        <span>
          {wordCount} word{wordCount !== 1 ? 's' : ''} · {charCount} chars · Paste image / $LaTeX$ / .md supported
        </span>
        <span>Updated {new Date(activeNote.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </footer>
    </main>
  );
}
