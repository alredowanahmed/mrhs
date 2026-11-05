'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { Noticeboard } from '@/components/Noticeboard';
import { Footer } from '@/components/Footer';

export default function NoticesPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <Noticeboard />
      </main>
      <Footer />
    </div>
  );
}
