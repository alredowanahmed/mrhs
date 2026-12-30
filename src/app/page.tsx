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
import { AcademicCalendar } from '@/components/AcademicCalendar';
import { Admissions } from '@/components/Admissions';
import { Facilities } from '@/components/Facilities';
import { Administration } from '@/components/Administration';
import { TeachersSection } from '@/components/TeachersSection';
import { GallerySection } from '@/components/GallerySection';
import { OurActivitiesSection } from '@/components/OurActivitiesSection';
import { DownloadsCenter } from '@/components/DownloadsCenter';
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

        {/* Live Noticeboard Highlights (top 3 circulars -> /notices) */}
        <Noticeboard isHighlight={true} />

        {/* School Heritage Summary (-> /about) */}
        <AboutHeritage isHighlight={true} />

        {/* Secondary Streams Overview (-> /academics) */}
        <Academics isHighlight={true} />

        {/* Live Academic Calendar Upcoming Preview (-> /academics#academic-calendar) */}
        <AcademicCalendar isHighlight={true} />

        {/* Admissions & Digital Lottery Highlight (-> /admission-portal) */}
        <Admissions isHighlight={true} />

        {/* Campus Facilities & Co-Curricular Highlight (-> /facilities) */}
        <Facilities isHighlight={true} />

        {/* Governance & Administration Highlight (-> /administration) */}
        <Administration isHighlight={true} />

        {/* Teacher Highlights Section on Homepage (-> /teachers) */}
        <TeachersSection isHighlight={true} />

        {/* Tabbed Video & Activity Showcase (-> /gallery#our-activities) */}
        <OurActivitiesSection isHighlight={true} />

        {/* Verified Photo & Media Gallery Highlights (-> /gallery) */}
        <GallerySection isHighlight={true} />

        {/* Public Downloads Highlights (-> /downloads) */}
        <DownloadsCenter isHighlight={true} />

        {/* Community Trust & Alumni Testimonials */}
        <TestimonialsSection />

        {/* Admissions 2026 & Contact Call to Action (-> /admission-portal & /contact) */}
        <CallToAction />
      </main>

      {/* Institutional Footer */}
      <Footer />
    </div>
  );
}
