'use client';

import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from './client';

export type CmsRole = 'super_admin' | 'admin' | 'supervisor' | 'editor';
export type PortalRole = CmsRole | 'teacher' | 'student' | 'guardian';

export const CMS_ALLOWED_ROLES: readonly CmsRole[] = [
  'super_admin',
  'admin',
  'supervisor',
  'editor',
] as const;

export const PORTAL_ROLE_PRIORITY: readonly PortalRole[] = [
  'super_admin',
  'admin',
  'supervisor',
  'editor',
  'teacher',
  'guardian',
  'student',
] as const;

export const CMS_ROLE_LABELS: Record<CmsRole, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  supervisor: 'Supervisor (Full CMS)',
  editor: 'Editor',
};

export const PORTAL_ROLE_LABELS: Record<PortalRole, string> = {
  ...CMS_ROLE_LABELS,
  teacher: 'শিক্ষক (Teacher)',
  guardian: 'অভিভাবক (Guardian)',
  student: 'শিক্ষার্থী (Student)',
};

export function isAllowedCmsRole(role: unknown): role is CmsRole {
  return typeof role === 'string' && (CMS_ALLOWED_ROLES as readonly string[]).includes(role);
}

export function isAllowedPortalRole(role: unknown): role is PortalRole {
  return typeof role === 'string' && (PORTAL_ROLE_PRIORITY as readonly string[]).includes(role);
}

export interface CmsSession {
  user: User;
  role: CmsRole;
}

export interface PortalSession {
  user: User;
  role: PortalRole;
  roles: PortalRole[];
  accessToken: string | null;
}

/**
 * Resolves the currently signed-in Supabase user and validates any ERP/SIS Portal role.
 */
export async function getCurrentPortalSession(): Promise<PortalSession | null> {
  if (!isSupabaseConfigured) return null;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData?.session?.access_token || null;

  const { data: roleRows, error: roleError } = await (supabase.from('user_roles') as any)
    .select('role')
    .eq('user_id', user.id);

  const foundRoles = new Set<PortalRole>();
  if (!roleError && Array.isArray(roleRows)) {
    for (const r of roleRows) {
      if (isAllowedPortalRole(r?.role)) {
        foundRoles.add(r.role);
      }
    }
  }

  const metaRole = user.app_metadata?.role;
  if (isAllowedPortalRole(metaRole)) {
    foundRoles.add(metaRole);
  }

  const roles = PORTAL_ROLE_PRIORITY.filter((r) => foundRoles.has(r));
  if (roles.length === 0) return null;

  return {
    user,
    role: roles[0],
    roles,
    accessToken,
  };
}

/**
 * Resolves the currently signed-in Supabase user and validates their CMS role
 * against public.user_roles (with server-signed app_metadata fallback).
 */
export async function getCurrentCmsSession(): Promise<CmsSession | null> {
  const portalSession = await getCurrentPortalSession();
  if (!portalSession) return null;

  for (const candidate of CMS_ALLOWED_ROLES) {
    if (portalSession.roles.includes(candidate)) {
      return { user: portalSession.user, role: candidate };
    }
  }

  return null;
}

export function hasFullCmsAccess(role: CmsRole | null | undefined): boolean {
  return Boolean(role && isAllowedCmsRole(role));
}

export async function getAuthHeaders(): Promise<Record<string, string>> {
  if (!isSupabaseConfigured) return {};
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
