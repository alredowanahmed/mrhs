import { supabase, publicSupabase, isSupabaseConfigured } from './client';

export const DEFAULT_MEDIA_BUCKET = 'gallery';

/**
 * Resolves any stored path or URL into a browser-safe image URL.
 * Supports:
 *  - Full http(s) URLs
 *  - App-local static paths (/...)
 *  - Relative Supabase Storage object keys (e.g. "teachers/abc.jpg")
 */
export function resolveStorageUrl(
  pathOrUrl: string | null | undefined,
  bucket: string = DEFAULT_MEDIA_BUCKET
): string | null {
  if (!pathOrUrl) return null;
  const trimmed = pathOrUrl.trim();
  if (!trimmed) return null;

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(trimmed);
  return data?.publicUrl || trimmed;
}

/**
 * Extracts the storage object key from a Supabase Storage public URL.
 */
export function extractStorageKey(
  urlOrPath: string | null | undefined,
  bucket: string = DEFAULT_MEDIA_BUCKET
): string | null {
  if (!urlOrPath) return null;
  const cleanUrl = urlOrPath.split('?')[0].trim();
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = cleanUrl.indexOf(marker);
  if (idx !== -1) {
    return decodeURIComponent(cleanUrl.slice(idx + marker.length));
  }
  if (!cleanUrl.startsWith('http') && !cleanUrl.startsWith('/') && !cleanUrl.startsWith('data:')) {
    return cleanUrl;
  }
  return null;
}

/**
 * Uploads an image file directly to Supabase Storage and returns its public URL.
 * Throws a real error if Supabase is unconfigured or storage rejects the upload
 * (no silent base64 fallback).
 */
export async function uploadImageToStorage(
  file: File,
  folder: 'gallery' | 'teachers' | 'admissions' | 'branding',
  options?: { maxSizeMb?: number; bucket?: string }
): Promise<{ publicUrl: string; storageKey: string }> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি। স্টোরেজ আপলোডের জন্য Supabase এনভায়রনমেন্ট ভেরিয়েবল প্রয়োজন।');
  }

  const maxSizeMb = options?.maxSizeMb ?? (folder === 'gallery' ? 10 : 5);
  const bucket = options?.bucket ?? DEFAULT_MEDIA_BUCKET;

  if (!file.type.startsWith('image/')) {
    throw new Error('শুধুমাত্র ইমেজ ফাইল (JPG, PNG, WEBP, GIF) আপলোড করা যাবে।');
  }

  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`ছবির ফাইল সাইজ সর্বোচ্চ ${maxSizeMb} মেগাবাইট হতে পারবে।`);
  }

  const rawExt = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = rawExt || 'jpg';
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const storageKey = `${folder}/${folder}_${Date.now()}_${uniqueId}.${ext}`;
  const storageClient = folder === 'admissions' ? publicSupabase : supabase;

  const { error: uploadError } = await storageClient.storage.from(bucket).upload(storageKey, file, {
    upsert: false,
    cacheControl: '3600',
    contentType: file.type,
  });

  if (uploadError) {
    const rawMsg = uploadError.message || '';
    if (rawMsg.toLowerCase().includes('row-level security')) {
      throw new Error(
        'ছবি আপলোডের স্টোরেজ অনুমতি (RLS) সক্রিয় নেই। Supabase SQL Editor-এ storage.objects পলিসি রান করুন অথবা ছবি ছাড়াই আবেদন জমা দিন।'
      );
    }
    throw new Error(rawMsg || 'Supabase Storage আপলোড ব্যর্থ হয়েছে।');
  }

  const { data: urlData } = storageClient.storage.from(bucket).getPublicUrl(storageKey);
  if (!urlData?.publicUrl) {
    throw new Error('আপলোডকৃত ছবির পাবলিক URL পাওয়া যায়নি।');
  }

  return {
    publicUrl: urlData.publicUrl,
    storageKey,
  };
}

/**
 * Best-effort cleanup of a file in Supabase Storage when its DB record is deleted.
 */
export async function deleteStorageObjectByUrl(
  urlOrPath: string | null | undefined,
  bucket: string = DEFAULT_MEDIA_BUCKET
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const key = extractStorageKey(urlOrPath, bucket);
  if (!key) return;

  try {
    await supabase.storage.from(bucket).remove([key]);
  } catch {
    // Non-blocking storage cleanup
  }
}

export const DOCUMENTS_BUCKET = 'documents';

const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

/**
 * Uploads PDFs or academic documents to the Supabase `documents` bucket.
 */
export async function uploadDocumentToStorage(
  file: File,
  folder: 'notices' | 'downloads' | 'homework' | 'student-docs',
  options?: { maxSizeMb?: number }
): Promise<{ publicUrl: string; storageKey: string; sizeBytes: number; contentType: string }> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি। ডকুমেন্ট আপলোডের জন্য Supabase এনভায়রনমেন্ট ভেরিয়েবল প্রয়োজন।');
  }

  const maxSizeMb = options?.maxSizeMb ?? 20;
  if (!ALLOWED_DOCUMENT_TYPES.has(file.type) && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('শুধুমাত্র PDF, Word (DOC/DOCX) অথবা ইমেজ ফাইল আপলোড করা যাবে।');
  }

  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`ফাইলের আকার সর্বোচ্চ ${maxSizeMb} মেগাবাইট হতে পারবে।`);
  }

  const rawExt = (file.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = rawExt || 'pdf';
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const storageKey = `${folder}/${folder}_${Date.now()}_${uniqueId}.${ext}`;
  const contentType = file.type || 'application/pdf';

  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storageKey, file, {
      upsert: false,
      cacheControl: '3600',
      contentType,
    });

  if (uploadError) {
    throw new Error(uploadError.message || 'ডকুমেন্ট আপলোড ব্যর্থ হয়েছে। Migration 010 চালানো হয়েছে কিনা দেখুন।');
  }

  const { data: urlData } = supabase.storage.from(DOCUMENTS_BUCKET).getPublicUrl(storageKey);
  if (!urlData?.publicUrl) {
    throw new Error('আপলোডকৃত ডকুমেন্টের URL পাওয়া যায়নি।');
  }

  return {
    publicUrl: urlData.publicUrl,
    storageKey,
    sizeBytes: file.size,
    contentType,
  };
}

export const PRIVATE_STUDENT_DOCS_BUCKET = 'private-student-docs';
export const PRIVATE_REF_PREFIX = `${PRIVATE_STUDENT_DOCS_BUCKET}:`;

export function isPrivateStorageRef(refOrUrl: string | null | undefined): boolean {
  if (!refOrUrl) return false;
  return refOrUrl.trim().startsWith(PRIVATE_REF_PREFIX);
}

/**
 * Uploads sensitive student documents (birth certificate, TC, marksheet)
 * into the private `private-student-docs` bucket and returns an opaque ref
 * (`private-student-docs:<objectPath>`) that can only be viewed via short-lived signed URLs.
 */
export async function uploadPrivateStudentDoc(
  file: File,
  folder: 'student-docs' | 'admissions' = 'student-docs',
  options?: { maxSizeMb?: number }
): Promise<{ privateRef: string; storageKey: string; sizeBytes: number; contentType: string }> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি।');
  }
  const maxSizeMb = options?.maxSizeMb ?? 20;
  if (!ALLOWED_DOCUMENT_TYPES.has(file.type) && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('শুধুমাত্র PDF, Word (DOC/DOCX) অথবা ইমেজ ফাইল আপলোড করা যাবে।');
  }
  if (file.size > maxSizeMb * 1024 * 1024) {
    throw new Error(`ফাইলের আকার সর্বোচ্চ ${maxSizeMb} মেগাবাইট হতে পারবে।`);
  }

  const rawExt = (file.name.split('.').pop() || 'pdf').toLowerCase().replace(/[^a-z0-9]/g, '');
  const ext = rawExt || 'pdf';
  const uniqueId =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const storageKey = `${folder}/${folder}_${Date.now()}_${uniqueId}.${ext}`;
  const contentType = file.type || 'application/pdf';

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STUDENT_DOCS_BUCKET)
    .upload(storageKey, file, {
      upsert: false,
      cacheControl: '3600',
      contentType,
    });

  if (uploadError) {
    throw new Error(
      uploadError.message ||
        'প্রাইভেট ডকুমেন্ট আপলোড ব্যর্থ হয়েছে। Migration 012 (private-student-docs) চালানো হয়েছে কিনা দেখুন।'
    );
  }

  return {
    privateRef: `${PRIVATE_REF_PREFIX}${storageKey}`,
    storageKey,
    sizeBytes: file.size,
    contentType,
  };
}

