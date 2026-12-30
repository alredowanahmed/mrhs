'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { NoticeTicker } from '@/components/NoticeTicker';
import { GallerySection } from '@/components/GallerySection';
import { OurActivitiesSection } from '@/components/OurActivitiesSection';
import { Footer } from '@/components/Footer';

export default function GalleryPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <AccessibilityBar />
      <Navbar />
      <NoticeTicker />
      <main className="flex-1">
        <OurActivitiesSection />
        <GallerySection />
      </main>
      <Footer />
    </div>
  );
}
