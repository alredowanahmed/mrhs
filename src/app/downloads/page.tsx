'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { NoticeTicker } from '@/components/NoticeTicker';
import { DownloadsCenter } from '@/components/DownloadsCenter';
import { Footer } from '@/components/Footer';

export default function DownloadsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <NoticeTicker />
      <main className="flex-1">
        <DownloadsCenter />
      </main>
      <Footer />
    </div>
  );
}
