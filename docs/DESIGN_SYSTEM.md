# Design System & Component Library
## Madanpur Rahmania High School

---

### 1. Typography Scales
- **Bengali Primary:** Noto Sans Bengali / Hind Siliguri, system Bengali fallbacks.
- **English Primary:** Plus Jakarta Sans / Inter / system sans-serif.
- **Type Scale:**
  - Hero Headline: `text-3xl md:text-5xl font-extrabold tracking-tight`
  - Section Title: `text-2xl md:text-3xl font-bold tracking-tight text-slate-900`
  - Subheading / Lead: `text-lg md:text-xl text-slate-600 font-normal leading-relaxed`
  - Body Text: `text-base text-slate-700 leading-relaxed`
  - Metadata / Microcopy: `text-xs md:text-sm font-medium text-slate-500`

---

### 2. Component Archetypes
1. **Button Archetypes:**
   - **Primary Action:** Solid Academic Navy (`bg-[#0F2C59] hover:bg-[#153e7e] text-white px-5 py-2.5 rounded-lg shadow-sm font-medium transition-colors`)
   - **Accent Action:** Vibrant Gold / Amber (`bg-amber-600 hover:bg-amber-700 text-white px-5 py-2.5 rounded-lg shadow-sm font-medium`)
   - **Secondary Outline:** Bordered Slate (`border border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2 rounded-lg font-medium`)
   - **Text Link:** Clean inline text (`text-sky-700 hover:text-sky-900 underline-offset-4 hover:underline font-medium inline-flex items-center gap-1.5`)
2. **Card Archetypes:**
   - **Notice Card:** White surface, subtle slate border (`border border-slate-200/80 rounded-xl p-5 hover:border-sky-500/50 hover:shadow-md transition-all`), top category label, publication date, title, and PDF download attachment.
   - **Academic Track Card:** Highlight border, subject checklist, eligibility guidelines.
   - **Facility Card:** Clean image container, descriptive caption, verified utility.
3. **Modal & Form Controls:**
   - Text Inputs: `border-slate-300 focus:border-sky-600 focus:ring-2 focus:ring-sky-100 rounded-lg p-2.5 text-sm`
   - Labels: `block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5`

---

### 3. Iconic Guidelines
- All icons from `lucide-react`:
  - Institutional / Governance: `Landmark`, `ShieldCheck`, `Award`, `Scale`
  - Academics: `BookOpen`, `GraduationCap`, `Microscope`, `Calculator`, `Languages`
  - Notifications & Media: `Bell`, `FileText`, `Download`, `Image`, `Video`, `Calendar`
  - Navigation & Access: `Globe`, `Contrast`, `ZoomIn`, `ZoomOut`, `Menu`, `X`, `ArrowRight`
