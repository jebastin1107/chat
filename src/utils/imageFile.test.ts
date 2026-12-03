import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatFileSize,
  formatMimeBadge,
  inferImageMimeType,
  isAcceptedImageFile,
  needsCanvasNormalization,
  validateImageSize,
} from './imageFile.ts';

test('infers MIME types for standard and exotic image extensions', () => {
  assert.equal(inferImageMimeType('leaf.png', ''), 'image/png');
  assert.equal(inferImageMimeType('leaf.JPG', ''), 'image/jpeg');
  assert.equal(inferImageMimeType('leaf.jfif', ''), 'image/jpeg');
  assert.equal(inferImageMimeType('leaf.webp', ''), 'image/webp');
  assert.equal(inferImageMimeType('leaf.bmp', ''), 'image/bmp');
  assert.equal(inferImageMimeType('leaf.tiff', ''), 'image/tiff');
  assert.equal(inferImageMimeType('leaf.heic', ''), 'image/heic');
  assert.equal(inferImageMimeType('leaf.svg', ''), 'image/svg+xml');
  assert.equal(inferImageMimeType('leaf.avif', ''), 'image/avif');
  assert.equal(inferImageMimeType('leaf.ico', ''), 'image/x-icon');
  assert.equal(inferImageMimeType('leaf.dng', ''), 'image/x-adobe-dng');
});

test('normalizes browser-provided MIME aliases and accepts any image file', () => {
  assert.equal(inferImageMimeType('sample.jpg', 'image/jpg'), 'image/jpeg');
  assert.equal(inferImageMimeType('sample.bmp', 'image/x-ms-bmp'), 'image/bmp');
  assert.equal(isAcceptedImageFile('field_scan.tif', ''), true);
  assert.equal(isAcceptedImageFile('scan_without_ext', 'image/webp'), true);
  assert.equal(isAcceptedImageFile('notes.txt', 'text/plain'), false);
});

test('identifies formats requiring canvas normalization to PNG for Gemini Vision', () => {
  assert.equal(needsCanvasNormalization('image/png'), false);
  assert.equal(needsCanvasNormalization('image/jpeg'), false);
  assert.equal(needsCanvasNormalization('image/webp'), false);
  assert.equal(needsCanvasNormalization('image/heic'), false);
  assert.equal(needsCanvasNormalization('image/bmp'), true);
  assert.equal(needsCanvasNormalization('image/svg+xml'), true);
  assert.equal(needsCanvasNormalization('image/gif'), true);
  assert.equal(needsCanvasNormalization('image/tiff'), true);
});

test('validates file sizes and formats readable badges', () => {
  assert.deepEqual(validateImageSize(0), {
    valid: false,
    reason: 'The selected image file appears to be empty.',
  });
  assert.equal(validateImageSize(1024 * 500).valid, true);
  assert.equal(validateImageSize(25 * 1024 * 1024).valid, false);
  assert.equal(formatFileSize(1536), '1.5 KB');
  assert.equal(formatMimeBadge('image/tiff', 'wheat_rust.tiff'), 'TIFF');
});
