# System Architecture Document
## Madanpur Rahmania High School (মদনপুর রহমানিয়া উচ্চ বিদ্যালয়)

---

### 1. High-Level Architectural Diagram
```
+-------------------------------------------------------------------------------+
|                             CLIENT DEVICES                                    |
|   (Mobile Browsers, Tablets, Desktop Workstations - Bengali & English Users)   |
+-------------------------------------------------------------------------------+
                                      │
                                      ▼ HTTPS / HTTP 2.0
+-------------------------------------------------------------------------------+
|                       NEXT.JS 15 APP ROUTER RUNTIME                           |
|                                                                               |
|  [Public Routes]                                 [Admin Protected Routes]     |
|   - / (Home, Noticeboard, Academics,             - /admin/login               |
|        Admissions, Gallery, Downloads)           - /admin/dashboard           |
|                                                  - /admin/notices             |
|  [Accessibility & I18n Engine]                   - /admin/news                |
|   - Bengali / English Dictionary Provider        - /admin/gallery             |
|   - WCAG 2.2 AA Contrast & Scaler                - /admin/downloads           |
|                                                  - /admin/messages            |
|  [Next.js Server Actions & API Handlers]                                      |
|   - /api/notices (Public cache)                                               |
|   - /api/contact (Rate limiting & honeypot)                                   |
+-------------------------------------------------------------------------------+
                                      │
                                      ▼ Secure Supabase Client (JWT / RLS)
+-------------------------------------------------------------------------------+
|                       SUPABASE POSTGRESQL & AUTH                              |
|                                                                               |
|  [Auth Service]                                  [Storage Buckets]            |
|   - Email/Password Admin Auth                     - notice-documents (Public) |
|   - Secure JWT with Role Claims                   - gallery-photos (Public)   |
|                                                   - public-forms (Public)     |
|  [PostgreSQL 15+ Core Schema]                                                 |
|   - profiles & user_roles (Admin, Editor)                                     |
|   - notices & announcements (Categories, pinned, published_at)                |
|   - news_articles & events (School achievements & calendar)                   |
|   - gallery_albums & media_assets (Verified imagery & captions)               |
|   - public_downloads (Circulars, syllabi, routine PDFs)                      |
|   - contact_messages & audit_logs (Security tracking)                         |
|                                                                               |
|  [Row Level Security (RLS) Engine]                                            |
|   - Anons: SELECT WHERE status = 'published' only                             |
|   - Editors / Admins: INSERT, UPDATE, DELETE with authenticated role check     |
+-------------------------------------------------------------------------------+
```

---

### 2. Multi-Tier Security Boundary
1. **Tier 1 (Public Edge):**
   - Read-only traffic served with optimized caching.
   - Public users can never mutate database state directly.
   - Contact form submissions pass through strict schema validation and honeypot field to stop automated spam.
2. **Tier 2 (Admin Authentication):**
   - Dedicated `/admin/login` entry point.
   - Supabase Auth session tokens stored in secure `HttpOnly`, `SameSite=Lax` cookies.
   - Public user self-registration is strictly forbidden at the database trigger level.
3. **Tier 3 (Database & RLS Engine):**
   - Tables are protected by default: `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
   - Security policies ensure even compromised anon keys cannot alter school records.
   - Audit logging table tracks all administrative updates, timestamps, and editor identities.

---

### 3. Internationalization (i18n) Strategy
- Real-time bilingual state management via React Context (`I18nProvider`).
- Default locale: Bengali (`bn`) representing the school's primary operating language.
- Secondary locale: English (`en`) for international standard compliance, board inspectors, and expatriate alumni.
- All institutional facts, labels, buttons, navigation items, and empty-state placeholders are fully mapped in `dictionaries.ts`.
