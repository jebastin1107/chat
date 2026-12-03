export const MAX_IMAGE_BYTES = 18 * 1024 * 1024; // 18 MB

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jfif: 'image/jpeg',
  pjpeg: 'image/jpeg',
  pjp: 'image/jpeg',
  png: 'image/png',
  apng: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  bmp: 'image/bmp',
  dib: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  svg: 'image/svg+xml',
  svgz: 'image/svg+xml',
  avif: 'image/avif',
  heic: 'image/heic',
  heif: 'image/heif',
  ico: 'image/x-icon',
  cur: 'image/x-icon',
  raw: 'image/x-raw',
  dng: 'image/x-adobe-dng',
  cr2: 'image/x-canon-cr2',
  nef: 'image/x-nikon-nef',
  arw: 'image/x-sony-arw',
};

const MIME_NORMALIZATION_MAP: Record<string, string> = {
  'image/jpg': 'image/jpeg',
  'image/pjpeg': 'image/jpeg',
  'image/x-png': 'image/png',
  'image/x-ms-bmp': 'image/bmp',
  'image/x-bmp': 'image/bmp',
  'image/vnd.microsoft.icon': 'image/x-icon',
};

const GEMINI_DIRECT_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/heic',
  'image/heif',
]);

export function getFileExtension(fileName: string): string {
  const trimmed = fileName.trim().toLowerCase();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0 || lastDot === trimmed.length - 1) {
    return '';
  }
  return trimmed.slice(lastDot + 1);
}

export function inferImageMimeType(fileName: string, browserMimeType?: string): string {
  const rawMime = (browserMimeType ?? '').trim().toLowerCase().split(';')[0];
  if (rawMime) {
    if (MIME_NORMALIZATION_MAP[rawMime]) {
      return MIME_NORMALIZATION_MAP[rawMime];
    }
    if (rawMime.startsWith('image/')) {
      return rawMime;
    }
  }

  const ext = getFileExtension(fileName);
  if (ext && EXTENSION_MIME_MAP[ext]) {
    return EXTENSION_MIME_MAP[ext];
  }

  return 'application/octet-stream';
}

export function isAcceptedImageFile(fileName: string, browserMimeType?: string): boolean {
  const inferred = inferImageMimeType(fileName, browserMimeType);
  return inferred.startsWith('image/');
}

export function needsCanvasNormalization(mimeType: string): boolean {
  const normalized = mimeType.trim().toLowerCase();
  return normalized.startsWith('image/') && !GEMINI_DIRECT_MIME_TYPES.has(normalized);
}

export function isBrowserPreviewableMime(mimeType: string): boolean {
  const normalized = mimeType.trim().toLowerCase();
  return [
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/gif',
    'image/bmp',
    'image/svg+xml',
    'image/avif',
    'image/x-icon',
  ].includes(normalized);
}

export function validateImageSize(bytes: number, maxBytes: number = MAX_IMAGE_BYTES): {
  valid: boolean;
  reason?: string;
} {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return { valid: false, reason: 'The selected image file appears to be empty.' };
  }
  if (bytes > maxBytes) {
    return {
      valid: false,
      reason: `Image exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB upload limit.`,
    };
  }
  return { valid: true };
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatMimeBadge(mimeType: string, fileName: string): string {
  const ext = getFileExtension(fileName);
  if (ext) return ext.toUpperCase();
  if (mimeType.includes('/')) {
    return mimeType.split('/')[1].replace('+xml', '').replace('x-', '').toUpperCase();
  }
  return 'IMAGE';
}
