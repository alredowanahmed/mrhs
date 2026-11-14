# UI/UX Specification & Accessibility Standard
## Madanpur Rahmania High School (EIIN: 112380)

---

### 1. Design Direction & Visual Identity
- **Institutional Persona:** Prestigious, historical (Est. 1937), trustworthy, academic, welcoming to rural and urban Bangladeshi families alike.
- **Color Palette:**
  - **Academic Navy:** `#0F2C59` (Primary Brand, Header, Authority)
  - **Vibrant Blue:** `#1D4ED8` & `#38BDF8` (Accents, active navigation, interactive highlights)
  - **Heritage Gold / Amber:** `#D97706` / `#F59E0B` (Emblem accent, badges, establishment markings)
  - **Neutral Slate / White:** `#F8FAFC` to `#FFFFFF` (Content surfaces, cards, maximum readability)
  - **Text Charcoal:** `#0F172A` (WCAG AAA contrast against light backgrounds)
- **Zero-Pill Discipline:**
  - Metadata, dates, and taxonomies use clean, unboxed text separated by bullets (`·`) or slashes (`/`), avoiding generic AI pill containers.
- **Top-Bar Contract Compliance:**
  - Zone 1: Authentic school crest (`madanpur_rahmania_high_school_logo_transparent.png`) + School Name + Verified EIIN 112380.
  - Zone 2: Single-line semantic navigation links with clean hover underlines.
  - Zone 3: Accessibility tools + Bilingual Switcher (বাংলা / English) + Portal Login CTA.

---

### 2. Layout Structure & Responsive Behavior
- **Mobile First (320px - 767px):** Full-bleed responsive cards, collapsible sticky navigation drawer, large touch targets (minimum 48x48px).
- **Tablet (768px - 1023px):** 2-column grid for notices and academic tracks; compact header.
- **Desktop (1024px+):** 12-column grid system with 1200px / 1280px max-width container, prominent notice marquee, side-by-side heritage timeline and campus highlights.

---

### 3. Accessibility Standards (WCAG 2.2 Level AA)
1. **Color Contrast:** Minimum 4.5:1 for normal text and 3:1 for large text across all themes.
2. **Font Scaling Widget:** Integrated text scaler allowing users to toggle between Normal (100%), Large (115%), and Extra Large (130%) without breaking responsive layouts.
3. **Contrast Toggle:** High-contrast mode toggle for visually impaired visitors.
4. **Keyboard Accessibility:** Visible `:focus-visible` outline rings on all interactive elements, logical `tabindex` sequence, and a "Skip to Main Content" link at the top of the DOM.
5. **Screen Reader Optimization:** Descriptive `aria-label`, `aria-expanded`, and `aria-live="polite"` regions for urgent notice tickers.
