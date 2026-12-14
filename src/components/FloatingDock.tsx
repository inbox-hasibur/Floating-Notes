'use client';

import { useState, useRef, useCallback, useEffect, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useNoteStore } from '@/store/useNoteStore';
import {
  closeFloatingWindow,
  isDocumentPiPSupported,
  isMobileViewport,
  openDocumentPiPWindow,
  openPopupWindow,
} from '@/lib/floating';
import FloatingPiPContent from './FloatingPiPContent';
import { Layers, Minimize2 } from 'lucide-react';

export default function FloatingDock() {
  const {
    notes,
    activeNoteId,
    floatingWindowOpen,
    mobileFloatingOpen,
    setFloatingWindowOpen,
    setMobileFloatingOpen,
  } = useNoteStore();

  const popupRef = useRef<Window | null>(null);
  const [pipSession, setPipSession] = useState<{
    win: Window;
    container: HTMLElement;
  } | null>(null);
  const pipSupported = useSyncExternalStore(
    () => () => {},
    () => isDocumentPiPSupported(),
    () => false
  );

  useEffect(() => {
    const timer = setInterval(() => {
      if (popupRef.current?.closed) {
        popupRef.current = null;
        setFloatingWindowOpen(false);
      }
    }, 800);
    return () => clearInterval(timer);
  }, [setFloatingWindowOpen]);

  useEffect(() => {
    if (!pipSession) return;
    const handleClose = () => {
      setPipSession(null);
      setFloatingWindowOpen(false);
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
    if (popupRef.current) {
      closeFloatingWindow(popupRef.current);
      popupRef.current = null;
    }
    setFloatingWindowOpen(false);
    setMobileFloatingOpen(false);
  }, [pipSession, setFloatingWindowOpen, setMobileFloatingOpen]);

  const handleFloat = useCallback(async () => {
    if (!activeNoteId) return;
    const activeNote = notes.find((n) => n.id === activeNoteId);
    const title = activeNote?.title || 'Note';

    if (isMobileViewport()) {
      setMobileFloatingOpen(!mobileFloatingOpen);
      return;
    }

    closeFloatingWindow(popupRef.current);
    if (pipSession) {
      closeFloatingWindow(pipSession.win);
      setPipSession(null);
    }
    setMobileFloatingOpen(false);

    if (pipSupported) {
      const pip = await openDocumentPiPWindow({ width: 350, height: 270 });
      if (pip) {
        setPipSession({ win: pip.pipWindow, container: pip.container });
        setFloatingWindowOpen(true);
        return;
      }
    }

    const popup = openPopupWindow(activeNoteId, title, { width: 350, height: 270 });
    if (popup) {
      popupRef.current = popup;
      setFloatingWindowOpen(true);
    } else {
      setMobileFloatingOpen(true);
    }
  }, [
    activeNoteId,
    notes,
    mobileFloatingOpen,
    pipSession,
    pipSupported,
    setFloatingWindowOpen,
    setMobileFloatingOpen,
  ]);

  if (!activeNoteId) return null;

  const isCurrentlyFloating = Boolean(pipSession) || floatingWindowOpen || mobileFloatingOpen;

  return (
    <>
      <button
        type="button"
        onClick={isCurrentlyFloating ? handleDock : handleFloat}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0"
        style={
          isCurrentlyFloating
            ? {
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
              }
            : {
                background: 'var(--bg-alt)',
                color: 'var(--text)',
                border: '1px solid var(--border-strong)',
              }
        }
        title={
          isCurrentlyFloating
            ? 'Dock note back into workspace'
            : pipSupported
              ? 'Float always-on-top everywhere'
              : 'Float note in separate window'
        }
      >
        {isCurrentlyFloating ? (
          <>
            <Minimize2 size={13} />
            <span>Dock</span>
          </>
        ) : (
          <>
            <Layers size={13} />
            <span>Float</span>
          </>
        )}
      </button>

      {pipSession &&
        createPortal(
          <FloatingPiPContent onDock={handleDock} pipWindow={pipSession.win} />,
          pipSession.container
        )}
    </>
  );
}
