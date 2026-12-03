import {
  inferImageMimeType,
  isAcceptedImageFile,
  isBrowserPreviewableMime,
  needsCanvasNormalization,
  validateImageSize,
} from './imageFile';

export interface AttachedImage {
  id: string;
  fileName: string;
  sizeBytes: number;
  originalMimeType: string;
  mimeType: string;
  base64: string;
  previewUrl: string | null;
  previewable: boolean;
  convertedToPng: boolean;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read image data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(blob);
  });
}

function convertDataUrlToPng(dataUrl: string, maxDimension = 2048): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = window.setTimeout(() => {
      reject(new Error('Image decoding timed out.'));
    }, 4000);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const naturalWidth = img.naturalWidth || 800;
        const naturalHeight = img.naturalHeight || 600;
        const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
        const width = Math.max(1, Math.round(naturalWidth * scale));
        const height = Math.max(1, Math.round(naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/png'));
      } catch (err) {
        reject(err instanceof Error ? err : new Error('Failed to render image to canvas.'));
      }
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      reject(new Error('Browser cannot natively preview this image format.'));
    };

    img.src = dataUrl;
  });
}

export async function processUploadedImageFile(file: File): Promise<AttachedImage> {
  if (!isAcceptedImageFile(file.name, file.type)) {
    throw new Error(
      `"${file.name}" is not a recognized image file. Upload any image format (PNG, JPG, WebP, GIF, BMP, TIFF, SVG, HEIC, AVIF, ICO, etc.).`,
    );
  }

  const sizeCheck = validateImageSize(file.size);
  if (!sizeCheck.valid) {
    throw new Error(sizeCheck.reason || 'Invalid image size.');
  }

  const originalMimeType = inferImageMimeType(file.name, file.type);
  const rawDataUrl = await readBlobAsDataUrl(file);
  const rawBase64 = rawDataUrl.includes(',') ? rawDataUrl.split(',')[1] : rawDataUrl;

  let finalMimeType = originalMimeType;
  let finalBase64 = rawBase64;
  let previewUrl: string | null = isBrowserPreviewableMime(originalMimeType) ? rawDataUrl : null;
  let previewable = Boolean(previewUrl);
  let convertedToPng = false;

  const shouldConvert = needsCanvasNormalization(originalMimeType) || file.size > 4 * 1024 * 1024;
  if (shouldConvert) {
    try {
      const pngDataUrl = await convertDataUrlToPng(rawDataUrl);
      const pngBase64 = pngDataUrl.split(',')[1];
      if (pngBase64) {
        finalMimeType = 'image/png';
        finalBase64 = pngBase64;
        previewUrl = pngDataUrl;
        previewable = true;
        convertedToPng = true;
      }
    } catch {
      // Keep raw bytes & inferred MIME (e.g., HEIC/HEIF/TIFF) for server transmission
    }
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fileName: file.name,
    sizeBytes: file.size,
    originalMimeType,
    mimeType: finalMimeType,
    base64: finalBase64,
    previewUrl,
    previewable,
    convertedToPng,
  };
}

export async function processSpecimenAsset(
  imagePath: string,
  fileName: string,
): Promise<AttachedImage> {
  const response = await fetch(imagePath);
  if (!response.ok) {
    throw new Error('Could not load the sample specimen image.');
  }
  const blob = await response.blob();
  const file = new File([blob], fileName, { type: blob.type || 'image/jpeg' });
  return processUploadedImageFile(file);
}
