'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { NoticeTicker } from '@/components/NoticeTicker';
import { Academics } from '@/components/Academics';
import { AcademicCalendar } from '@/components/AcademicCalendar';
import { Footer } from '@/components/Footer';

export default function AcademicsPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <NoticeTicker />
      <main className="flex-1">
        <Academics />
        <AcademicCalendar />
      </main>
      <Footer />
    </div>
  );
}
