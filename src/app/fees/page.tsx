'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { NoticeTicker } from '@/components/NoticeTicker';
import { PublicFeesView } from '@/components/PublicFeesView';
import { Footer } from '@/components/Footer';

export default function FeesPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <NoticeTicker />
      <main className="flex-1">
        <PublicFeesView />
      </main>
      <Footer />
    </div>
  );
}
