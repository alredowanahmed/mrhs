# DESIGN.md - Design System, Typography & UI Guidelines

This document specifies the exact visual language, color tokens, typography rules, layout hierarchy, and component conventions verified in this project.

---

## 1. Design DNA & Visual Hierarchy

- **Aesthetic**: Premium, editorial-academic, minimalist, high-contrast, and respectful of an 89-year historic institution.
- **Atmosphere**: Deep institutional navy foundations paired with warm champagne gold accents and crisp slate-50/100 content surfaces.
- **Zero AI-Slop Discipline**:
  - No generic purple/blue gradients or random floating neon orbs.
  - No text inside tiny pill tags when clean typography or badges work better.
  - Authentic, verified campus photography instead of stock models.
  - Generous whitespace and restrained component density.

---

## 2. Color Palette & Tokens

| Token / Usage | Hex / Tailwind | Purpose |
|---|---|---|
| **Primary Navy** | `#061426` / `#07172F` / `#0A1F3E` | Hero background, sticky navbar, footer, primary institutional identity |
| **Accent Gold** | `#EAB308` / `#F59E0B` (`amber-400` / `amber-300`) | Honors, Est. 1937 badges, key highlights, active states |
| **Secondary Teal / Emerald** | `emerald-500` / `teal-600` | Admissions CTA buttons, success indicators, verified status |
| **Sky Blue** | `sky-400` / `sky-300` / `sky-700` | Academic links, secondary metadata tags, information callouts |
| **Light Content Surface** | `#F8FAFC` (`slate-50`) / `#FFFFFF` | Core reading sections, tables, cards, public downloads |
| **Dark Contrast Text** | `#0F172A` (`slate-900`) / `#334155` (`slate-700`) | High-contrast readable body copy |
| **Muted Meta Text** | `#64748B` (`slate-500`) / `#94A3B8` (`slate-400`) | Timestamps, subtitles, captions |

---

## 3. Typography System

### 3.1 Font Pairing
- **Primary Sans**: System geometric sans (`ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`).
- **Accent Editorial Serif**: `font-serif italic font-normal`. Used intentionally for one contrast word/phrase in major section titles (e.g., `মদনপুর রহমানিয়া <span className="font-serif italic font-normal text-amber-300">উচ্চ বিদ্যালয়</span>`).
- **Bengali Primary**: Clean rendering using default system Bengali fonts (`Kalpurush`, `SolaimanLipi`, `Noto Sans Bengali`, `Hind Siliguri`, `sans-serif`).
- **Code / Identifiers**: `font-mono font-bold` for EIIN (112380), Center Code (848), phone numbers, and application IDs.

### 3.2 Heading Hierarchy
- **Hero Title**: `text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.14]`
- **Section Heading**: `text-3xl sm:text-4xl font-black tracking-tight text-slate-900`
- **Sub-section / Card Title**: `text-lg sm:text-xl font-bold text-slate-900`
- **Eyebrow Tag**: `text-xs font-bold uppercase tracking-wider`

---

## 4. Glassmorphism System (`globals.css`)

```css
.glass-panel {
  background: rgba(10, 29, 56, 0.78);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.glass-card-light {
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(226, 232, 240, 0.8);
}
```

---

## 5. Animation Conventions

- **Marquee**: Continuous 32s linear loop (`@keyframes marquee`) for institutional accreditations and partners with soft gradient side masks. Pauses on hover.
- **Card Hover**: Subtle `hover:-translate-y-0.5` or `hover:-translate-y-1` with shadow elevation. No jarring bounces.
- **Transitions**: Smooth `transition-all duration-200` or `duration-300`.
- **Motion Reduction**: Respects native CSS preferences; animations are decorative and never block user interaction.

---

## 6. Accessibility & Responsiveness (WCAG 2.2 AA)

- **Skip to Content**: Top-level hidden link `#main-content`, revealed on keyboard focus.
- **High-Contrast Mode**: Built-in toggle in `AccessibilityBar.tsx` activating `.contrast-high` overrides (black background `#000000`, white text `#FFFFFF`, yellow links `#FFFF00`).
- **Font Scaler**: Dynamic root font scaler (`normal`, `large`, `extra-large`).
- **Focus Rings**: `:focus-visible { outline: 2px solid #38BDF8 !important; outline-offset: 2px !important; }`.
- **Responsive Breakpoints**:
  - `sm` (640px): Mobile phone view, stacked buttons, hamburger menu.
  - `md` (768px): Tablet view, 2-column grids.
  - `lg` (1024px): Desktop view, full multi-column layouts, sticky navbar.
  - `xl` (1280px): Expanded widescreen desktop, complete horizontal navigation.

---

## 7. Institutional Header Architecture (`AccessibilityBar.tsx`, `Navbar.tsx`, `NoticeTicker.tsx`)

- **Top Utility Bar (`AccessibilityBar.tsx`, `#0F2C59`)**: Displays live Supabase-backed EIIN, exam center code/name, establishment year, and campus location on the left, paired with database contact phone, language switcher (`বাংলা | English | দ্বিভাষিক`), text scaler (`A / A+ / A++`), and high-contrast toggle on the right. On mobile (`< sm`), stays on a single compact row (`EIIN` + `বাংলা / English` switch + contrast button), while full bilingual/text-scale/contact controls live inside the mobile drawer (`Navbar.tsx`). Missing DB values are omitted gracefully without fallback text.
- **Main Branding & Navigation Header (`Navbar.tsx`, sticky `bg-white` + `bg-slate-50`)**:
  - **Branding Band**: Large transparent institutional crest (from Supabase `school_settings` / `gallery_media`, falling back to `https://l.top4top.io/p_3962opewn1.png` if unset or unreachable), bilingual school title & subtitle/address, site search modal trigger, and quick CTA buttons (`Notices`, `Admissions`, `Contact`, `Admin Portal`).
  - **Global Navigation Strip (`bg-slate-50 border-t border-slate-200`)**: Horizontal single-line navigation links wired to `t.nav` in `src/lib/i18n/dictionaries.ts` with active route styling and responsive mobile drawer below `md`.
- **Notice Ticker (`NoticeTicker.tsx`, `bg-amber-50`)**: Thin announcement strip below the header displaying the latest published/pinned circular from `notices`, linking directly to `/notices`.

---

## 8. Enterprise SaaS ERP Portal Design System (`.erp-portal`)

All three authenticated portals (**Admin Dashboard**, **Teacher Portal**, **Student & Guardian Portal**) and portal login screens (`/portal/login`, `/admin/login`) use a dedicated light enterprise SaaS design system strictly scoped inside `.erp-portal` (without altering public website navy styling):

- **Color Tokens**:
  - Primary Canvas Background: `#F5F7FA`
  - Cards & Panels: `#FFFFFF` (`1px solid #E2E8F0`)
  - Primary Brand Green (exclusively primary actions & active navigation states): `#15803D` (hover `#166534`, active tint `#F0FDF4`, border `#BBF7D0`)
  - Primary Text: `#172033`
  - Secondary / Muted Text: `#64748B`
  - Semantic Status: Success `#16A34A`, Warning `#D97706`, Error `#DC2626`
- **Typography**: `Noto Sans Bengali`, `Plus Jakarta Sans`, and `JetBrains Mono` (`tabular-nums` for IDs, rolls, marks, dates, and `৳` amounts).
- **Application Shell (`src/components/erp/ui/ErpShell.tsx`)**:
  - Fixed collapsible left sidebar (`260px` expanded / `72px` icon-only collapsed persisted in `localStorage`) with collapsible navigation groups, a contextual bottom highlight card, and dedicated Next.js sub-routes.
  - Compact `56px` (mobile) / `64px` (desktop) sticky top header with school crest/name/EIIN, `⌘K` quick module search, real notifications popover, and profile dropdown.
  - Scrollable content canvas (`max-w-[1440px]`) with dynamic breadcrumbs, `PageHeader`, `ErpFilterTabs`, `ErpTrendChart`, and `ErpDonutChart` pure-SVG analytics.
  - Mobile off-canvas left drawer plus a 4-slot thumb-zone bottom navigation bar (`lg:hidden`) with `>= 44px` touch hitboxes (`min-h-[44px]` inputs/buttons and mobile card layouts for marks entry, attendance, and admissions) ensuring senior faculty usability with zero horizontal overflow.

---

## 9. A4 Print Layout & Typography System (`src/app/globals.css`)

All official printable documents enforce exact color fidelity (`print-color-adjust: exact`), unclipped modal flow (`print-modal-root`, `print-modal-panel`), repeating table headers (`thead { display: table-header-group; }`), and non-splitting blocks (`break-inside: avoid`):

| Document Type | Print Class / Named `@page` | Orientation & Margins | Key Features |
|---|---|---|---|
| **Marksheets** (`MarksheetModal.tsx`, `/results`) | `.print-marksheet` (`mrhs-a4-portrait`) | A4 Portrait (`9mm 10mm`) | Double navy border, crest watermark, compact `8.5pt` `tabular-nums` marks table, grading scale strip, non-splitting 3-signatory footer |
| **Cumulative Transcript** (`StudentTranscriptModal.tsx`) | `.print-transcript` (`mrhs-a4-portrait`) | A4 Portrait (`9mm 10mm`) | Repeating table header across multi-page exam history, row `break-inside: avoid`, grading legend, non-splitting signatures |
| **Tabulation & Exam Reports** (`AdminExamReportsPanel.tsx`) | `.print-report-landscape` (`mrhs-a4-landscape`) / `.print-transcript` | A4 Landscape (`8mm 9mm`) for tabulation; Portrait for merit/class sheets | Compact cell padding (`.print-table-compact`), repeating subject code headers, clean multi-page pagination |
| **Digital Certificates** (`CertificatePrintModal.tsx`) | `.print-certificate` (`mrhs-a4-certificate`) | A4 Portrait (`8mm`, single sheet) | Ornate navy double border + gold inner hairline, serif English contrast wording, bilingual body for all 5 certificate types, revoked stamp overlay, real `QrCodeSvg` verification block |
