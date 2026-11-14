# MVP Scope Specification
## Madanpur Rahmania High School (EIIN: 112380)

---

### 1. In-Scope MVP Modules (Deliverables in Phase 1)
1. **Public Portal Presentation Layer:**
   - **Header & Navigation:** Bilingual brand title, EIIN badge, desktop nav dropdowns, accessible mobile drawer.
   - **Hero Section:** Official school crest (`madanpur_rahmania_high_school_logo_transparent.png`), verified institutional details (Est. 1937, Madanpur, Bandar, Narayanganj), and quick call-to-actions.
   - **Noticeboard Ticker & Feed:** Real-time filterable notices (All, Academic, Exam, Administration) with date, category, status, and PDF attachment download.
   - **About & Heritage:** Historical foundation, dual-narrative founder records (Abdur Rahman Bhuiyan / Mohammad Israfil), core values, mission and vision.
   - **Academics Section:** Classes 6-10 structure, Secondary NCTB curriculum, Science/Business/Humanities disciplines, academic calendar.
   - **Admissions Guide:** Eligibility requirements, DSHE lottery guidelines, required documents list, fee schedule notes.
   - **Campus & Facilities:** Infrastructure showcase (Science Lab, Computer Lab, Playground, Shahid Minar, Library).
   - **Administration & Faculty Transparency:** Transparent display of institutional governance with strict "Authority Verification Pending" disclaimers for unconfirmed rosters (zero fake personas).
   - **Photo & Video Gallery:** Albums for campus life, sports, national day celebrations, and academic ceremonies.
   - **Downloads Center:** Downloadable academic calendar, admission guide, syllabus, exam routines.
   - **Contact & Location:** Madanpur Bandar address, interactive location coordinates, inquiry form with client/server validation.
   - **Bilingual Engine:** Bengali (`bn`) and English (`en`) complete dictionary support with zero layout breakages.
   - **Accessibility Controls:** High contrast mode toggle, text sizing widget (+ / - font scales), skip-to-content links.

2. **Secure Admin Portal (`/admin`):**
   - **Authentication:** Supabase Auth login flow (`/admin/login`) with session management.
   - **Admin Dashboard:** Overview of total notices, news items, downloads, gallery media, and contact submissions.
   - **Notices Management:** Full CRUD interface to create, edit, pin, unpublish, or delete circulars and attach document URLs.
   - **News & Events Management:** Publication of school events, sports day updates, and achievements.
   - **Media Management:** Gallery upload organizer with metadata and captioning.
   - **Downloads Management:** Upload and manage school forms, syllabi, and routines.
   - **Inquiry Management:** Secure viewing and status tracking of contact messages submitted by parents.
   - **Audit Trail:** Security audit log tracking administrative modifications.

3. **Database & Security Layer:**
   - Complete Supabase PostgreSQL migration (`supabase/migrations/001_initial_schema.sql`).
   - Row Level Security (RLS) policies for public reading and authenticated admin writes.
   - Complete SQL test suite verifying RLS constraints (`supabase/tests/rls_security_test.sql`).

---

### 2. Out-of-Scope (Deferred to Phase 2 / Future Roadmap)
- Real-time online tuition fee payment gateway (bKash/Nagad/SSLCommerz integration).
- Complete automated grading and online report card generation engine.
- Biometric teacher/student attendance hardware integration.
- Live interactive exam computer-based testing (CBT) portal.
- Dedicated parent-student mobile application.

---

### 3. Anti-Fabrication Safeguards in MVP
- If a database table is empty, display a clean, dignified empty state: *"কোন বিজ্ঞপ্তি পাওয়া যায়নি / No notices available at this moment"*.
- For teachers/staff, display institutional roles with verified designations or official note: *"শিক্ষক ও পরিচালনা পর্ষদের পূর্ণাঙ্গ তালিকা হালনাগাদ করা হচ্ছে / Full faculty and committee roster is undergoing official verification"*. Never display placeholder names like "John Doe" or fictitious local names.
