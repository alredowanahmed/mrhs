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

async function withTimeout<T>(promise: PromiseLike<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), ms);
      }),
    ]);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Resolves the currently signed-in Supabase user and validates any ERP/SIS Portal role.
 * Never throws or hangs indefinitely on stale tokens, iframe lock contention, or slow networks.
 */
export async function getCurrentPortalSession(): Promise<PortalSession | null> {
  if (!isSupabaseConfigured) return null;

  try {
    const sessionRes = await withTimeout(supabase.auth.getSession(), 4000);
    const localSession = sessionRes?.data?.session ?? null;
    if (!localSession?.access_token) {
      return null;
    }

    const userRes = await withTimeout(
      supabase.auth.getUser(localSession.access_token),
      5000
    );
    const user = userRes?.data?.user ?? null;
    if (userRes?.error || !user) {
      return null;
    }

    const accessToken = localSession.access_token || null;

    const rolesRes = await withTimeout<{ data: Array<{ role?: string }> | null; error: unknown }>(
      (supabase.from('user_roles') as any).select('role').eq('user_id', user.id),
      5000
    );

    const foundRoles = new Set<PortalRole>();
    if (rolesRes && !rolesRes.error && Array.isArray(rolesRes.data)) {
      for (const r of rolesRes.data) {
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
  } catch {
    return null;
  }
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
  try {
    const res = await withTimeout(supabase.auth.getSession(), 3000);
    const token = res?.data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}
