'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { Administration } from '@/components/Administration';
import { TeachersSection } from '@/components/TeachersSection';
import { Footer } from '@/components/Footer';

export default function AdministrationPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <Administration />
        <TeachersSection />
      </main>
      <Footer />
    </div>
  );
}
