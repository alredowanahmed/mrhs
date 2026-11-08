'use client';

import React, { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('App error boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center bg-slate-900 text-white">
      <h2 className="text-2xl font-bold mb-3 text-amber-400">একটি ত্রুটি দেখা দিয়েছে</h2>
      <p className="text-slate-400 text-sm mb-6 max-w-md">
        পৃষ্ঠাটি লোড করার সময় একটি সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।
      </p>
      <button
        onClick={() => reset()}
        className="px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-xs transition-colors"
      >
        পুনরায় চেষ্টা করুন
      </button>
    </div>
  );
}
