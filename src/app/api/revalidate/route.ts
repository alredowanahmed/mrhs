import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { verifyServerAuth, ADMIN_ROLES } from '@/lib/supabase/server-auth';
import { safeErrorMessage } from '@/lib/security/safe-url';

const REVALIDATE_PATHS = [
  '/',
  '/teachers',
  '/gallery',
  '/notices',
  '/downloads',
  '/administration',
  '/admission-portal',
  '/about',
  '/academics',
  '/facilities',
  '/contact',
];

export async function POST(req: NextRequest) {
  const { auth, errorResponse } = await verifyServerAuth(req, ADMIN_ROLES);
  if (errorResponse || !auth) return errorResponse!;

  try {
    revalidatePath('/', 'layout');
    for (const path of REVALIDATE_PATHS) {
      revalidatePath(path);
    }
    return NextResponse.json({ revalidated: true, timestamp: Date.now() });
  } catch (err) {
    return NextResponse.json(
      { revalidated: false, error: safeErrorMessage(err, 'Revalidation failed') },
      { status: 500 }
    );
  }
}

