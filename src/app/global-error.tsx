'use client';

import React, { useEffect } from 'react';

function isChunkLoadError(error: Error | null | undefined): boolean {
  if (!error) return false;
  const msg = `${error.name || ''} ${error.message || ''}`;
  return /ChunkLoadError|Loading chunk .* failed|Failed to fetch dynamically imported module/i.test(msg);
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const chunkError = isChunkLoadError(error);

  useEffect(() => {
    if (chunkError && typeof window !== 'undefined') {
      try {
        const key = 'mrhs_chunk_reload_ts';
        const last = Number(sessionStorage.getItem(key) || '0');
        const now = Date.now();
        if (now - last > 15000) {
          sessionStorage.setItem(key, String(now));
          window.location.reload();
          return;
        }
      } catch {
        // Ignore storage errors
      }
    }
    console.error('Global error boundary caught:', error);
  }, [error, chunkError]);

  return (
    <html lang="bn">
      <body className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-white">
        <h2 className="text-2xl font-bold mb-3 text-amber-400">একটি ত্রুটি দেখা দিয়েছে</h2>
        <p className="text-slate-400 text-sm mb-6 max-w-md">
          {chunkError
            ? 'অ্যাপ্লিকেশনের নতুন সংস্করণ লোড হচ্ছে। অনুগ্রহ করে পৃষ্ঠাটি রিলোড করুন।'
            : 'পৃষ্ঠাটি লোড করার সময় একটি সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।'}
        </p>
        <button
          type="button"
          onClick={() => {
            if (chunkError && typeof window !== 'undefined') {
              window.location.reload();
            } else {
              reset();
            }
          }}
          className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-colors cursor-pointer"
        >
          পুনরায় চেষ্টা করুন
        </button>
      </body>
    </html>
  );
}
