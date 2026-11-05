# Traceability Matrix
## Madanpur Rahmania High School Digital Platform

---

### Matrix Mapping: User Requirements -> Architectural Components -> Verification

| Req ID | Requirement Description | Architecture / Implementation Component | Database / Security Entity | Verification Test ID |
|---|---|---|---|---|
| **REQ-01** | Authentic School Crest & Institutional Identity (EIIN 112380, Est. 1937) | `components/Hero.tsx`, `components/Navbar.tsx`, `layout.tsx` | `site_settings` | `TST-01`, Visual Inspection |
| **REQ-02** | Bilingual Content Presentation (Bangla & English) | `lib/i18n/dictionaries.ts`, `lib/i18n/context.tsx`, `components/LanguageSwitcher.tsx` | All bilingual table columns (`_bn`, `_en`) | `TST-05` |
| **REQ-03** | Filterable Notices & Announcements with PDF downloads | `components/Noticeboard.tsx`, `components/NoticeTicker.tsx` | `notices` table | `TST-01`, `TST-02` |
| **REQ-04** | Foundation Heritage with Dual-Narrative Founder Documentation | `components/AboutHeritage.tsx` | `school_pages` / Static historical record | Visual & Historical Audit |
| **REQ-05** | Academic Curriculum & Class 6-10 Streams (Science, Commerce, Humanities) | `components/Academics.tsx` | Verified curriculum registry | Content verification |
| **REQ-06** | Admission Procedures & Government Digital Lottery Guidelines | `components/Admissions.tsx` | `public_downloads` & admissions guide | User flow test |
| **REQ-07** | Campus Infrastructure & Facilities (Lab, Shahid Minar, Playground) | `components/Facilities.tsx` | Verified asset store | Component test |
| **REQ-08** | Zero-Fabrication Administration Roster | `components/Administration.tsx` | `profiles`, Verification placeholders | Anti-fabrication audit |
| **REQ-09** | Photo & Event Media Gallery | `components/GallerySection.tsx` | `gallery_albums`, `media_assets` | Image loading audit |
| **REQ-10** | Public Downloads Center (Syllabus, Routine, Forms) | `components/DownloadsCenter.tsx` | `public_downloads` | `TST-01`, File link test |
| **REQ-11** | Contact Form with Anti-Spam Honeypot & Geolocation | `components/ContactSection.tsx`, `app/api/contact/route.ts` | `contact_messages` | `TST-03`, `TST-04` |
| **REQ-12** | WCAG 2.2 AA Accessibility (Font Scaler, High Contrast, Keyboard Nav) | `components/AccessibilityBar.tsx`, `app/globals.css` | A11y state engine | `TST-06` |
| **REQ-13** | Secure Admin Portal with Role-Based Access Control | `app/admin/*`, `lib/supabase/*` | `user_roles`, Supabase Auth | `TST-08` |
| **REQ-14** | Database Row Level Security (RLS) & Audit Trails | `supabase/migrations/001_initial_schema.sql` | `audit_logs`, RLS policies | `TST-01`, `TST-02`, `TST-04` |
