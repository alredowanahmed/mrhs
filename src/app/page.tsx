'use client';

import React from 'react';
import { AccessibilityBar } from '@/components/AccessibilityBar';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { AccreditationRail } from '@/components/AccreditationRail';
import { NoticeTicker } from '@/components/NoticeTicker';
import { Noticeboard } from '@/components/Noticeboard';
import { AboutHeritage } from '@/components/AboutHeritage';
import { Academics } from '@/components/Academics';
import { Admissions } from '@/components/Admissions';
import { Facilities } from '@/components/Facilities';
import { Administration } from '@/components/Administration';
import { TeachersSection } from '@/components/TeachersSection';
import { GallerySection } from '@/components/GallerySection';
import { DownloadsCenter } from '@/components/DownloadsCenter';
import { ContactSection } from '@/components/ContactSection';
import { TestimonialsSection } from '@/components/TestimonialsSection';
import { CallToAction } from '@/components/CallToAction';
import { Footer } from '@/components/Footer';

export default function HomePage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Skip to Main Content Link for Keyboard Accessibility (WCAG 2.2 AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-amber-400 focus:text-slate-950 focus:font-bold focus:rounded-md shadow-lg"
      >
        Skip to main content
      </a>

      {/* Accessibility Header Toolbar */}
      <AccessibilityBar />

      {/* Main 3-Zone Navigation Header */}
      <Navbar />

      {/* Urgent Announcements Marquee */}
      <NoticeTicker />

      {/* Main Page Landmark */}
      <main id="main-content" className="flex-1">
        {/* Hero Section with Official Monogram */}
        <Hero />

        {/* Institutional Accreditation & Affiliation Rail */}
        <AccreditationRail />

        {/* Live Filterable Noticeboard */}
        <Noticeboard />

        {/* School Foundation & Dual Heritage Narrative */}
        <AboutHeritage />

        {/* Classes 6-10 Curricula & Academic Streams */}
        <Academics />

        {/* Admissions Procedures & Digital Lottery Guidance */}
        <Admissions />

        {/* 4.5-Acre Campus & Facilities */}
        <Facilities />

        {/* Governance & Administration with Zero-Fabrication Protocol */}
        <Administration />

        {/* Teacher Highlights Section on Homepage */}
        <TeachersSection isHighlight={true} />

        {/* Verified Photo & Media Gallery */}
        <GallerySection />

        {/* Public Downloads (Syllabi, Routines, Forms) */}
        <DownloadsCenter />

        {/* Community Trust & Alumni Testimonials */}
        <TestimonialsSection />

        {/* Admissions 2026 Call to Action */}
        <CallToAction />

        {/* Contact Coordinates & Feedback Form */}
        <ContactSection />
      </main>

      {/* Institutional Footer */}
      <Footer />
    </div>
  );
}
