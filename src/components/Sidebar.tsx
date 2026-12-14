'use client';

import { useState, useRef, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useNoteStore } from '@/store/useNoteStore';
import { useSession } from 'next-auth/react';
import { useTheme } from 'next-themes';
import { htmlToPlainText } from '@/lib/exporter';
import { markdownToHtml } from '@/lib/markdownHelper';
import { getNoteAccentHex } from '@/lib/noteColors';
import {
  connectTempWorkspace,
  createAndSyncNote,
  deleteAndSyncNote,
  refreshActiveCloudWorkspace,
  updateAndSyncNote,
} from '@/lib/workspaceActions';
import TempCountdown from './TempCountdown';
import {
  Plus,
  Search,
  Sun,
  Moon,
  Pencil,
  Trash2,
  Pin,
  KeyRound,
  ShieldCheck,
  Laptop,
  RefreshCw,
  X,
  PictureInPicture2,
  Clock,
  FileUp,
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

export default function Sidebar() {
  const {
    notes,
    activeNoteId,
    searchQuery,
    workspaceMode,
    activeKeyword,
    floatingWindowOpen,
    mobileFloatingOpen,
    mobileSidebarOpen,
    syncStatus,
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
  const editInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingTitleId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTitleId]);

  const startEditing = (id: string, currentTitle: string) => {
    setEditingTitleId(id);
    setEditTitle(currentTitle);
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

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? notes.filter((n) => {
          const titleMatch = (n.title || '').toLowerCase().includes(q);
          const bodyMatch = htmlToPlainText(n.content || '').toLowerCase().includes(q);
          const tagMatch = (n.tags || []).some((t) => t.toLowerCase().includes(q));
          return titleMatch || bodyMatch || tagMatch;
        })
      : notes;

    return [...list].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
        return a.isPinned ? -1 : 1;
      }
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  }, [notes, searchQuery]);

  const handleNewNote = async () => {
    await createAndSyncNote();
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

  const isCloudMode =
    workspaceMode === 'temp' ||
    workspaceMode === 'keyword' ||
    workspaceMode === 'account' ||
    status === 'authenticated';

  const earliestExpiry = notes.reduce<number | null>((min, n) => {
    if (!n.expiresAt) return min;
    return min === null ? n.expiresAt : Math.min(min, n.expiresAt);
  }, null);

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
        {/* Brand Row */}
        <div
          className="px-3.5 py-3 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
              style={{ background: 'var(--accent)' }}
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

        {/* Workspace Switcher & Primary Actions */}
        <div className="px-3 pt-3 pb-2 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer"
            style={{
              background: 'var(--bg-alt)',
              border: '1px solid var(--border)',
            }}
            title="Switch between Temp (6m), Keyword, Email, or Google workspace"
          >
            <div className="flex items-center gap-2 min-w-0">
              {status === 'authenticated' || workspaceMode === 'account' ? (
                <ShieldCheck size={15} style={{ color: 'var(--success)' }} className="shrink-0" />
              ) : workspaceMode === 'temp' ? (
                <Clock size={15} style={{ color: 'var(--warn)' }} className="shrink-0" />
              ) : workspaceMode === 'keyword' ? (
                <KeyRound size={15} style={{ color: 'var(--warn)' }} className="shrink-0" />
              ) : (
                <Laptop size={15} style={{ color: 'var(--text-muted)' }} className="shrink-0" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--text)' }}>
                  {status === 'authenticated'
                    ? session?.user?.name || session?.user?.email || 'Account'
                    : workspaceMode === 'temp'
                      ? 'Temporary IP Space'
                      : workspaceMode === 'keyword'
                        ? `Keyword: ${activeKeyword}`
                        : 'Local Scratchpad'}
                </div>
                <div className="text-[10px] truncate" style={{ color: 'var(--text-muted)' }}>
                  {status === 'authenticated'
                    ? 'Private cloud sync'
                    : workspaceMode === 'temp'
                      ? 'Auto-deletes in 6 min'
                      : workspaceMode === 'keyword'
                        ? 'Everyday notes (no password)'
                        : 'Temp 6m / Keyword / Sign In'}
                </div>
              </div>
            </div>
            {workspaceMode === 'temp' && earliestExpiry ? (
              <TempCountdown expiresAt={earliestExpiry} compact />
            ) : (
              <span
                className="text-[10px] font-medium px-2 py-0.5 rounded-md shrink-0"
                style={{ background: 'var(--bg-card)', color: 'var(--accent)', border: '1px solid var(--border)' }}
              >
                Switch
              </span>
            )}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleNewNote}
              className="flex-1 flex items-center justify-center gap-1.5 text-white py-2 rounded-xl text-xs font-semibold transition-opacity hover:opacity-95 active:scale-[0.99] cursor-pointer"
              style={{ background: 'var(--accent)' }}
            >
              <Plus size={14} />
              New Note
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

            {workspaceMode !== 'temp' && status !== 'authenticated' && (
              <button
                type="button"
                onClick={() => void connectTempWorkspace(false, true)}
                className="p-2 rounded-xl transition-colors cursor-pointer"
                style={{
                  background: 'var(--bg-alt)',
                  border: '1px solid var(--border)',
                  color: 'var(--warn)',
                }}
                title="Open 6-minute Temporary IP Note (no keyword needed)"
                aria-label="Open 6-minute temporary note"
              >
                <Clock size={14} />
              </button>
            )}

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
              placeholder="Search notes or tags..."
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

        {/* Notes List */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-1">
          {filteredNotes.length === 0 ? (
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
            filteredNotes.map((note) => {
              const isActive = activeNoteId === note.id;
              const accentHex = getNoteAccentHex(note.color);
              const previewText = htmlToPlainText(note.content || '').replace(/\s+/g, ' ').trim();
              const isFloatingThis = (floatingWindowOpen || mobileFloatingOpen) && isActive;

              return (
                <div
                  key={note.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (editingTitleId !== note.id) {
                      setActiveNoteId(note.id);
                      setMobileSidebarOpen(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && editingTitleId !== note.id) {
                      setActiveNoteId(note.id);
                      setMobileSidebarOpen(false);
                    }
                  }}
                  className="group relative rounded-xl p-2.5 transition-all cursor-pointer select-none"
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
                      {accentHex && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ background: accentHex }}
                        />
                      )}
                      {note.isPinned && (
                        <Pin size={11} style={{ color: 'var(--accent)' }} className="shrink-0" />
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
                          style={{ color: 'var(--text)', borderColor: 'var(--accent)' }}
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
                          updateAndSyncNote(note.id, { isPinned: !note.isPinned }, true);
                        }}
                        className="p-1 rounded hover:opacity-80 cursor-pointer"
                        style={{ color: note.isPinned ? 'var(--accent)' : 'var(--text-muted)' }}
                        title={note.isPinned ? 'Unpin note' : 'Pin note'}
                        aria-label="Toggle pin"
                      >
                        <Pin size={11} />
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
                    className="text-[11px] truncate mt-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {previewText || 'Empty note...'}
                  </p>

                  <div className="flex items-center justify-between gap-2 mt-1.5">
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
                    {note.expiresAt ? (
                      <TempCountdown expiresAt={note.expiresAt} compact />
                    ) : (
                      <span
                        className="text-[10px] shrink-0 flex items-center gap-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {isFloatingThis && (
                          <span style={{ color: 'var(--accent)' }} title="Currently floating">
                            ●
                          </span>
                        )}
                        {formatRelativeTime(note.updatedAt)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div
          className="px-3.5 py-2.5 border-t flex items-center justify-between text-[11px] shrink-0"
          style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}
        >
          <span>
            {notes.length} note{notes.length !== 1 ? 's' : ''}
          </span>
          <button
            type="button"
            onClick={() => setWorkspaceModalOpen(true)}
            className="font-medium hover:underline cursor-pointer"
            style={{ color: 'var(--accent)' }}
          >
            {isCloudMode ? 'Workspace settings' : 'Access anywhere'}
          </button>
        </div>
      </aside>
    </>
  );
}
