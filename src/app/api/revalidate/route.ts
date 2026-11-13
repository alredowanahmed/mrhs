import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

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

export async function POST() {
  try {
    revalidatePath('/', 'layout');
    for (const path of REVALIDATE_PATHS) {
      revalidatePath(path);
    }
    return NextResponse.json({ revalidated: true, timestamp: Date.now() });
  } catch (err: any) {
    return NextResponse.json(
      { revalidated: false, error: err?.message || 'Revalidation failed' },
      { status: 500 }
    );
  }
}
