'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-amber-400 text-sm font-semibold">
      অ্যাডমিন প্যানেলে পুনঃনির্দেশিত করা হচ্ছে...
    </div>
  );
}
