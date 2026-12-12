export type ImageCompressionPreset =
  | 'gallery'
  | 'teacher'
  | 'admission'
  | 'branding'
  | 'document_scan';

export interface CompressedImageResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
  savedPercent: number;
}

interface PresetConfig {
  maxWidth: number;
  maxHeight: number;
  quality: number;
  skipIfUnderBytes: number;
}

const PRESETS: Record<ImageCompressionPreset, PresetConfig> = {
  gallery: {
    maxWidth: 1600,
    maxHeight: 1600,
    quality: 0.8,
    skipIfUnderBytes: 120 * 1024,
  },
  teacher: {
    maxWidth: 900,
    maxHeight: 1100,
    quality: 0.82,
    skipIfUnderBytes: 80 * 1024,
  },
  admission: {
    maxWidth: 650,
    maxHeight: 800,
    quality: 0.82,
    skipIfUnderBytes: 60 * 1024,
  },
  branding: {
    maxWidth: 800,
    maxHeight: 800,
    quality: 0.86,
    skipIfUnderBytes: 60 * 1024,
  },
  document_scan: {
    maxWidth: 1600,
    maxHeight: 2200,
    quality: 0.78,
    skipIfUnderBytes: 140 * 1024,
  },
};

export function formatFileBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

function replaceExtension(fileName: string, newExt: string): string {
  const idx = fileName.lastIndexOf('.');
  const base = idx > 0 ? fileName.slice(0, idx) : fileName;
  return `${base}.${newExt}`;
}

/**
 * Automatically shrinks images in the browser (like TinyPNG / Squoosh) using WebP/JPEG
 * before uploading to Supabase Storage, reducing Storage & Egress usage by ~75-92%.
 * Preserves non-image files (e.g. PDFs), animated GIFs, and already-tiny files.
 */
export async function compressImageFile(
  file: File,
  preset: ImageCompressionPreset = 'gallery'
): Promise<CompressedImageResult> {
  const originalBytes = file.size;
  const fallback: CompressedImageResult = {
    file,
    originalBytes,
    compressedBytes: originalBytes,
    wasCompressed: false,
    savedPercent: 0,
  };

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return fallback;
  }

  // Only compress raster photos/scans; skip PDFs, Docs, SVGs, and animated GIFs
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/gif' ||
    file.type === 'image/svg+xml'
  ) {
    return fallback;
  }

  const cfg = PRESETS[preset] || PRESETS.gallery;

  try {
    let sourceWidth = 0;
    let sourceHeight = 0;
    let bitmap: ImageBitmap | null = null;
    let htmlImg: HTMLImageElement | null = null;

    if (typeof createImageBitmap === 'function') {
      try {
        bitmap = await createImageBitmap(file);
        sourceWidth = bitmap.width;
        sourceHeight = bitmap.height;
      } catch {
        bitmap = null;
      }
    }

    if (!bitmap) {
      htmlImg = await loadHtmlImage(file);
      sourceWidth = htmlImg.naturalWidth || htmlImg.width;
      sourceHeight = htmlImg.naturalHeight || htmlImg.height;
    }

    if (!sourceWidth || !sourceHeight) {
      bitmap?.close?.();
      return fallback;
    }

    const scale = Math.min(
      1,
      cfg.maxWidth / sourceWidth,
      cfg.maxHeight / sourceHeight
    );
    const targetWidth = Math.max(1, Math.round(sourceWidth * scale));
    const targetHeight = Math.max(1, Math.round(sourceHeight * scale));

    // Skip if already small both in file size and pixel dimensions
    if (originalBytes <= cfg.skipIfUnderBytes && scale === 1) {
      bitmap?.close?.();
      return fallback;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      bitmap?.close?.();
      return fallback;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (bitmap) {
      ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
      bitmap.close();
    } else if (htmlImg) {
      ctx.drawImage(htmlImg, 0, 0, targetWidth, targetHeight);
    }

    // Prefer WebP (supports both high compression & transparency); fall back to JPEG/PNG
    let outBlob = await canvasToBlob(canvas, 'image/webp', cfg.quality);
    let outExt = 'webp';
    let outMime = 'image/webp';

    if (!outBlob || outBlob.type !== 'image/webp') {
      const hasTransparencyRisk = file.type === 'image/png';
      outMime = hasTransparencyRisk ? 'image/png' : 'image/jpeg';
      outExt = hasTransparencyRisk ? 'png' : 'jpg';
      outBlob = await canvasToBlob(canvas, outMime, cfg.quality);
    }

    // If first pass is still large on huge DSLR scans, do one gentler secondary pass
    if (outBlob && outBlob.size > 450 * 1024 && outMime !== 'image/png') {
      const tighter = await canvasToBlob(canvas, outMime, Math.max(0.65, cfg.quality - 0.14));
      if (tighter && tighter.size < outBlob.size) {
        outBlob = tighter;
      }
    }

    if (!outBlob || outBlob.size <= 0 || outBlob.size >= originalBytes) {
      return fallback;
    }

    const compressedFile = new File([outBlob], replaceExtension(file.name, outExt), {
      type: outMime,
      lastModified: Date.now(),
    });

    const savedPercent = Math.max(
      1,
      Math.round(((originalBytes - compressedFile.size) / originalBytes) * 100)
    );

    return {
      file: compressedFile,
      originalBytes,
      compressedBytes: compressedFile.size,
      wasCompressed: true,
      savedPercent,
    };
  } catch {
    return fallback;
  }
}
