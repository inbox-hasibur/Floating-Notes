/**
 * Floating Window Engine
 *
 * Powers the FIFA-style always-on-top experience using:
 * 1. Document Picture-in-Picture API (true OS-level always-on-top window in Chromium)
 * 2. Browser Popup Window fallback (/floating) for non-PiP desktop browsers
 * 3. BroadcastChannel + localStorage cross-window synchronization
 */

export interface FloatingWindowConfig {
  width: number;
  height: number;
  left?: number;
  top?: number;
}

export interface DocumentPiPResult {
  pipWindow: Window;
  container: HTMLElement;
}

export interface SyncBroadcastMessage {
  type: 'note-updated' | 'note-switched' | 'popup-closed';
  noteId: string;
  title?: string;
  content?: string;
  updatedAt?: number;
}

const BROADCAST_CHANNEL_NAME = 'floatnote-sync';

/**
 * Check if the browser supports the Document Picture-in-Picture API.
 */
export function isDocumentPiPSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'documentPictureInPicture' in window &&
    typeof (window as unknown as { documentPictureInPicture?: { requestWindow?: unknown } })
      .documentPictureInPicture?.requestWindow === 'function'
  );
}

/**
 * Detect narrow/touch viewports where desktop PiP/popups are unavailable or awkward.
 */
export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  );
}

/**
 * Copy all stylesheets and theme classes from the host document into a Document PiP window.
 */
function copyStylesToWindow(targetWin: Window): void {
  const srcDoc = document;
  const dstDoc = targetWin.document;

  const base = dstDoc.createElement('base');
  base.href = window.location.origin + '/';
  dstDoc.head.appendChild(base);

  dstDoc.documentElement.className = srcDoc.documentElement.className;
  dstDoc.documentElement.style.colorScheme = srcDoc.documentElement.style.colorScheme;

  Array.from(srcDoc.styleSheets).forEach((sheet) => {
    try {
      const cssRules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n');
      const style = dstDoc.createElement('style');
      style.textContent = cssRules;
      dstDoc.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = dstDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        dstDoc.head.appendChild(link);
      }
    }
  });
}

/**
 * Open a true OS-level Always-on-Top Document Picture-in-Picture window
 * and return its Window + mount container for React createPortal.
 */
export async function openDocumentPiPWindow(
  config: FloatingWindowConfig = { width: 380, height: 320 }
): Promise<DocumentPiPResult | null> {
  if (!isDocumentPiPSupported()) return null;

  try {
    const dpip = (
      window as unknown as {
        documentPictureInPicture: {
          requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;

    const pipWindow = await dpip.requestWindow({
      width: config.width,
      height: config.height,
    });

    pipWindow.document.title = 'FloatNote (Always on Top)';
    copyStylesToWindow(pipWindow);

    pipWindow.document.body.style.margin = '0';
    pipWindow.document.body.style.padding = '0';
    pipWindow.document.body.style.height = '100vh';
    pipWindow.document.body.style.overflow = 'hidden';

    const container = pipWindow.document.createElement('div');
    container.id = 'floatnote-pip-root';
    container.style.height = '100%';
    container.style.width = '100%';
    pipWindow.document.body.appendChild(container);

    return { pipWindow, container };
  } catch {
    return null;
  }
}

/**
 * Fallback: open a minimal standalone popup window for browsers without Document PiP.
 */
export function openPopupWindow(
  noteId: string,
  noteTitle: string,
  config: FloatingWindowConfig = { width: 380, height: 320 }
): Window | null {
  const { width, height } = config;
  const left = config.left ?? Math.max(20, Math.round(screen.width - width - 28));
  const top = config.top ?? Math.max(20, Math.round(screen.height - height - 90));

  const features = [
    `width=${width}`,
    `height=${height}`,
    `left=${left}`,
    `top=${top}`,
    'menubar=no',
    'toolbar=no',
    'location=no',
    'status=no',
    'resizable=yes',
    'scrollbars=no',
    'popup=1',
  ].join(',');

  return window.open(
    `/floating?noteId=${encodeURIComponent(noteId)}&title=${encodeURIComponent(noteTitle)}`,
    `float-${noteId}`,
    features
  );
}

export function closeFloatingWindow(win: Window | null): void {
  try {
    if (win && !win.closed) win.close();
  } catch {}
}

/**
 * Broadcast a note change across same-origin tabs/popups.
 */
export function broadcastSyncEvent(message: SyncBroadcastMessage): void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    ch.postMessage(message);
    ch.close();
  } catch {}
}

/**
 * Subscribe to cross-window note sync messages.
 */
export function subscribeSyncEvents(
  handler: (message: SyncBroadcastMessage) => void
): () => void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) {
    return () => {};
  }
  const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  ch.onmessage = (event: MessageEvent<SyncBroadcastMessage>) => {
    if (event.data) handler(event.data);
  };
  return () => ch.close();
}
