import React from 'react';
import Link from 'next/link';

export const dynamic = 'force-static';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-6xl font-black text-amber-400 mb-4">৪০৪</h1>
      <h2 className="text-2xl font-bold mb-2">পৃষ্ঠাটি পাওয়া যায়নি (Page Not Found)</h2>
      <p className="text-slate-400 text-sm max-w-md mb-6">
        আপনি যে পৃষ্ঠাটি খুঁজছেন তা স্থানান্তরিত করা হয়েছে বা মুছে ফেলা হয়েছে।
      </p>
      <Link
        href="/"
        className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-sm transition-colors"
      >
        হোমপেজে ফিরে যান
      </Link>
    </div>
  );
}
