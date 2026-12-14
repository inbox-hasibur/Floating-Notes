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
import { ExternalLink, Layers, Minimize2, PictureInPicture2 } from 'lucide-react';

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
      const pip = await openDocumentPiPWindow({ width: 340, height: 240 });
      if (pip) {
        setPipSession({ win: pip.pipWindow, container: pip.container });
        setFloatingWindowOpen(true);
        return;
      }
    }

    const popup = openPopupWindow(activeNoteId, title, { width: 340, height: 240 });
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

  const handleToggleBezellessCard = useCallback(() => {
    if (pipSession) {
      closeFloatingWindow(pipSession.win);
      setPipSession(null);
      setFloatingWindowOpen(false);
    }
    if (popupRef.current) {
      closeFloatingWindow(popupRef.current);
      popupRef.current = null;
      setFloatingWindowOpen(false);
    }
    setMobileFloatingOpen(!mobileFloatingOpen);
  }, [pipSession, mobileFloatingOpen, setFloatingWindowOpen, setMobileFloatingOpen]);

  if (!activeNoteId) return null;

  const isExternalFloating = Boolean(pipSession) || floatingWindowOpen;

  return (
    <div className="flex items-center gap-1 shrink-0">
      <button
        type="button"
        onClick={handleToggleBezellessCard}
        className="hidden md:inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer"
        style={
          mobileFloatingOpen
            ? {
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                border: '1px solid color-mix(in srgb, var(--accent) 40%, transparent)',
              }
            : {
                background: 'var(--bg-alt)',
                color: 'var(--text-muted)',
                border: '1px solid var(--border)',
              }
        }
        title="Bezelless in-app floating card (zero browser header)"
        aria-label="Toggle bezelless floating card"
      >
        <Layers size={13} />
        <span className="hidden lg:inline">Card</span>
      </button>

      <button
        type="button"
        onClick={isExternalFloating || (isMobileViewport() && mobileFloatingOpen) ? handleDock : handleFloat}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer shrink-0"
        style={
          isExternalFloating || mobileFloatingOpen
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
          isExternalFloating || mobileFloatingOpen
            ? 'Dock note back into workspace'
            : pipSupported
              ? 'Float always-on-top across all apps'
              : 'Pop out floating note window'
        }
      >
        {isExternalFloating || mobileFloatingOpen ? (
          <>
            <Minimize2 size={14} />
            <span>Dock</span>
          </>
        ) : pipSupported ? (
          <>
            <PictureInPicture2 size={14} />
            <span>Float</span>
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
    </div>
  );
}
