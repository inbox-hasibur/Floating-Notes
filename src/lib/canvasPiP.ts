/**
 * Canvas-to-Video Picture-in-Picture Engine (Mobile Cross-App Floating)
 *
 * Mobile browsers (Android Chrome / iOS Safari) do not support Document PiP,
 * but they DO allow <video> Picture-in-Picture over other apps.
 * This utility renders the active note onto an offscreen canvas stream and
 * enters native OS video PiP so the note can float outside the browser.
 */

export interface CanvasPiPSession {
  update: (title: string, plainText: string, accentHex?: string | null, isDark?: boolean) => void;
  close: () => Promise<void>;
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
  const bg = isDark ? '#181d26' : '#ffffff';
  const fg = isDark ? '#e6eaf0' : '#0f172a';
  const muted = isDark ? '#8b95a7' : '#64748b';
  const accent = accentHex || '#3b82f6';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top accent bar
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 6);

  // Title
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const safeTitle = (title || 'Untitled Note').slice(0, 42);
  ctx.fillText(safeTitle, 28, 48, w - 56);

  // Divider
  ctx.fillStyle = isDark ? '#232a36' : '#e2e8f0';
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

  // Subtle corner brand watermark
  ctx.fillStyle = muted;
  ctx.font = '14px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  ctx.fillText('FloatNote (Read-only PiP)', 28, h - 16);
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

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  drawNoteFrame(canvas, initialTitle, initialPlainText, accentHex, isDark);

  const stream = canvas.captureStream(2);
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

  const cleanup = () => {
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
      drawNoteFrame(canvas, title, plainText, nextAccent, nextDark);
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
