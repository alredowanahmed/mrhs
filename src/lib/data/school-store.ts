import { supabase, publicSupabase, isSupabaseConfigured } from '@/lib/supabase/client';
import { broadcastTableUpdate, RealtimeTable } from '@/lib/supabase/realtime';
import { deleteStorageObjectByUrl } from '@/lib/supabase/storage';
import type { TeacherPublicAssignment } from './teacher-profile';

export interface TeacherRecord {
  id: string;
  serial_number?: number | null;
  name_bn: string;
  name_en: string;
  designation_bn: string;
  designation_en: string;
  department: string;
  subject?: string | null;
  subject_bn?: string | null;
  subject_en?: string | null;
  teaching_subject?: string | null;
  bio?: string | null;
  qualification_bn?: string | null;
  qualification_en?: string | null;
  photo_url?: string | null;
  phone?: string | null;
  mobile_number?: string | null;
  email?: string | null;
  display_order: number;
  is_active: boolean;
  is_published: boolean;
  needs_verification?: boolean;
  assigned_classes?: TeacherPublicAssignment[];
  created_at?: string;
  updated_at?: string;
}

export interface NoticeRecord {
  id: string;
  title_bn: string;
  title_en: string;
  content_bn: string;
  content_en: string;
  category: 'academic' | 'exam' | 'admission' | 'administrative' | 'emergency';
  is_pinned?: boolean;
  file_url?: string | null;
  file_name?: string | null;
  status?: 'draft' | 'published' | 'archived';
  published_at: string;
  created_at?: string;
  updated_at?: string;
}

export interface GalleryRecord {
  image_id: string;
  id?: string;
  title_bn: string;
  title_en: string;
  description_bn?: string | null;
  description_en?: string | null;
  category: string;
  storage_path: string;
  source_url?: string | null;
  copyright_owner: string;
  attribution: string;
  rights_status: string;
  consent_status: string;
  approval_status: string;
  is_published: boolean;
  is_hero: boolean;
  uploaded_at: string;
  updated_at?: string;
}

export interface DownloadRecord {
  id: string;
  title_bn: string;
  title_en: string;
  category: 'syllabus' | 'routine' | 'admission' | 'form' | 'calendar' | 'general';
  file_url: string;
  file_name?: string;
  file_size_bytes?: number;
  file_type?: string;
  download_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface NewsRecord {
  id: string;
  title_bn: string;
  title_en: string;
  summary_bn: string;
  summary_en: string;
  content_bn: string;
  content_en: string;
  cover_image_url?: string | null;
  status: string;
  published_at: string;
  created_at?: string;
}

export interface EventRecord {
  id: string;
  title_bn: string;
  title_en: string;
  description_bn?: string | null;
  description_en?: string | null;
  start_date: string;
  end_date?: string | null;
  location: string;
  status: string;
  created_at?: string;
}

export interface SchoolSettingsRecord {
  id: string;
  school_name_bn: string;
  school_name_en: string;
  eiin?: string | null;
  exam_center_code?: string | null;
  exam_center_name_bn?: string | null;
  exam_center_name_en?: string | null;
  established_year?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  address_bn?: string | null;
  address_en?: string | null;
  logo_url?: string | null;
  admission_fee_enabled?: boolean;
  admission_fee_amount?: number | null;
  bkash_number?: string | null;
  bkash_account_type?: 'merchant' | 'personal' | 'agent' | null;
  nagad_number?: string | null;
  nagad_account_type?: 'merchant' | 'personal' | 'agent' | null;
  payment_instructions_bn?: string | null;
  updated_at?: string;
}

// One-time cleanup of any legacy localStorage seed/shadow caches in visitors' browsers
let legacyCacheCleared = false;
let schoolSettingsTableMissing = false;

function clearLegacyLocalStoreCache(): void {
  if (legacyCacheCleared || typeof window === 'undefined') return;
  legacyCacheCleared = true;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('mrhs_store_')) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore storage access issues
  }
}

async function triggerNextRevalidation(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    await fetch('/api/revalidate', { method: 'POST' });
  } catch {
    // non-blocking
  }
}

async function recordClientAudit(
  action: string,
  entityType: string,
  entityId: string | null,
  metadata?: Record<string, unknown>
): Promise<void> {
  if (!isSupabaseConfigured) return;
  try {
    const { data: userRes } = await supabase.auth.getUser();
    const userId = userRes?.user?.id || null;
    if (!userId) return;
    await (supabase.from('audit_logs') as any).insert({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      metadata: metadata || {},
    });
  } catch {
    // non-blocking audit log write
  }
}

const PUBLIC_PROXY_TABLES = new Set<RealtimeTable>([
  'teachers',
  'notices',
  'gallery_media',
  'public_downloads',
  'news_articles',
  'events',
  'school_settings',
]);

async function fetchPublicViaApiProxy<T>(table: RealtimeTable): Promise<T[] | null> {
  if (typeof window === 'undefined' || !PUBLIC_PROXY_TABLES.has(table)) {
    return null;
  }
  try {
    const res = await fetch(`/api/public-data?table=${encodeURIComponent(table)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.data) ? (json.data as T[]) : null;
  } catch {
    return null;
  }
}

export interface FetchSchoolDataOptions {
  onlyPublished?: boolean;
  throwOnError?: boolean;
}

/**
 * Fetches live records directly from Supabase PostgreSQL.
 * Uses stateless anonymous client for public reads (immune to expired localStorage JWTs),
 * with automatic Next.js /api/public-data fallback if browser-direct requests fail.
 */
export async function getSchoolData<T>(
  table: RealtimeTable,
  options?: FetchSchoolDataOptions
): Promise<T[]> {
  clearLegacyLocalStoreCache();

  if (table === 'school_settings' && schoolSettingsTableMissing) {
    return [];
  }

  const isPublicRead =
    Boolean(options?.onlyPublished) ||
    table === 'school_settings' ||
    table === 'public_downloads' ||
    table === 'events';

  if (!isSupabaseConfigured) {
    if (isPublicRead) {
      const proxied = await fetchPublicViaApiProxy<T>(table);
      if (proxied !== null) return proxied;
    }
    return [];
  }

  const client = isPublicRead ? publicSupabase : supabase;

  try {
    let query = (client.from(table) as any).select('*');

    if (table === 'teachers') {
      if (options?.onlyPublished) {
        query = query.eq('is_active', true).or('is_published.eq.true,is_published.is.null');
      }
      query = query
        .order('display_order', { ascending: true })
        .order('serial_number', { ascending: true });
    } else if (table === 'notices') {
      if (options?.onlyPublished) {
        query = query.eq('status', 'published');
      }
      query = query
        .order('is_pinned', { ascending: false })
        .order('published_at', { ascending: false });
    } else if (table === 'gallery_media') {
      if (options?.onlyPublished) {
        query = query.eq('is_published', true).eq('approval_status', 'approved');
      }
      query = query
        .order('is_hero', { ascending: false })
        .order('uploaded_at', { ascending: false });
    } else if (table === 'public_downloads') {
      query = query.order('created_at', { ascending: false });
    } else if (table === 'news_articles') {
      if (options?.onlyPublished) {
        query = query.eq('status', 'published');
      }
      query = query.order('published_at', { ascending: false });
    } else if (table === 'events') {
      query = query.order('start_date', { ascending: true });
    } else if (table === 'student_admissions') {
      query = query.order('submission_date', { ascending: false });
    } else if (table === 'contact_messages') {
      query = query.order('created_at', { ascending: false });
    } else if (table === 'school_settings') {
      query = query.order('updated_at', { ascending: false }).limit(1);
    }

    const { data, error } = await query;

    if (error) {
      // Gracefully handle optional settings table if migration 008 hasn't been applied yet
      const isMissingTable =
        table === 'school_settings' &&
        (error.code === '42P01' ||
          error.code === 'PGRST205' ||
          error.message?.includes('school_settings'));

      if (isMissingTable) {
        schoolSettingsTableMissing = true;
        return [];
      }

      if (isPublicRead) {
        const proxied = await fetchPublicViaApiProxy<T>(table);
        if (proxied !== null) return proxied;
      }

      console.error(`Supabase query failed for ${table}:`, error);
      if (options?.throwOnError) {
        throw new Error(error.message || `Failed to load ${table}`);
      }
      return [];
    }

    const rows = Array.isArray(data) ? data : [];
    if (isPublicRead && table === 'teachers') {
      return rows.map((row: Record<string, any>) => {
        const {
          phone: _phone,
          mobile_number: _mobile,
          user_id: _userId,
          ...publicRow
        } = row;
        return publicRow as T;
      });
    }
    return rows as T[];
  } catch (err: any) {
    if (isPublicRead) {
      const proxied = await fetchPublicViaApiProxy<T>(table);
      if (proxied !== null) return proxied;
    }
    console.error(`Supabase query exception for ${table}:`, err);
    if (options?.throwOnError) {
      throw new Error(err?.message || `Failed to load ${table}`);
    }
    return [];
  }
}

export const DEFAULT_SETTINGS_ID = '00000000-0000-0000-0000-000000000001';

/**
 * Upserts institutional school settings into Supabase and broadcasts updates.
 */
export async function upsertSchoolSettings(
  settings: Partial<SchoolSettingsRecord>
): Promise<SchoolSettingsRecord> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি।');
  }

  const corePayload: Record<string, any> = {
    id: settings.id || DEFAULT_SETTINGS_ID,
    school_name_bn: settings.school_name_bn ?? '',
    school_name_en: settings.school_name_en ?? '',
    eiin: settings.eiin || null,
    exam_center_code: settings.exam_center_code || null,
    exam_center_name_bn: settings.exam_center_name_bn || null,
    exam_center_name_en: settings.exam_center_name_en || null,
    established_year: settings.established_year || null,
    contact_phone: settings.contact_phone || null,
    contact_email: settings.contact_email || null,
    address_bn: settings.address_bn || null,
    address_en: settings.address_en || null,
    logo_url: settings.logo_url || null,
    updated_at: new Date().toISOString(),
  };

  const extendedPayload: Record<string, any> = {
    ...corePayload,
    admission_fee_enabled: Boolean(settings.admission_fee_enabled),
    admission_fee_amount: Number(settings.admission_fee_amount) > 0 ? Number(settings.admission_fee_amount) : 0,
    bkash_number: settings.bkash_number?.trim() || null,
    bkash_account_type: settings.bkash_account_type || 'merchant',
    nagad_number: settings.nagad_number?.trim() || null,
    nagad_account_type: settings.nagad_account_type || 'merchant',
    payment_instructions_bn: settings.payment_instructions_bn?.trim() || null,
  };

  const { data, error } = await (supabase.from('school_settings') as any)
    .upsert(extendedPayload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    if (error.code === 'PGRST204' || error.code === '42703') {
      throw new Error(
        'বিকাশ/নগদ ও ভর্তি ফি কলাম সংরক্ষণের আগে Supabase SQL Editor-এ 016_admission_mfs_payments.sql মাইগ্রেশনটি রান করুন।'
      );
    }
    throw new Error(error.message || 'Failed to save school settings');
  }

  broadcastTableUpdate('school_settings');
  void triggerNextRevalidation();

  return data as SchoolSettingsRecord;
}

/**
 * Inserts a new record directly into Supabase and broadcasts + revalidates caches.
 */
export async function saveSchoolRecord<T extends Record<string, any>>(
  table: RealtimeTable,
  record: T
): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি। ডাটাবেজে সংরক্ষণ করা সম্ভব নয়।');
  }

  const payload: Record<string, any> = { ...record };

  // Never send non-UUID client IDs (e.g., "not_..." / "teacher_...") to UUID PK columns
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (table === 'gallery_media') {
    delete payload.id;
    if (!payload.image_id || !uuidRegex.test(String(payload.image_id))) {
      payload.image_id =
        typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;
      if (!payload.image_id) delete payload.image_id;
    }
    // If new image is marked as hero, clear existing hero flags first
    if (payload.is_hero === true) {
      await (supabase.from('gallery_media') as any)
        .update({ is_hero: false })
        .eq('is_hero', true);
    }
  } else {
    if (!payload.id || !uuidRegex.test(String(payload.id))) {
      delete payload.id;
    }
  }

  const { data, error } = await (supabase.from(table) as any)
    .insert([payload])
    .select()
    .single();

  if (error) {
    throw new Error(error.message || `Failed to create record in ${table}`);
  }

  broadcastTableUpdate(table);
  void triggerNextRevalidation();
  const createdId = (data?.id || data?.image_id || null) as string | null;
  void recordClientAudit('CREATE_RECORD', table, createdId);

  return (data || payload) as T;
}

/**
 * Updates an existing record directly in Supabase and broadcasts + revalidates caches.
 */
export async function updateSchoolRecord<T extends Record<string, any> = Record<string, any>>(
  table: RealtimeTable,
  id: string,
  updates: Partial<T> | Record<string, any>
): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি।');
  }

  const matchCol = table === 'gallery_media' ? 'image_id' : 'id';
  const payload: Record<string, any> = { ...updates };
  delete payload.id;
  delete payload.image_id;
  delete payload.created_at;
  delete payload.uploaded_at;

  // Enforce single active hero image in DB
  if (table === 'gallery_media' && payload.is_hero === true) {
    await (supabase.from('gallery_media') as any)
      .update({ is_hero: false })
      .neq('image_id', id)
      .eq('is_hero', true);
  }

  const { data, error } = await (supabase.from(table) as any)
    .update(payload)
    .eq(matchCol, id)
    .select()
    .single();

  if (error) {
    throw new Error(error.message || `Failed to update record in ${table}`);
  }

  broadcastTableUpdate(table);
  void triggerNextRevalidation();
  void recordClientAudit('UPDATE_RECORD', table, id, { updated_fields: Object.keys(payload) });

  return data as T;
}

/**
 * Permanently deletes a record from Supabase (and associated storage file if applicable)
 * then broadcasts + revalidates caches.
 */
export async function deleteSchoolRecord(
  table: RealtimeTable,
  id: string,
  associatedImageUrl?: string | null
): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase কনফিগার করা হয়নি।');
  }

  const matchCol = table === 'gallery_media' ? 'image_id' : 'id';

  const { error } = await (supabase.from(table) as any)
    .delete()
    .eq(matchCol, id);

  if (error) {
    throw new Error(error.message || `Failed to delete record from ${table}`);
  }

  if (associatedImageUrl) {
    await deleteStorageObjectByUrl(associatedImageUrl);
  }

  broadcastTableUpdate(table);
  void triggerNextRevalidation();
  void recordClientAudit('DELETE_RECORD', table, id);
}
