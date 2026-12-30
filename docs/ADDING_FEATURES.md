# ADDING_FEATURES.md - Safe Expansion Playbook (Zero Breakage)

Use this playbook whenever you (or any future AI model) add a new feature weeks or months from now. It guarantees existing **Public**, **Admin**, **Teacher**, **Student/Guardian**, **Admission**, and **Payment** features stay intact.

---

## 1. Before You Touch Any File
1. Read `/AGENTS.md` and `/PROJECT_INDEX.md`.
2. Read **only** the doc for your area (`/docs/DATA_MODEL.md`, `/docs/FEATURES.md`, `/docs/TECHNICAL.md`, or `/docs/DECISIONS.md`).
3. Check the latest migration number in `/supabase/migrations/` (currently `023_direct_mfs_sms_verify.sql`). Your next migration MUST be `024_<feature_name>.sql`.

---

## 2. How to Add Each Kind of Feature Safely

### A. Adding a New Page or Dashboard Sub-Route
- Create a **new** folder: `src/app/<portal>/<new-slug>/page.tsx`.
- Put complex UI inside a **new** component file (e.g., `src/components/erp/<Portal><Feature>Panel.tsx`) using existing styles from `src/components/erp/ui/erp-styles.ts` and `ErpPrimitives.tsx`.
- Add the navigation link surgically (1 line) without modifying or deleting existing links.
- Do NOT touch unrelated portal layouts or contexts.

### B. Adding a New Database Table or Column
- Create a **new** SQL file `supabase/migrations/02X_<name>.sql` (never edit old migrations).
- Use `CREATE TABLE IF NOT EXISTS ...` or `ALTER TABLE ... ADD COLUMN IF NOT EXISTS ...`.
- Always enable RLS, explicitly `REVOKE ALL FROM anon;` (unless intentionally public non-PII), define clear `is_school_admin()` / `is_school_teacher()` / `can_access_student()` policies, and finish with:
  ```sql
  NOTIFY pgrst, 'reload schema';
  ```
- Add matching optional TypeScript fields in `src/types/erp.ts` or `src/types/database.ts` without renaming existing fields.

### C. Adding a New Backend API Route
- Place under:
  - `src/app/api/erp/<feature>/route.ts` for authenticated Admin/Teacher/Student ERP actions (always call `verifyServerAuth(req, ALLOWED_ROLES)`).
  - `src/app/api/payments/<feature>/route.ts` for payment actions (keep secrets server-side in `process.env` + empty placeholder in `.env.example`).
- Always validate inputs with `zod`, rate-limit with `checkRateLimit`, use parameterized Supabase queries, and avoid returning raw DB error messages (`safeErrorMessage`).
- Only add a route to `WEBHOOK_BYPASS_PATHS` in `src/middleware.ts` if it is a server-to-server webhook verified with a timing-safe secret/signature.

### D. Adding a Quick Action / Card to an Existing Portal
- Insert **additively** into the existing page without removing existing cards, stats, or modal triggers.
- Reuse existing context hooks (`useAdminPortal`, `useTeacherPortal`, `useStudentPortal`). Do NOT remove or rename properties on those context interfaces.

### E. Mandatory Checks Before Finishing
Run all three checks:
```bash
npm run verify:safe   # Checks routes, DEC invariants, migration numbering & secret boundaries
npm run lint          # ESLint + React hooks check
npm run build         # Full Next.js production build & TypeScript check
```
Then update:
- `/docs/FEATURES.md` (new user workflow)
- `/docs/DATA_MODEL.md` (if SQL migration added)
- `/docs/TECHNICAL.md` (if new API route or env var added)
- `/PROJECT_INDEX.md` (route/migration count & lookup matrix)

---

## 3. Ready-to-Paste Prompt for Future AI Sessions

### বাংলা (কপি করে পেস্ট করুন)
> প্রথমে `/AGENTS.md`, `/PROJECT_INDEX.md`, এবং `/docs/ADDING_FEATURES.md` পড়ে নাও। আমার বর্তমান ওয়েবসাইটের কোনো পেজ, পোর্টাল (Admin / Teacher / Student / Public), API, বা ডেটাবেস টেবিল ডিলিট বা ভেঙে ফেলা যাবে না। শুধু নিচের নতুন ফ্যাসিলিটিটি আলাদা মডিউল ও নতুন sequential SQL migration (যদি লাগে) হিসেবে অ্যাড করো। কাজ শেষে `npm run verify:safe`, `npm run build`, এবং `npm run lint` চালিয়ে নিশ্চিত করো, আর `/docs/*` ও `/PROJECT_INDEX.md` আপডেট করো।
>
> **নতুন ফ্যাসিলিটি:** [এখানে আপনার নতুন ফিচারের বিবরণ লিখুন]

### English (Copy & Paste)
> First read `/AGENTS.md`, `/PROJECT_INDEX.md`, and `/docs/ADDING_FEATURES.md`. Do NOT delete, rename, or break any existing page, portal (Admin / Teacher / Student / Public), API route, context field, or database table. Add the requested feature strictly additively using new modular component(s) and a new sequential SQL migration (if needed). Finish by running `npm run verify:safe`, build, and lint, and update the matching `/docs/*` files and `/PROJECT_INDEX.md`.
>
> **New Feature:** [Describe your new feature here]
