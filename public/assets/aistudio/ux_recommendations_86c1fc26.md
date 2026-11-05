# UX/UI Recommendations & User Journey Specifications

## 1. Primary User Personas & Critical User Journeys

### Persona A: The Rural Guardian / Parent (অভিভাবক)
- **Profile:** Accessing the website via an affordable 4G smartphone; primarily Bangla-speaking; seeking admissions deadlines or exam results.
- **Pain Point:** Cluttered websites with non-responsive tables, large unoptimized PDF downloads that freeze low-RAM mobile devices.
- **UX Recommendation:**
  - Fast-loading "Notice Ticker" and "Admissions Button" directly on the first mobile screen.
  - One-tap phone calling to the school helpdesk.
  - Instant mobile-friendly tabular views for fees and dates before offering PDF downloads.

### Persona B: Current Student (শিক্ষার্থী)
- **Profile:** Seeking examination routines, holiday announcements, syllabus copies, or sports schedule updates.
- **Pain Point:** Difficult-to-find links buried under bureaucratic text.
- **UX Recommendation:**
  - Dedicated "Student Hub" floating action button or bottom navigation tab on mobile.
  - High-visibility countdown badges for upcoming term and SSC examinations.

### Persona C: Educational Board Official / Inspector (শিক্ষা কর্মকর্তা)
- **Profile:** Accessing via desktop browser to verify school accreditation, teacher statistics, and infrastructure details.
- **UX Recommendation:**
  - Institutional metadata bar in the footer with verified EIIN (112380), school code, land records, and board affiliation seal.
  - Institutional summary page (`/about/profile`) with clear statutory documentation.

## 2. Bandwidth & Performance Optimization Framework
Given mobile network constraints in semi-rural areas:
- **Target Performance Budget:** Core web vitals with Largest Contentful Paint (LCP) < 2.0s, Cumulative Layout Shift (CLS) < 0.05.
- **Image Delivery:** Next-generation AVIF/WebP formats with responsive image source-sets (`sizes="(max-width: 768px) 100vw, 50vw"`).
- **Offline Cache:** Lightweight Service Worker caching emergency school notices and contact information for offline availability.
