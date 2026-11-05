# Test Plan & Verification Strategy
## Madanpur Rahmania High School Digital Platform

---

### 1. Test Scope & Hierarchy
Verification encompasses 5 distinct layers:
1. **Compilation & Static Analysis:** TypeScript `tsc --noEmit`, ESLint (`npm run lint`), build pass (`npm run build`).
2. **Database & Row Level Security (RLS) Tests:** Executable SQL assertions testing anonymous vs authenticated access.
3. **Bilingual Integrity & Formatting:** Verifying zero missing translation keys and zero UI text truncation across Bengali and English.
4. **Accessibility & Responsive Tests:** Keyboard tabbing order, high contrast toggle, font scaling up to 130%, touch target sizes >= 48px.
5. **Anti-Fabrication & Empty State Audit:** Ensuring no mock personas or synthetic teachers exist in any view.

---

### 2. Test Execution Matrix

| Test ID | Test Scenario | Target Component | Expected Outcome | Pass Criteria |
|---|---|---|---|---|
| **TST-01** | Public anonymous user queries notices | Supabase RLS / Client | Only notices with `status = 'published'` returned | Non-published items invisible |
| **TST-02** | Anonymous user attempts INSERT to notices | Supabase RLS | RLS violation error returned (42501) | Write operation blocked |
| **TST-03** | Visitor submits contact message | Contact form / RLS | Message saved; status set to `'unread'` | Successful insertion |
| **TST-04** | Anonymous user attempts to read contact messages | Supabase RLS | 0 rows returned | Privacy protected |
| **TST-05** | Language toggle BN <-> EN | `I18nProvider` | UI elements change seamlessly without refresh | Instant translation |
| **TST-06** | Text scaling widget (+ / -) | `AccessibilityBar` | Document root font scale adjusted to 115% / 130% | No overlapping text |
| **TST-07** | Empty state when category has 0 notices | `Noticeboard` | Displays dignified institutional empty state message | Zero dummy records |
| **TST-08** | Admin authentication & protected route | `/admin/notices` | Unauthenticated redirected to `/admin/login` | Gatekeeper enforced |

---

### 3. Automated Test Verification Script
Located in `supabase/tests/rls_security_test.sql` to validate database policies.
