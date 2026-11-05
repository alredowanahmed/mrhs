'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { AboutHeritage } from '@/components/AboutHeritage';
import { Footer } from '@/components/Footer';

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <main className="flex-1">
        <AboutHeritage />
      </main>
      <Footer />
    </div>
  );
}
