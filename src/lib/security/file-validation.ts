export interface DetectedUploadFile {
  ext: 'jpg' | 'png' | 'webp' | 'gif' | 'pdf';
  mimeType: string;
}

/**
 * Validates file content using binary magic bytes rather than trusting client-supplied
 * MIME headers or filename extensions (blocks disguised HTML/SVG/JS uploads).
 */
export function detectUploadFileFromMagicBytes(
  buf: Buffer,
  options?: { allowPdf?: boolean; allowGif?: boolean }
): DetectedUploadFile | null {
  if (!buf || buf.length < 4) return null;

  // PDF: %PDF-
  if (
    options?.allowPdf &&
    buf.length >= 5 &&
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  ) {
    return { ext: 'pdf', mimeType: 'application/pdf' };
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' };
  }

  // WEBP: RIFF....WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mimeType: 'image/webp' };
  }

  // GIF: GIF87a / GIF89a
  if (options?.allowGif && buf.length >= 6) {
    const header = buf.subarray(0, 6).toString('ascii');
    if (header === 'GIF87a' || header === 'GIF89a') {
      return { ext: 'gif', mimeType: 'image/gif' };
    }
  }

  return null;
}
