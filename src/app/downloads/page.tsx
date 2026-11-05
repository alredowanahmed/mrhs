'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { DownloadsCenter } from '@/components/DownloadsCenter';
import { Footer } from '@/components/Footer';

export default function DownloadsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <DownloadsCenter />
      </main>
      <Footer />
    </div>
  );
}
