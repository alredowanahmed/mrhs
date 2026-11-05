# Product Requirements Document (PRD)
## Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়)
**EIIN:** 112380 | **Board:** Dhaka Board | **Location:** Madanpur, Bandar, Narayanganj | **Established:** 1937

---

### 1. Executive Summary & Purpose
Madanpur Rahmania High School is a historic co-educational secondary school situated in Madanpur, Bandar Upazila, Narayanganj District, established in 1937. The objective of this project is to build an international-standard, secure, accessible, and bilingual (Bengali and English) institutional web portal and administrative management system.

The platform serves prospective students, currently enrolled students, parents, alumni, teachers, educational boards (Dhaka Education Board, BISE Dhaka), and community stakeholders.

---

### 2. Institutional Facts & Verification Boundary
All content within the platform strictly adheres to primary, verified sources:
- **School Name (Bangla):** মদনপুর রহমানিয়া উচ্চ বিদ্যালয়
- **School Name (English):** Madanpur Rahmania High School
- **EIIN:** 112380
- **Dhaka Education Board Center Code:** 848 (Bandar Center)
- **Year of Establishment:** 1937
- **Campus Area:** ~4.5 Acres (reported institutional survey)
- **Location:** Madanpur Bus Stand / Dhaka-Chittagong Highway adjacent, Bandar, Narayanganj - 1411
- **Academic Scope:** Secondary Education (Classes 6 to 10)
- **Discipline Streams:** Science (বিজ্ঞান), Business Studies / Commerce (ব্যবসায় শিক্ষা), Humanities (মান মানবিক)
- **Shift & Gender:** Morning / Day Single Institutional Operation; Co-educational (সহশিক্ষা)
- **Strict Anti-Fabrication Rule:** Unverified roles (such as Head Teacher's current legal appointment tenure or Managing Committee committee roster pending direct school endorsement) are explicitly flagged as `[VERIFICATION REQUIRED / স্কুল কর্তৃপক্ষের অনুমোদন সাপেক্ষে]` and never fabricated with fake names or stock photos.

---

### 3. User Personas & Core Journeys
1. **Prospective Student / Guardian:**
   - Goal: Explore admission eligibility for Classes 6–9, check lottery/selection dates, download application guidelines and fee notices.
   - Flow: Homepage -> Admissions -> Eligibility & Process -> Downloads.
2. **Current Student & Parent:**
   - Goal: Check examination schedules (Term Finals, SSC Model Tests), board announcements, download syllabus and academic calendar.
   - Flow: Homepage / Noticeboard -> Notice Details (with PDF preview & download) -> Academic Calendar.
3. **General Public & Alumni:**
   - Goal: Understand the school's heritage (1937 founding, founder history including Abdur Rahman Bhuiyan and Mohammad Israfil narratives), inspect school facilities (Science Lab, Computer Lab, Playground), verify official EIIN and contact coordinates.
   - Flow: About Us -> History & Heritage -> Facilities -> Gallery -> Contact.
4. **School Administration & Editorial Staff:**
   - Goal: Post time-sensitive notices, upload circular PDFs, manage school news, post event announcements, curate official photo gallery, and review visitor inquiries.
   - Flow: `/admin/login` -> Admin Dashboard -> Notice Manager / News Manager / Gallery Manager -> Audit Trail.

---

### 4. System Capabilities & Feature Matrix
| Module | Scope / Functionality | Security / Compliance |
|---|---|---|
| **Top-Bar & Navigation** | 3-Zone contract: Crest/Brand + single-line nav + Language & Admin CTA | WCAG 2.2 AA Keyboard navigability |
| **Hero & Institutional Header** | Authentic School Crest, Verified EIIN 112380, Est. 1937 badge, Quick Action buttons | Zero visual slop, high-contrast typography |
| **Noticeboard & Circulars** | Categorized (Academic, Exam, Administrative, Emergency), pinned notices, PDF attachments | Supabase RLS public read, editor write |
| **History & Verified Archives** | Dual-narrative documentation (Abdur Rahman Bhuiyan & Mohammad Israfil contributions) | Verifiable historical integrity |
| **Academics & Curricula** | National Curriculum (NCTB) scope for Classes 6-10, grading policy, group subject list | Verified academic data |
| **Admissions Hub** | Circulars, government digital lottery policy (DSHE portal linkage), admission guidelines | Downloadable admission notices |
| **Campus Facilities** | Science laboratory, Shahid Minar, multipurpose playground, library, multimedia classroom | Verified campus infrastructure |
| **Administration** | Governing Body framework, Head Teacher office, verified designations | Zero-fabrication empty state enforcement |
| **Photo & Video Gallery** | Authentic school emblem, verified educational activities, event albums | Safe local & Supabase asset storage |
| **Public Downloads** | Examination routines, holiday calendars, admission forms, scholarship applications | Safe MIME-type validated assets |
| **Contact & Location** | Verified Madanpur location, interactive map link, feedback form, emergency contacts | Rate-limited submission with Honeypot |
| **Admin Portal** | Supabase Auth protected, CRUD for notices, news, media, downloads, and system audit | Strict Row Level Security (RLS) |

---

### 5. Success Criteria & Non-Functional Requirements
- **Performance:** Lighthouse performance score >= 95, First Contentful Paint < 1.0s.
- **Accessibility:** WCAG 2.2 Level AA compliance, semantic HTML, screen reader labels, keyboard tab order, font scale toggle.
- **Multilingual:** Seamless real-time Bengali (`bn`) and English (`en`) toggling without page reload flickers.
- **Security:** Zero client-side privilege leaks; all mutations enforced via Supabase Row Level Security and server actions.
