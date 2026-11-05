'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { Facilities } from '@/components/Facilities';
import { Footer } from '@/components/Footer';

export default function FacilitiesPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <Facilities />
      </main>
      <Footer />
    </div>
  );
}
