'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { TeachersSection } from '@/components/TeachersSection';
import { Administration } from '@/components/Administration';
import { Footer } from '@/components/Footer';

export default function TeachersPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <TeachersSection />
        <Administration />
      </main>
      <Footer />
    </div>
  );
}
