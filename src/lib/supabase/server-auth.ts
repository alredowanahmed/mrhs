import { NextRequest, NextResponse } from 'next/server';
import type { User, SupabaseClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from './server';
import {
  createServiceRoleClient,
  createUserScopedClient,
  isSupabaseServiceConfigured,
} from './admin';

export type ErpRole =
  | 'super_admin'
  | 'admin'
  | 'supervisor'
  | 'editor'
  | 'teacher'
  | 'student'
  | 'guardian';

export const ADMIN_ROLES: readonly ErpRole[] = [
  'super_admin',
  'admin',
  'supervisor',
  'editor',
] as const;

export const STAFF_ROLES: readonly ErpRole[] = [...ADMIN_ROLES, 'teacher'] as const;

export interface VerifiedServerAuth {
  user: User;
  roles: ErpRole[];
  primaryRole: ErpRole;
  /** Runs with caller's JWT (RLS enforced) */
  userClient: SupabaseClient;
  /** Runs with service role if configured, otherwise falls back to caller's JWT client */
  dbClient: SupabaseClient;
  isServiceRole: boolean;
}

export async function verifyServerAuth(
  req: NextRequest,
  allowedRoles?: readonly ErpRole[]
): Promise<{ auth: VerifiedServerAuth | null; errorResponse: NextResponse | null }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey || supabaseUrl.includes('placeholder')) {
    return {
      auth: null,
      errorResponse: NextResponse.json(
        { error: 'Supabase configuration is missing on the server.' },
        { status: 503 }
      ),
    };
  }

  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : null;

  let user: User | null = null;
  let userClient: SupabaseClient;

  if (bearerToken) {
    userClient = createUserScopedClient(bearerToken);
    const { data, error } = await userClient.auth.getUser(bearerToken);
    if (!error && data?.user) {
      user = data.user;
    }
  } else {
    userClient = (await createServerSupabaseClient()) as unknown as SupabaseClient;
    const { data, error } = await userClient.auth.getUser();
    if (!error && data?.user) {
      user = data.user;
    }
  }

  if (!user) {
    return {
      auth: null,
      errorResponse: NextResponse.json(
        { error: 'Unauthorized: Valid session required.' },
        { status: 401 }
      ),
    };
  }

  const serviceConfigured = isSupabaseServiceConfigured();
  const dbClient = serviceConfigured ? createServiceRoleClient() : userClient;

  // Query authoritative user_roles table
  const { data: roleRows } = await (dbClient.from('user_roles') as any)
    .select('role')
    .eq('user_id', user.id);

  const rolesSet = new Set<ErpRole>();
  if (Array.isArray(roleRows)) {
    for (const row of roleRows) {
      if (row?.role) rolesSet.add(row.role as ErpRole);
    }
  }

  const metaRole = user.app_metadata?.role as ErpRole | undefined;
  if (metaRole) rolesSet.add(metaRole);

  const roles = Array.from(rolesSet);
  const priorityOrder: ErpRole[] = [
    'super_admin',
    'admin',
    'supervisor',
    'editor',
    'teacher',
    'guardian',
    'student',
  ];
  const primaryRole = priorityOrder.find((r) => roles.includes(r)) || roles[0];

  if (!primaryRole) {
    return {
      auth: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden: No active institutional role assigned to this account.' },
        { status: 403 }
      ),
    };
  }

  if (allowedRoles && allowedRoles.length > 0) {
    const hasMatch = roles.some((r) => allowedRoles.includes(r));
    if (!hasMatch) {
      return {
        auth: null,
        errorResponse: NextResponse.json(
          { error: 'Forbidden: Insufficient permissions for this operation.' },
          { status: 403 }
        ),
      };
    }
  }

  return {
    auth: {
      user,
      roles,
      primaryRole,
      userClient,
      dbClient,
      isServiceRole: serviceConfigured,
    },
    errorResponse: null,
  };
}
