/**
 * Floating Window Engine
 *
 * Powers the always-on-top experience across all apps using:
 * 1. Document Picture-in-Picture API (OS-level always-on-top window in Chromium)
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
  type:
    | 'note-updated'
    | 'note-switched'
    | 'popup-opened'
    | 'popup-closed'
    | 'request-repin'
    | 'close-popup'
    | 'theme-changed';
  noteId: string;
  title?: string;
  content?: string;
  updatedAt?: number;
  theme?: 'light' | 'dark';
}

const BROADCAST_CHANNEL_NAME = 'floatnote-sync';

export function isDocumentPiPSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'documentPictureInPicture' in window &&
    typeof (window as unknown as { documentPictureInPicture?: { requestWindow?: unknown } })
      .documentPictureInPicture?.requestWindow === 'function'
  );
}

export interface AndroidFloatBridgeApi {
  openFloatingNote?: (noteId: string, title: string) => void;
  closeFloatingNote?: () => void;
  hasOverlayPermission?: () => boolean;
  requestOverlayPermission?: () => void;
  setThemeMode?: (isDark: boolean) => void;
}

export function getAndroidBridge(): AndroidFloatBridgeApi | null {
  if (typeof window === 'undefined') return null;
  const bridge = (window as unknown as { AndroidFloatBridge?: AndroidFloatBridgeApi })
    .AndroidFloatBridge;
  return bridge && typeof bridge.openFloatingNote === 'function' ? bridge : null;
}

export function launchAndroidOverlay(noteId: string, title: string): boolean {
  const bridge = getAndroidBridge();
  if (!bridge?.openFloatingNote) return false;
  bridge.openFloatingNote(noteId, title);
  return true;
}

export function isMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  );
}

export function applyThemeToWindow(targetWin: Window, mode: 'light' | 'dark'): void {
  try {
    const docEl = targetWin.document.documentElement;
    docEl.classList.remove('light', 'dark');
    docEl.classList.add(mode);
    docEl.style.setProperty('color-scheme', mode);
  } catch {}
}

function copyStylesToWindow(targetWin: Window): void {
  const srcDoc = document;
  const dstDoc = targetWin.document;

  const base = dstDoc.createElement('base');
  base.href = window.location.origin + '/';
  dstDoc.head.appendChild(base);

  dstDoc.documentElement.className = srcDoc.documentElement.className;
  dstDoc.documentElement.style.colorScheme = srcDoc.documentElement.style.colorScheme;
  dstDoc.body.className = srcDoc.body.className;

  // Clone exact <link rel="stylesheet"> and <style> elements so Tailwind v4 + KaTeX render identically
  srcDoc.head.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
    if (node.tagName === 'STYLE' && !node.textContent?.trim()) {
      try {
        const sheet = (node as HTMLStyleElement).sheet;
        if (sheet) {
          const cssRules = Array.from(sheet.cssRules)
            .map((rule) => rule.cssText)
            .join('\n');
          const style = dstDoc.createElement('style');
          style.textContent = cssRules;
          dstDoc.head.appendChild(style);
          return;
        }
      } catch {}
    }
    dstDoc.head.appendChild(node.cloneNode(true));
  });
}

/**
 * Open an Always-on-Top Document Picture-in-Picture window.
 */
export async function openDocumentPiPWindow(
  config: FloatingWindowConfig = { width: 350, height: 270 }
): Promise<DocumentPiPResult | null> {
  if (!isDocumentPiPSupported()) return null;

  try {
    const dpip = (
      window as unknown as {
        documentPictureInPicture: {
          requestWindow: (opts: {
            width: number;
            height: number;
            disallowReturnToOpener?: boolean;
          }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;

    const pipWindow = await dpip.requestWindow({
      width: config.width,
      height: config.height,
      disallowReturnToOpener: true,
    });

    pipWindow.document.title = 'FloatingNote';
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
  config: FloatingWindowConfig = { width: 350, height: 270 }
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

export function broadcastSyncEvent(message: SyncBroadcastMessage): void {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return;
  try {
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    ch.postMessage(message);
    ch.close();
  } catch {}
}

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
