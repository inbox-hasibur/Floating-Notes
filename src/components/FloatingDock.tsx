'use client';

import { useState, useRef, useCallback, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from 'next-themes';
import { useNoteStore } from '@/store/useNoteStore';
import { htmlToPlainText } from '@/lib/exporter';
import { getNoteAccentHex } from '@/lib/noteColors';
import {
  closeGlobalCanvasPiP,
  isGlobalCanvasPiPActive,
  isVideoPiPSupported,
  openGlobalCanvasPiP,
  subscribeGlobalCanvasPiP,
  updateGlobalCanvasPiP,
} from '@/lib/canvasPiP';
import {
  broadcastSyncEvent,
  closeFloatingWindow,
  isDocumentPiPSupported,
  isMobileViewport,
  openDocumentPiPWindow,
  openPopupWindow,
  subscribeSyncEvents,
} from '@/lib/floating';
import FloatingPiPContent from './FloatingPiPContent';
import { ExternalLink, Layers, Minimize2, Pin } from 'lucide-react';

export default function FloatingDock() {
  const {
    notes,
    activeNoteId,
    setActiveNoteId,
    floatingWindowOpen,
    mobileFloatingOpen,
    setFloatingWindowOpen,
    setMobileFloatingOpen,
  } = useNoteStore();

  const { resolvedTheme } = useTheme();
  const activeNote = notes.find((n) => n.id === activeNoteId);
  const openPopupsRef = useRef<Map<string, Window>>(new Map());
  const [openPopupIds, setOpenPopupIds] = useState<string[]>([]);
  const [repinNoteId, setRepinNoteId] = useState<string | null>(null);
  const [videoPipActive, setVideoPipActive] = useState(() => isGlobalCanvasPiPActive());
  const [pipSession, setPipSession] = useState<{
    win: Window;
    container: HTMLElement;
  } | null>(null);

  useEffect(() => {
    return subscribeGlobalCanvasPiP(setVideoPipActive);
  }, []);

  const pipSupported = useSyncExternalStore(
    () => () => {},
    () => isDocumentPiPSupported(),
    () => false
  );

  const syncFloatingState = useCallback(
    (nextIds: string[], hasPip: boolean) => {
      setOpenPopupIds(nextIds);
      setFloatingWindowOpen(hasPip || nextIds.length > 0);
    },
    [setFloatingWindowOpen]
  );

  const registerPopup = useCallback(
    (noteId: string, popup: Window) => {
      openPopupsRef.current.set(noteId, popup);
      setOpenPopupIds((prev) => {
        const next = prev.includes(noteId) ? prev : [...prev, noteId];
        setFloatingWindowOpen(true);
        return next;
      });
    },
    [setFloatingWindowOpen]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      let removedAny = false;
      openPopupsRef.current.forEach((win, id) => {
        if (win.closed) {
          openPopupsRef.current.delete(id);
          removedAny = true;
        }
      });
      if (removedAny) {
        const trackedIds = Array.from(openPopupsRef.current.keys());
        syncFloatingState(trackedIds, Boolean(pipSession));
      }
    }, 800);
    return () => clearInterval(timer);
  }, [pipSession, syncFloatingState]);

  useEffect(() => {
    return subscribeSyncEvents((msg) => {
      if (msg.type === 'popup-opened' && msg.noteId) {
        setOpenPopupIds((prev) => (prev.includes(msg.noteId) ? prev : [...prev, msg.noteId]));
        setFloatingWindowOpen(true);
      } else if (msg.type === 'popup-closed' && msg.noteId) {
        openPopupsRef.current.delete(msg.noteId);
        setOpenPopupIds((prev) => {
          const next = prev.filter((id) => id !== msg.noteId);
          if (next.length === 0 && !pipSession) {
            setFloatingWindowOpen(false);
          }
          return next;
        });
        setRepinNoteId((curr) => (curr === msg.noteId ? null : curr));
      } else if (msg.type === 'request-repin' && msg.noteId) {
        setRepinNoteId(msg.noteId);
      }
    });
  }, [pipSession, setFloatingWindowOpen]);

  useEffect(() => {
    if (!pipSession) return;
    const handleClose = () => {
      setPipSession(null);
      if (openPopupsRef.current.size === 0) {
        setFloatingWindowOpen(false);
      }
    };
    pipSession.win.addEventListener('pagehide', handleClose);
    return () => {
      pipSession.win.removeEventListener('pagehide', handleClose);
    };
  }, [pipSession, setFloatingWindowOpen]);

  const handleDock = useCallback(() => {
    if (pipSession) {
      closeFloatingWindow(pipSession.win);
      setPipSession(null);
    }
    void closeGlobalCanvasPiP();
    openPopupsRef.current.forEach((win) => closeFloatingWindow(win));
    openPopupsRef.current.clear();
    broadcastSyncEvent({ type: 'close-popup', noteId: '' });
    setOpenPopupIds([]);
    setRepinNoteId(null);
    setFloatingWindowOpen(false);
    setMobileFloatingOpen(false);
  }, [pipSession, setFloatingWindowOpen, setMobileFloatingOpen]);

  const handleUnpinFromPiP = useCallback(() => {
    if (!activeNoteId) return;
    const activeNote = notes.find((n) => n.id === activeNoteId);
    const title = activeNote?.title || 'Note';

    const win = pipSession?.win;
    const width = win && !win.closed ? Math.max(260, win.innerWidth) : 350;
    const height = win && !win.closed ? Math.max(180, win.innerHeight) : 270;
    const left = win && !win.closed ? win.screenX : undefined;
    const top = win && !win.closed ? win.screenY : undefined;

    const popup = openPopupWindow(activeNoteId, title, { width, height, left, top });
    if (popup) {
      registerPopup(activeNoteId, popup);
      if (pipSession) {
        closeFloatingWindow(pipSession.win);
        setPipSession(null);
      }
    }
  }, [activeNoteId, notes, pipSession, registerPopup]);

  const handleRepinFromPopup = useCallback(async () => {
    const targetId = repinNoteId;
    if (!targetId) return;

    setRepinNoteId(null);
    setActiveNoteId(targetId);

    if (pipSession && !pipSession.win.closed) {
      const existingPopup = openPopupsRef.current.get(targetId);
      if (existingPopup) {
        closeFloatingWindow(existingPopup);
        openPopupsRef.current.delete(targetId);
      }
      broadcastSyncEvent({ type: 'close-popup', noteId: targetId });
      setOpenPopupIds((prev) => prev.filter((id) => id !== targetId));
      return;
    }

    if (pipSupported) {
      const pip = await openDocumentPiPWindow({ width: 350, height: 270 });
      if (pip) {
        setPipSession({ win: pip.pipWindow, container: pip.container });
        setFloatingWindowOpen(true);
        const existingPopup = openPopupsRef.current.get(targetId);
        if (existingPopup) {
          closeFloatingWindow(existingPopup);
          openPopupsRef.current.delete(targetId);
        }
        broadcastSyncEvent({ type: 'close-popup', noteId: targetId });
        setOpenPopupIds((prev) => prev.filter((id) => id !== targetId));
      }
    }
  }, [pipSession, pipSupported, repinNoteId, setActiveNoteId, setFloatingWindowOpen]);

  const handleOpenExtraWindow = useCallback(() => {
    if (!activeNoteId || isMobileViewport()) return;

    // Pick another unfloated note when PiP already holds the active note, otherwise float active note
    const targetNote =
      (pipSession
        ? notes.find((n) => n.id !== activeNoteId && !openPopupIds.includes(n.id))
        : undefined) || notes.find((n) => n.id === activeNoteId);

    if (!targetNote) return;

    const offset = (openPopupIds.length + (pipSession ? 1 : 0)) * 34;
    const width = 350;
    const height = 270;
    const left = Math.max(20, Math.round(screen.width - width - 28 - offset));
    const top = Math.max(20, Math.round(screen.height - height - 90 - offset));

    const popup = openPopupWindow(targetNote.id, targetNote.title || 'Note', {
      width,
      height,
      left,
      top,
    });
    if (popup) {
      registerPopup(targetNote.id, popup);
    }
  }, [activeNoteId, notes, openPopupIds, pipSession, registerPopup]);

  const handleFloat = useCallback(async () => {
    if (!activeNoteId) return;
    const activeNote = notes.find((n) => n.id === activeNoteId);
    const title = activeNote?.title || 'Note';

    if (isMobileViewport()) {
      if (mobileFloatingOpen || videoPipActive) {
        void closeGlobalCanvasPiP();
        setMobileFloatingOpen(false);
        return;
      }
      if (isVideoPiPSupported()) {
        const launched = await openGlobalCanvasPiP(
          title,
          htmlToPlainText(activeNote?.content || ''),
          getNoteAccentHex(activeNote?.color),
          resolvedTheme !== 'light'
        );
        if (launched) {
          setMobileFloatingOpen(false);
          return;
        }
      }
      setMobileFloatingOpen(true);
      return;
    }

    if (pipSession) {
      closeFloatingWindow(pipSession.win);
      setPipSession(null);
    }
    setMobileFloatingOpen(false);
    setRepinNoteId(null);

    if (pipSupported) {
      const pip = await openDocumentPiPWindow({ width: 350, height: 270 });
      if (pip) {
        const dupPopup = openPopupsRef.current.get(activeNoteId);
        if (dupPopup) {
          closeFloatingWindow(dupPopup);
          openPopupsRef.current.delete(activeNoteId);
          setOpenPopupIds((prev) => prev.filter((id) => id !== activeNoteId));
        }
        broadcastSyncEvent({ type: 'close-popup', noteId: activeNoteId });
        setPipSession({ win: pip.pipWindow, container: pip.container });
        setFloatingWindowOpen(true);
        return;
      }
    }

    const popup = openPopupWindow(activeNoteId, title, { width: 350, height: 270 });
    if (popup) {
      registerPopup(activeNoteId, popup);
    } else {
      setMobileFloatingOpen(true);
    }
  }, [
    activeNoteId,
    notes,
    mobileFloatingOpen,
    pipSession,
    pipSupported,
    registerPopup,
    resolvedTheme,
    setFloatingWindowOpen,
    setMobileFloatingOpen,
    videoPipActive,
  ]);

  useEffect(() => {
    if (!activeNote) return;
    updateGlobalCanvasPiP(
      activeNote.title,
      htmlToPlainText(activeNote.content || ''),
      getNoteAccentHex(activeNote.color),
      resolvedTheme !== 'light'
    );
  }, [activeNote, resolvedTheme]);

  if (!activeNoteId) return null;

  const isCurrentlyFloating =
    Boolean(pipSession) ||
    openPopupIds.length > 0 ||
    floatingWindowOpen ||
    mobileFloatingOpen ||
    videoPipActive;
  const totalWindows = (pipSession ? 1 : 0) + openPopupIds.length;

  return (
    <>
      <div className="inline-flex items-center gap-1 shrink-0">
        {repinNoteId && (
          <button
            type="button"
            onClick={handleRepinFromPopup}
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-opacity cursor-pointer shrink-0 animate-pulse"
            style={{
              background: 'var(--text)',
              color: 'var(--bg)',
            }}
            title="Pin the unpinned floating note back Always-on-Top"
          >
            <Pin size={12} />
            <span>Pin on top</span>
          </button>
        )}

        <button
          type="button"
          onClick={isCurrentlyFloating ? handleDock : handleFloat}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0"
          style={
            isCurrentlyFloating
              ? {
                  background: 'var(--text)',
                  color: 'var(--bg)',
                  border: '1px solid var(--text)',
                }
              : {
                  background: 'var(--bg-alt)',
                  color: 'var(--text)',
                  border: '1px solid var(--border-strong)',
                }
          }
          title={
            isCurrentlyFloating
              ? 'Dock floating windows back into workspace'
              : pipSupported
                ? 'Float always-on-top everywhere'
                : 'Float note in separate window'
          }
        >
          {isCurrentlyFloating ? (
            <>
              <Minimize2 size={13} />
              <span>{totalWindows > 1 ? `Dock (${totalWindows})` : 'Dock'}</span>
            </>
          ) : (
            <>
              <Layers size={13} />
              <span>Float</span>
            </>
          )}
        </button>

        {isCurrentlyFloating && (
          <button
            type="button"
            onClick={handleOpenExtraWindow}
            className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg text-xs transition-colors cursor-pointer shrink-0"
            style={{
              background: 'var(--bg-alt)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border)',
            }}
            title="Open another floating note window (2+ windows)"
          >
            <ExternalLink size={13} />
          </button>
        )}
      </div>

      {pipSession &&
        createPortal(
          <FloatingPiPContent
            onDock={handleDock}
            onUnpin={handleUnpinFromPiP}
            pipWindow={pipSession.win}
          />,
          pipSession.container
        )}
    </>
  );
}
