'use client';

import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './client';

export type CmsRole = 'super_admin' | 'admin' | 'supervisor' | 'editor';

export const CMS_ALLOWED_ROLES: readonly CmsRole[] = [
  'super_admin',
  'admin',
  'supervisor',
  'editor',
] as const;

export const CMS_ROLE_LABELS: Record<CmsRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  supervisor: 'Supervisor (Full CMS)',
  editor: 'Editor',
};

export function isAllowedCmsRole(role: unknown): role is CmsRole {
  return typeof role === 'string' && (CMS_ALLOWED_ROLES as readonly string[]).includes(role);
}

export interface CmsSession {
  user: User;
  role: CmsRole;
}

/**
 * Resolves the currently signed-in Supabase user and validates their CMS role
 * against public.user_roles (with server-signed app_metadata fallback).
 */
export async function getCurrentCmsSession(): Promise<CmsSession | null> {
  if (!isSupabaseConfigured) return null;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  // 1. Check authoritative public.user_roles table
  const { data: roleRows, error: roleError } = await (supabase.from('user_roles') as any)
    .select('role')
    .eq('user_id', user.id);

  if (!roleError && Array.isArray(roleRows) && roleRows.length > 0) {
    // Pick highest priority role if user has multiple
    for (const candidate of CMS_ALLOWED_ROLES) {
      if (roleRows.some((r: any) => r.role === candidate)) {
        return { user, role: candidate };
      }
    }
  }

  // 2. Fallback to server-signed app_metadata.role (cannot be forged client-side)
  const metaRole = user.app_metadata?.role;
  if (isAllowedCmsRole(metaRole)) {
    return { user, role: metaRole };
  }

  return null;
}

export function hasFullCmsAccess(role: CmsRole | null | undefined): boolean {
  return Boolean(role && isAllowedCmsRole(role));
}
