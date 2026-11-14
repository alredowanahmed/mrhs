'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { NoticeTicker } from '@/components/NoticeTicker';
import { AdmissionPortalView } from '@/components/AdmissionPortalView';
import { Admissions } from '@/components/Admissions';
import { Footer } from '@/components/Footer';

export default function AdmissionPortalPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <NoticeTicker />
      <main className="flex-1">
        <AdmissionPortalView />
        <Admissions />
      </main>
      <Footer />
    </div>
  );
}
