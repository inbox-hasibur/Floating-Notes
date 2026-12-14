/**
 * Client Image Compression & Clipboard/Drop Helpers
 */

const MAX_INLINE_BYTES = 140 * 1024;
const MAX_DIMENSION = 1200;

export function extractImageFiles(dt: DataTransfer | null | undefined): File[] {
  if (!dt) return [];
  const files: File[] = [];

  if (dt.items) {
    for (const item of Array.from(dt.items)) {
      if (item.kind === 'file' && item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) files.push(f);
      }
    }
  }

  if (files.length === 0 && dt.files) {
    for (const f of Array.from(dt.files)) {
      if (f.type.startsWith('image/')) {
        files.push(f);
      }
    }
  }

  return files;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image.'));
    img.src = src;
  });
}

/**
 * Convert an image File into a compact Data URL safe for localStorage & MongoDB.
 */
export async function fileToCompressedDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }

  const rawDataUrl = await readAsDataUrl(file);
  if (file.size <= MAX_INLINE_BYTES || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return rawDataUrl;
  }

  try {
    const img = await loadImage(rawDataUrl);
    let { width, height } = img;
    if (width > MAX_DIMENSION) {
      height = Math.round((height * MAX_DIMENSION) / width);
      width = MAX_DIMENSION;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawDataUrl;

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const webp = canvas.toDataURL('image/webp', 0.82);
    if (webp.startsWith('data:image/webp') && webp.length < rawDataUrl.length) {
      return webp;
    }
    const jpeg = canvas.toDataURL('image/jpeg', 0.82);
    return jpeg.length < rawDataUrl.length ? jpeg : rawDataUrl;
  } catch {
    return rawDataUrl;
  }
}
