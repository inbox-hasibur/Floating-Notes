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
import { ExternalLink, Minimize2, PictureInPicture2 } from 'lucide-react';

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

  // Poll popup closed state when using /floating fallback window
  useEffect(() => {
    const timer = setInterval(() => {
      if (popupRef.current?.closed) {
        popupRef.current = null;
        setFloatingWindowOpen(false);
      }
    }, 800);
    return () => clearInterval(timer);
  }, [setFloatingWindowOpen]);

  // Close PiP cleanly on pagehide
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

    // Mobile & small touch screens: open draggable/resizable in-viewport mini pad
    if (isMobileViewport()) {
      setMobileFloatingOpen(!mobileFloatingOpen);
      return;
    }

    // Close any prior floating window before opening a fresh one
    closeFloatingWindow(popupRef.current);
    if (pipSession) {
      closeFloatingWindow(pipSession.win);
      setPipSession(null);
    }

    // Primary desktop path: true OS-level Always-on-Top Document Picture-in-Picture
    if (pipSupported) {
      const pip = await openDocumentPiPWindow({ width: 380, height: 340 });
      if (pip) {
        setPipSession({ win: pip.pipWindow, container: pip.container });
        setFloatingWindowOpen(true);
        return;
      }
    }

    // Fallback path: browser popup window (/floating)
    const popup = openPopupWindow(activeNoteId, title, { width: 380, height: 340 });
    if (popup) {
      popupRef.current = popup;
      setFloatingWindowOpen(true);
    } else {
      // If browser blocked popups, fall back to in-page draggable mini pad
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
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0"
        style={
          isCurrentlyFloating
            ? {
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
              }
            : {
                background: 'var(--accent)',
                color: '#ffffff',
                border: '1px solid transparent',
              }
        }
        title={
          isCurrentlyFloating
            ? 'Dock note back into workspace'
            : pipSupported
              ? 'Pop out always-on-top window (Picture-in-Picture)'
              : 'Pop out floating note window'
        }
      >
        {isCurrentlyFloating ? (
          <>
            <Minimize2 size={14} />
            <span>Dock</span>
          </>
        ) : pipSupported ? (
          <>
            <PictureInPicture2 size={14} />
            <span>Float On Top</span>
          </>
        ) : (
          <>
            <ExternalLink size={14} />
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
