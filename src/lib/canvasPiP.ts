/**
 * Canvas-to-Video Picture-in-Picture Engine (Mobile Cross-App Floating)
 *
 * Mobile browsers (Android Chrome / iOS Safari) do not support Document PiP,
 * but they allow <video> Picture-in-Picture over other apps.
 * Renders the active note onto an offscreen canvas stream and enters OS video PiP.
 */

export interface CanvasPiPSession {
  update: (title: string, plainText: string, accentHex?: string | null, isDark?: boolean) => void;
  close: () => Promise<void>;
}

let activeGlobalSession: CanvasPiPSession | null = null;
const pipListeners = new Set<(active: boolean) => void>();

function notifyPiPListeners(active: boolean) {
  pipListeners.forEach((fn) => fn(active));
}

export function isGlobalCanvasPiPActive(): boolean {
  return Boolean(activeGlobalSession);
}

export function subscribeGlobalCanvasPiP(cb: (active: boolean) => void): () => void {
  pipListeners.add(cb);
  return () => {
    pipListeners.delete(cb);
  };
}

export function isVideoPiPSupported(): boolean {
  if (typeof document === 'undefined') return false;
  const testVideo = document.createElement('video') as HTMLVideoElement & {
    webkitSetPresentationMode?: (mode: string) => void;
  };
  return Boolean(
    (document.pictureInPictureEnabled && typeof testVideo.requestPictureInPicture === 'function') ||
      typeof testVideo.webkitSetPresentationMode === 'function'
  );
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const result: string[] = [];
  const paragraphs = (text || 'Empty note...').split('\n');

  for (const para of paragraphs) {
    if (!para.trim()) {
      result.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) result.push(current);
        current = word;
      }
    }
    if (current) result.push(current);
  }
  return result;
}

function drawNoteFrame(
  canvas: HTMLCanvasElement,
  title: string,
  plainText: string,
  accentHex: string | null,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const bg = isDark ? '#09090b' : '#ffffff';
  const fg = isDark ? '#fafafa' : '#09090b';
  const muted = isDark ? '#a1a1aa' : '#71717a';
  const accent = accentHex || (isDark ? '#fafafa' : '#09090b');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 5);

  // Title
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const safeTitle = (title || 'Untitled Note').slice(0, 42);
  ctx.fillText(safeTitle, 28, 48, w - 56);

  // Divider
  ctx.fillStyle = isDark ? '#242429' : '#e4e4e7';
  ctx.fillRect(28, 64, w - 56, 1.5);

  // Wrapped body lines
  ctx.fillStyle = plainText.trim() ? fg : muted;
  ctx.font = '21px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const lines = wrapLines(ctx, plainText, w - 56);
  let y = 100;
  const lineHeight = 30;
  for (const line of lines) {
    if (y > h - 34) {
      ctx.fillStyle = muted;
      ctx.fillText('...', 28, h - 18);
      break;
    }
    ctx.fillText(line, 28, y, w - 56);
    y += lineHeight;
  }

  // Subtle bottom hint
  ctx.fillStyle = muted;
  ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('FloatNote · Keep Chrome open in background to float', 28, h - 16);
}

/**
 * Start an OS-level video Picture-in-Picture session displaying the active note.
 */
export async function startCanvasPiPSession(
  initialTitle: string,
  initialPlainText: string,
  accentHex: string | null,
  isDark: boolean,
  onExit: () => void
): Promise<CanvasPiPSession | null> {
  if (!isVideoPiPSupported()) return null;

  let latestState = {
    title: initialTitle,
    plainText: initialPlainText,
    accentHex,
    isDark,
  };

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  drawNoteFrame(canvas, initialTitle, initialPlainText, accentHex, isDark);

  const stream = canvas.captureStream(4);
  const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };

  const video = document.createElement('video') as HTMLVideoElement & {
    webkitSetPresentationMode?: (mode: string) => void;
    webkitPresentationMode?: string;
  };
  video.muted = true;
  video.playsInline = true;
  video.autoplay = true;
  video.srcObject = stream;
  video.style.position = 'fixed';
  video.style.width = '1px';
  video.style.height = '1px';
  video.style.opacity = '0';
  video.style.pointerEvents = 'none';
  document.body.appendChild(video);

  // Redraw initial frame after attaching srcObject + maintain gentle heartbeat so Android Chrome keeps frames active
  drawNoteFrame(canvas, latestState.title, latestState.plainText, latestState.accentHex, latestState.isDark);
  track?.requestFrame?.();
  const heartbeat = setInterval(() => {
    drawNoteFrame(canvas, latestState.title, latestState.plainText, latestState.accentHex, latestState.isDark);
    track?.requestFrame?.();
  }, 1000);

  const cleanup = () => {
    clearInterval(heartbeat);
    stream.getTracks().forEach((t) => t.stop());
    if (video.parentNode) video.parentNode.removeChild(video);
  };

  video.addEventListener('leavepictureinpicture', () => {
    cleanup();
    onExit();
  });

  try {
    await video.play();
    if (typeof video.requestPictureInPicture === 'function') {
      await video.requestPictureInPicture();
    } else if (typeof video.webkitSetPresentationMode === 'function') {
      video.webkitSetPresentationMode('picture-in-picture');
    } else {
      cleanup();
      return null;
    }
  } catch {
    cleanup();
    return null;
  }

  return {
    update: (title, plainText, nextAccent = null, nextDark = true) => {
      latestState = { title, plainText, accentHex: nextAccent, isDark: nextDark };
      drawNoteFrame(canvas, title, plainText, nextAccent, nextDark);
      track?.requestFrame?.();
    },
    close: async () => {
      try {
        if (document.pictureInPictureElement === video) {
          await document.exitPictureInPicture();
        } else if (
          typeof video.webkitSetPresentationMode === 'function' &&
          video.webkitPresentationMode === 'picture-in-picture'
        ) {
          video.webkitSetPresentationMode('inline');
        }
      } catch {}
      cleanup();
    },
  };
}

export async function openGlobalCanvasPiP(
  title: string,
  plainText: string,
  accentHex: string | null,
  isDark: boolean
): Promise<boolean> {
  if (activeGlobalSession) {
    activeGlobalSession.update(title, plainText, accentHex, isDark);
    return true;
  }
  const session = await startCanvasPiPSession(title, plainText, accentHex, isDark, () => {
    activeGlobalSession = null;
    notifyPiPListeners(false);
  });
  if (!session) return false;
  activeGlobalSession = session;
  notifyPiPListeners(true);
  return true;
}

export function updateGlobalCanvasPiP(
  title: string,
  plainText: string,
  accentHex: string | null,
  isDark: boolean
): void {
  activeGlobalSession?.update(title, plainText, accentHex, isDark);
}

export async function closeGlobalCanvasPiP(): Promise<void> {
  if (!activeGlobalSession) return;
  const session = activeGlobalSession;
  activeGlobalSession = null;
  notifyPiPListeners(false);
  await session.close();
}
