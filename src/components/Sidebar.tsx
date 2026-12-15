'use client';

import { useState, useRef, useEffect, useMemo, useSyncExternalStore } from 'react';
import { compareNotesOrder, Note, useNoteStore } from '@/store/useNoteStore';
import { useSession } from 'next-auth/react';
import { useTheme } from 'next-themes';
import { openPopupWindow } from '@/lib/floating';
import { htmlToPlainText } from '@/lib/exporter';
import { markdownToHtml } from '@/lib/markdownHelper';
import { getNoteAccentHex } from '@/lib/noteColors';
import {
  createAndSyncNote,
  deleteAndSyncNote,
  deleteGroupAndSync,
  refreshActiveCloudWorkspace,
  renameGroupAndSync,
  reorderNoteAndSync,
  updateAndSyncNote,
} from '@/lib/workspaceActions';
import {
  Plus,
  Search,
  Sun,
  Moon,
  Pencil,
  Trash2,
  KeyRound,
  ShieldCheck,
  Laptop,
  RefreshCw,
  X,
  PictureInPicture2,
  FileUp,
  ExternalLink,
  Folder,
  FolderPlus,
  FolderInput,
  ChevronDown,
  ChevronRight,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Check,
} from 'lucide-react';

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

const UNGROUPED_SENTINEL = '__UNGROUPED__';

export default function Sidebar() {
  const {
    notes,
    groups,
    collapsedGroups,
    activeNoteId,
    searchQuery,
    workspaceMode,
    activeKeyword,
    floatingWindowOpen,
    mobileFloatingOpen,
    mobileSidebarOpen,
    syncStatus,
    addGroup,
    toggleGroupCollapsed,
    setActiveNoteId,
    setSearchQuery,
    setMobileSidebarOpen,
    setWorkspaceModalOpen,
  } = useNoteStore();

  const { data: session, status } = useSession();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [showNewGroupBar, setShowNewGroupBar] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [editingGroupName, setEditingGroupName] = useState<string | null>(null);
  const [editGroupValue, setEditGroupValue] = useState('');
  const [moveMenuNoteId, setMoveMenuNoteId] = useState<string | null>(null);

  const [dragNoteId, setDragNoteId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    group: string;
    index: number;
    cardId: string;
    position: 'top' | 'bottom';
  } | null>(null);
  const [dragHoverGroup, setDragHoverGroup] = useState<string | null>(null);

  const editInputRef = useRef<HTMLInputElement>(null);
  const editGroupInputRef = useRef<HTMLInputElement>(null);
  const newGroupInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingTitleId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTitleId]);

  useEffect(() => {
    if (editingGroupName && editGroupInputRef.current) {
      editGroupInputRef.current.focus();
      editGroupInputRef.current.select();
    }
  }, [editingGroupName]);

  useEffect(() => {
    if (showNewGroupBar && newGroupInputRef.current) {
      newGroupInputRef.current.focus();
    }
  }, [showNewGroupBar]);

  const startEditing = (id: string, currentTitle: string) => {
    setEditingTitleId(id);
    setEditTitle(currentTitle);
    setMoveMenuNoteId(null);
  };

  const saveTitle = () => {
    if (editingTitleId && editTitle.trim()) {
      updateAndSyncNote(editingTitleId, { title: editTitle.trim() }, true);
    }
    setEditingTitleId(null);
    setEditTitle('');
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveTitle();
    } else if (e.key === 'Escape') {
      setEditingTitleId(null);
      setEditTitle('');
    }
  };

  const handleCreateGroup = (e?: React.FormEvent) => {
    e?.preventDefault();
    const created = addGroup(newGroupName);
    if (created) {
      setNewGroupName('');
      setShowNewGroupBar(false);
    }
  };

  const saveGroupRename = () => {
    if (editingGroupName && editGroupValue.trim()) {
      renameGroupAndSync(editingGroupName, editGroupValue.trim());
    }
    setEditingGroupName(null);
    setEditGroupValue('');
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? notes.filter((n) => {
          const titleMatch = (n.title || '').toLowerCase().includes(q);
          const bodyMatch = htmlToPlainText(n.content || '').toLowerCase().includes(q);
          const tagMatch = (n.tags || []).some((t) => t.toLowerCase().includes(q));
          const groupMatch = (n.group || '').toLowerCase().includes(q);
          return titleMatch || bodyMatch || tagMatch || groupMatch;
        })
      : notes;

    return [...list].sort(compareNotesOrder);
  }, [notes, searchQuery]);

  const { groupSections, ungroupedNotes } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const bucketMap = new Map<string, Note[]>();
    for (const g of groups) {
      bucketMap.set(g, []);
    }
    const ungrouped: Note[] = [];

    for (const n of filteredNotes) {
      const grp = (n.group || '').trim();
      if (grp) {
        if (!bucketMap.has(grp)) bucketMap.set(grp, []);
        bucketMap.get(grp)!.push(n);
      } else {
        ungrouped.push(n);
      }
    }

    const sections = Array.from(bucketMap.entries())
      .filter(([name, items]) => !q || items.length > 0 || name.toLowerCase().includes(q))
      .map(([name, items]) => ({ name, items }));

    return { groupSections: sections, ungroupedNotes: ungrouped };
  }, [filteredNotes, groups, searchQuery]);

  const handleNewNote = async (targetGroup = '') => {
    await createAndSyncNote(targetGroup ? { group: targetGroup } : undefined);
    setMobileSidebarOpen(false);
  };

  const handleImportMarkdown = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const raw = await file.text();
    const isMd = file.name.toLowerCase().endsWith('.md');
    const cleanName = file.name.replace(/\.(md|txt)$/i, '') || 'Imported Note';
    const html = isMd ? markdownToHtml(raw) : `<p>${raw.replace(/\n/g, '<br>')}</p>`;
    await createAndSyncNote({
      title: cleanName,
      content: html,
      tags: isMd ? ['markdown'] : [],
    });
    setMobileSidebarOpen(false);
  };

  const handleCardDrop = (e: React.DragEvent, fallbackGroup: string, fallbackIndex: number) => {
    e.preventDefault();
    e.stopPropagation();
    const dragged = dragNoteId || e.dataTransfer.getData('text/plain');
    if (dragged) {
      if (dropTarget) {
        reorderNoteAndSync(dragged, dropTarget.group, dropTarget.index);
      } else {
        reorderNoteAndSync(dragged, fallbackGroup, fallbackIndex);
      }
    }
    setDragNoteId(null);
    setDropTarget(null);
    setDragHoverGroup(null);
  };

  const handleBucketDrop = (e: React.DragEvent, bucketGroup: string, bucketLength: number) => {
    e.preventDefault();
    e.stopPropagation();
    const dragged = dragNoteId || e.dataTransfer.getData('text/plain');
    if (dragged) {
      reorderNoteAndSync(dragged, bucketGroup, bucketLength);
    }
    setDragNoteId(null);
    setDropTarget(null);
    setDragHoverGroup(null);
  };

  const renderNoteCard = (note: Note, bucketGroup: string, indexInBucket: number, bucketLength: number) => {
    const isActive = activeNoteId === note.id;
    const accentHex = getNoteAccentHex(note.color);
    const previewText = htmlToPlainText(note.content || '').replace(/\s+/g, ' ').trim();
    const isFloatingThis = (floatingWindowOpen || mobileFloatingOpen) && isActive;
    const isDropBefore = dropTarget?.cardId === note.id && dropTarget.position === 'top';
    const isDropAfter = dropTarget?.cardId === note.id && dropTarget.position === 'bottom';
    const showMoveMenu = moveMenuNoteId === note.id;

    return (
      <div key={note.id} className="relative">
        {isDropBefore && (
          <div
            className="h-0.5 rounded-full mx-1 mb-0.5 pointer-events-none"
            style={{ background: 'var(--text)' }}
          />
        )}

        <div
          role="button"
          tabIndex={0}
          draggable={editingTitleId !== note.id}
          onDragStart={(e) => {
            setDragNoteId(note.id);
            setMoveMenuNoteId(null);
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', note.id);
          }}
          onDragOver={(e) => {
            if (!dragNoteId || dragNoteId === note.id) return;
            e.preventDefault();
            e.stopPropagation();
            const rect = e.currentTarget.getBoundingClientRect();
            const position = e.clientY < rect.top + rect.height / 2 ? 'top' : 'bottom';
            const index = position === 'top' ? indexInBucket : indexInBucket + 1;
            setDragHoverGroup(null);
            setDropTarget({ group: bucketGroup, index, cardId: note.id, position });
          }}
          onDrop={(e) => handleCardDrop(e, bucketGroup, indexInBucket)}
          onDragEnd={() => {
            setDragNoteId(null);
            setDropTarget(null);
            setDragHoverGroup(null);
          }}
          onClick={() => {
            if (editingTitleId !== note.id) {
              setActiveNoteId(note.id);
              setMoveMenuNoteId(null);
              setMobileSidebarOpen(false);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && editingTitleId !== note.id) {
              setActiveNoteId(note.id);
              setMobileSidebarOpen(false);
            }
          }}
          className={`group relative rounded-xl p-2.5 transition-all cursor-pointer select-none ${
            dragNoteId === note.id ? 'opacity-45' : 'opacity-100'
          }`}
          style={{
            background: isActive ? 'var(--bg-card)' : 'transparent',
            border: isActive
              ? '1px solid var(--border-strong)'
              : '1px solid transparent',
            boxShadow: isActive ? '0 2px 8px var(--popup-shadow)' : 'none',
          }}
        >
          <div className="flex items-start justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span
                className="opacity-35 group-hover:opacity-80 cursor-grab active:cursor-grabbing shrink-0"
                style={{ color: 'var(--text-muted)' }}
                title="Drag to reorder or move between groups"
              >
                <GripVertical size={11} />
              </span>

              {accentHex && (
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ background: accentHex }}
                />
              )}

              {editingTitleId === note.id ? (
                <input
                  ref={editInputRef}
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  onBlur={saveTitle}
                  onKeyDown={handleTitleKeyDown}
                  onClick={(e) => e.stopPropagation()}
                  className="flex-1 bg-transparent text-xs font-semibold outline-none border-b"
                  style={{ color: 'var(--text)', borderColor: 'var(--border-strong)' }}
                />
              ) : (
                <span
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--text)' }}
                >
                  {note.title || 'Untitled Note'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-0.5 shrink-0 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openPopupWindow(note.id, note.title || 'Note', {
                    width: 350,
                    height: 270,
                  });
                }}
                className="hidden sm:inline-flex p-1 rounded hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Open in separate floating window"
                aria-label="Open floating window"
              >
                <ExternalLink size={11} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMoveMenuNoteId((curr) => (curr === note.id ? null : note.id));
                }}
                className="p-1 rounded hover:opacity-80 cursor-pointer"
                style={{
                  color: showMoveMenu ? 'var(--text)' : 'var(--text-muted)',
                  background: showMoveMenu ? 'var(--bg-alt)' : 'transparent',
                }}
                title="Move to group or reorder"
                aria-label="Move or reorder note"
              >
                <FolderInput size={11} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  startEditing(note.id, note.title || 'Untitled Note');
                }}
                className="p-1 rounded hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Rename note"
                aria-label="Rename note"
              >
                <Pencil size={11} />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm('Delete this note?')) {
                    void deleteAndSyncNote(note.id);
                  }
                }}
                className="p-1 rounded hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                title="Delete note"
                aria-label="Delete note"
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>

          <p
            className="text-[11px] truncate mt-1 pl-4"
            style={{ color: 'var(--text-muted)' }}
          >
            {previewText || 'Empty note...'}
          </p>

          <div className="flex items-center justify-between gap-2 mt-1.5 pl-4">
            <div className="flex items-center gap-1 min-w-0 overflow-hidden">
              {(note.tags || []).slice(0, 2).map((tag) => (
                <span
                  key={tag}
                  className="text-[10px] px-1.5 py-0.2 rounded truncate"
                  style={{ background: 'var(--bg-alt)', color: 'var(--text-muted)' }}
                >
                  #{tag}
                </span>
              ))}
            </div>
            <span
              className="text-[10px] shrink-0 flex items-center gap-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {isFloatingThis && (
                <span style={{ color: 'var(--text)' }} title="Currently floating">
                  ●
                </span>
              )}
              {formatRelativeTime(note.updatedAt)}
            </span>
          </div>

          {showMoveMenu && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-2 pt-2 border-t space-y-1.5"
              style={{ borderColor: 'var(--border)' }}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Reorder
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={indexInBucket === 0}
                    onClick={() => reorderNoteAndSync(note.id, bucketGroup, Math.max(0, indexInBucket - 1))}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] disabled:opacity-35 cursor-pointer"
                    style={{ background: 'var(--bg-alt)', color: 'var(--text)', border: '1px solid var(--border)' }}
                    title="Move up"
                  >
                    <ArrowUp size={10} /> Up
                  </button>
                  <button
                    type="button"
                    disabled={indexInBucket >= bucketLength - 1}
                    onClick={() => reorderNoteAndSync(note.id, bucketGroup, Math.min(bucketLength, indexInBucket + 2))}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] disabled:opacity-35 cursor-pointer"
                    style={{ background: 'var(--bg-alt)', color: 'var(--text)', border: '1px solid var(--border)' }}
                    title="Move down"
                  >
                    <ArrowDown size={10} /> Down
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    reorderNoteAndSync(note.id, '', 0);
                    setMoveMenuNoteId(null);
                  }}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] cursor-pointer"
                  style={{
                    background: bucketGroup === '' ? 'var(--text)' : 'var(--bg-alt)',
                    color: bucketGroup === '' ? 'var(--bg)' : 'var(--text-muted)',
                    border: '1px solid var(--border)',
                  }}
                >
                  {bucketGroup === '' && <Check size={9} />}
                  Ungrouped
                </button>
                {groups.map((grp) => (
                  <button
                    key={grp}
                    type="button"
                    onClick={() => {
                      reorderNoteAndSync(note.id, grp, 0);
                      setMoveMenuNoteId(null);
                    }}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] cursor-pointer truncate max-w-[120px]"
                    style={{
                      background: bucketGroup === grp ? 'var(--text)' : 'var(--bg-alt)',
                      color: bucketGroup === grp ? 'var(--bg)' : 'var(--text-muted)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {bucketGroup === grp && <Check size={9} />}
                    {grp}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {isDropAfter && (
          <div
            className="h-0.5 rounded-full mx-1 mt-0.5 pointer-events-none"
            style={{ background: 'var(--text)' }}
          />
        )}
      </div>
    );
  };

  const isCloudMode =
    workspaceMode === 'keyword' || workspaceMode === 'account' || status === 'authenticated';

  return (
    <>
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[280px] md:w-72 md:static flex flex-col border-r transition-transform duration-200 ease-out ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        style={{ background: 'var(--bg-sidebar)', borderColor: 'var(--border)' }}
      >
        <div
          className="px-3.5 py-3 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
              style={{ background: 'var(--text)', color: 'var(--bg)' }}
            >
              <PictureInPicture2 size={15} />
            </span>
            <div>
              <h1 className="font-bold text-sm tracking-tight leading-none" style={{ color: 'var(--text)' }}>
                FloatNote
              </h1>
              <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                Always-on-top notes
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {mounted && (
              <button
                type="button"
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-lg transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Toggle theme"
                title={theme === 'dark' ? 'Switch to Light theme' : 'Switch to Dark theme'}
              >
                {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              className="p-2 rounded-lg md:hidden cursor-pointer"
              style={{ color: 'var(--text-muted)' }}
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="px-3 pt-3 pb-2 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer"
            style={{
              background: 'var(--bg-alt)',
              border: '1px solid var(--border)',
            }}
            title="Switch between Guest, Keyword, Email, or Google workspace"
          >
            <div className="flex items-center gap-2 min-w-0">
              {status === 'authenticated' || workspaceMode === 'account' ? (
                <ShieldCheck size={15} style={{ color: 'var(--text)' }} className="shrink-0" />
              ) : workspaceMode === 'keyword' ? (
                <KeyRound size={15} style={{ color: 'var(--text)' }} className="shrink-0" />
              ) : (
                <Laptop size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
                  {status === 'authenticated'
                    ? session?.user?.name || session?.user?.email || 'Account'
                    : workspaceMode === 'keyword'
                      ? `Keyword: ${activeKeyword}`
                      : 'Quick Scratchpad'}
                </div>
                <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {status === 'authenticated'
                    ? 'Private cloud sync'
                    : workspaceMode === 'keyword'
                      ? 'Everyday notes (no password)'
                      : 'Sign in: Keyword / Email / Google'}
                </div>
              </div>
            </div>
            <span
              className="text-[10px] font-medium px-2 py-0.5 rounded-md shrink-0"
              style={{
                background: 'var(--bg-card)',
                color: 'var(--text)',
                border: '1px solid var(--border-strong)',
              }}
            >
              Access
            </span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleNewNote('')}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-90 active:scale-[0.99] cursor-pointer"
              style={{ background: 'var(--text)', color: 'var(--bg)' }}
            >
              <Plus size={14} />
              New Note
            </button>

            <button
              type="button"
              onClick={() => setShowNewGroupBar((v) => !v)}
              className="p-2 rounded-xl transition-colors cursor-pointer"
              style={{
                background: showNewGroupBar ? 'var(--bg-card)' : 'var(--bg-alt)',
                border: `1px solid ${showNewGroupBar ? 'var(--border-strong)' : 'var(--border)'}`,
                color: showNewGroupBar ? 'var(--text)' : 'var(--text-muted)',
              }}
              title="Create a note group"
              aria-label="Create note group"
            >
              <FolderPlus size={14} />
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept=".md,.txt,text/markdown,text/plain"
              onChange={handleImportMarkdown}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="p-2 rounded-xl transition-colors cursor-pointer"
              style={{
                background: 'var(--bg-alt)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
              }}
              title="Import .md or .txt file"
              aria-label="Import markdown file"
            >
              <FileUp size={14} />
            </button>

            {isCloudMode && (
              <button
                type="button"
                onClick={() => void refreshActiveCloudWorkspace()}
                disabled={syncStatus === 'syncing'}
                className="p-2 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                style={{
                  background: 'var(--bg-alt)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-muted)',
                }}
                title="Refresh cloud notes"
                aria-label="Refresh cloud notes"
              >
                <RefreshCw size={14} className={syncStatus === 'syncing' ? 'animate-spin' : ''} />
              </button>
            )}
          </div>

          {showNewGroupBar && (
            <form
              onSubmit={handleCreateGroup}
              className="flex items-center gap-1.5 p-1.5 rounded-xl"
              style={{
                background: 'var(--bg-alt)',
                border: '1px solid var(--border-strong)',
              }}
            >
              <Folder size={13} style={{ color: 'var(--text-muted)' }} className="ml-1 shrink-0" />
              <input
                ref={newGroupInputRef}
                type="text"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setShowNewGroupBar(false);
                    setNewGroupName('');
                  }
                }}
                placeholder="New group name..."
                maxLength={40}
                className="flex-1 min-w-0 bg-transparent text-xs outline-none"
                style={{ color: 'var(--text)' }}
              />
              <button
                type="submit"
                className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0"
                style={{ background: 'var(--text)', color: 'var(--bg)' }}
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewGroupBar(false);
                  setNewGroupName('');
                }}
                className="p-1 rounded cursor-pointer shrink-0"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Cancel new group"
              >
                <X size={12} />
              </button>
            </form>
          )}

          <div
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl"
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
            }}
          >
            <Search size={13} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes, groups or tags..."
              aria-label="Search notes"
              className="flex-1 bg-transparent text-xs outline-none"
              style={{ color: 'var(--text)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-0.5 rounded cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-2">
          {filteredNotes.length === 0 && groupSections.length === 0 ? (
            <div className="text-center px-3 py-8">
              <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {notes.length === 0 ? 'No notes yet' : 'No matching notes'}
              </p>
              <p className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                {notes.length === 0
                  ? 'Tap New Note or drop a .md file.'
                  : 'Try another search term.'}
              </p>
            </div>
          ) : (
            <>
              {groupSections.map(({ name, items }) => {
                const isCollapsed = !searchQuery.trim() && collapsedGroups.includes(name);
                const isHoveredForDrop = dragHoverGroup === name;

                return (
                  <div
                    key={name}
                    className="rounded-xl transition-colors"
                    style={{
                      background: isHoveredForDrop ? 'var(--bg-alt)' : 'transparent',
                      border: isHoveredForDrop
                        ? '1px dashed var(--border-strong)'
                        : '1px solid transparent',
                    }}
                    onDragOver={(e) => {
                      if (!dragNoteId) return;
                      e.preventDefault();
                      setDropTarget(null);
                      setDragHoverGroup(name);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        setDragHoverGroup((curr) => (curr === name ? null : curr));
                      }
                    }}
                    onDrop={(e) => handleBucketDrop(e, name, items.length)}
                  >
                    <div className="group/hdr flex items-center justify-between gap-1 px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => toggleGroupCollapsed(name)}
                        className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                        style={{ color: 'var(--text)' }}
                      >
                        {isCollapsed ? (
                          <ChevronRight size={12} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                        ) : (
                          <ChevronDown size={12} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                        )}
                        <Folder size={12} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
                        {editingGroupName === name ? (
                          <input
                            ref={editGroupInputRef}
                            type="text"
                            value={editGroupValue}
                            onChange={(e) => setEditGroupValue(e.target.value)}
                            onBlur={saveGroupRename}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                saveGroupRename();
                              } else if (e.key === 'Escape') {
                                setEditingGroupName(null);
                                setEditGroupValue('');
                              }
                            }}
                            onClick={(e) => e.stopPropagation()}
                            className="flex-1 min-w-0 bg-transparent text-[11px] font-semibold outline-none border-b"
                            style={{ color: 'var(--text)', borderColor: 'var(--border-strong)' }}
                          />
                        ) : (
                          <span className="text-[11px] font-semibold truncate">{name}</span>
                        )}
                        <span
                          className="text-[10px] px-1.5 rounded-full shrink-0"
                          style={{ background: 'var(--bg-alt)', color: 'var(--text-muted)' }}
                        >
                          {items.length}
                        </span>
                      </button>

                      <div className="flex items-center gap-0.5 opacity-100 md:opacity-0 md:group-hover/hdr:opacity-100 transition-opacity shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleNewNote(name)}
                          className="p-1 rounded hover:opacity-80 cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                          title={`New note inside ${name}`}
                          aria-label={`Add note to ${name}`}
                        >
                          <Plus size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGroupName(name);
                            setEditGroupValue(name);
                          }}
                          className="p-1 rounded hover:opacity-80 cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                          title="Rename group"
                          aria-label={`Rename group ${name}`}
                        >
                          <Pencil size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              items.length === 0 ||
                              confirm(`Remove group "${name}"? Notes inside will move to Ungrouped.`)
                            ) {
                              deleteGroupAndSync(name);
                            }
                          }}
                          className="p-1 rounded hover:opacity-80 cursor-pointer"
                          style={{ color: 'var(--text-muted)' }}
                          title="Delete group (keeps notes)"
                          aria-label={`Delete group ${name}`}
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="space-y-1 pl-2 pr-0.5 pb-1">
                        {items.length === 0 ? (
                          <p
                            className="text-[11px] px-2.5 py-2 rounded-lg"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            Drag a note here or click +
                          </p>
                        ) : (
                          items.map((note, idx) => renderNoteCard(note, name, idx, items.length))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              <div
                className="rounded-xl transition-colors"
                style={{
                  background: dragHoverGroup === UNGROUPED_SENTINEL ? 'var(--bg-alt)' : 'transparent',
                  border:
                    dragHoverGroup === UNGROUPED_SENTINEL
                      ? '1px dashed var(--border-strong)'
                      : '1px solid transparent',
                }}
                onDragOver={(e) => {
                  if (!dragNoteId) return;
                  e.preventDefault();
                  setDropTarget(null);
                  setDragHoverGroup(UNGROUPED_SENTINEL);
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragHoverGroup((curr) => (curr === UNGROUPED_SENTINEL ? null : curr));
                  }
                }}
                onDrop={(e) => handleBucketDrop(e, '', ungroupedNotes.length)}
              >
                {groupSections.length > 0 && (
                  <div className="flex items-center justify-between px-2 py-1">
                    <span
                      className="text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Ungrouped
                    </span>
                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {ungroupedNotes.length}
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  {ungroupedNotes.length === 0 && groupSections.length > 0 ? (
                    <p className="text-[11px] px-2.5 py-2" style={{ color: 'var(--text-muted)' }}>
                      Drop here to ungroup
                    </p>
                  ) : (
                    ungroupedNotes.map((note, idx) =>
                      renderNoteCard(note, '', idx, ungroupedNotes.length)
                    )
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        <div
          className="px-3.5 py-2.5 border-t flex items-center justify-between text-[11px] shrink-0"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <span>
            {notes.length} note{notes.length !== 1 ? 's' : ''}
            {groups.length > 0 ? ` · ${groups.length} group${groups.length !== 1 ? 's' : ''}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--text)' }}
          >
            {isCloudMode ? 'Workspace settings' : 'Access anywhere'}
          </button>
        </div>
      </aside>
    </>
  );
}
