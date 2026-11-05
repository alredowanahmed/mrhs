# Threat Model & Cybersecurity Assessment
## Madanpur Rahmania High School Digital Platform

---

### 1. Threat Landscape & Asset Identification
As a prominent educational institution in Bandar, Narayanganj serving over ~4,000 students and families, the platform handles:
- **Critical Assets:** Institutional authenticity, official examination notices, admission circulars, official contact inquiries, and administrative credentials.
- **Potential Threat Actors:**
  1. Script kiddies / automated scanners looking for exposed environment secrets or unsecured API routes.
  2. Spammers attempting contact form abuse or denial-of-service on notice downloads.
  3. Disgruntled actors attempting unauthorized modification of school notices or announcements.

---

### 2. STRIDE Assessment Matrix

| Threat Category | Potential Attack Vector | Platform Mitigation & Countermeasure |
|---|---|---|
| **Spoofing** | Attacker impersonating school authority to publish fake exam delays or admission notices | Supabase Auth with strict password policy, MFA support, no public registration, RLS enforcement. |
| **Tampering** | Modification of published notice PDF links or school bank details | Row Level Security allows modifications solely to verified user IDs with `'admin'` role; audit logs record any edits. |
| **Repudiation** | An admin user denies creating or deleting a circular | Immutable `audit_logs` table records every administrative write action, timestamp, and user UUID. |
| **Information Disclosure** | Leakage of parent/guardian contact messages, student inquiries, or environment variables | Zero secrets in client code (no `NEXT_PUBLIC_` for service keys); contact messages table accessible only by authenticated admins. |
| **Denial of Service** | Flooding contact form endpoint or scraping large PDF attachments | Client/server validation, honeypot field on contact form, Next.js edge caching on static assets. |
| **Elevation of Privilege** | Normal user attempting to call admin CRUD endpoints | API routes and Server Actions verify Supabase Auth session role server-side; RLS rejects unauthorized tokens. |

---

### 3. Vulnerability Controls
- **Content Security Policy (CSP):** Configured headers preventing unauthorized script execution and restricting image sources.
- **Cross-Site Scripting (XSS):** React JSX default HTML escaping prevents DOM injection. No usage of unsanitized `dangerouslySetInnerHTML`.
- **SQL Injection:** Exclusively parameterized queries and ORM calls via Supabase JS SDK; zero raw string interpolation in queries.
- **Anti-Fabrication Guardrail:** School faculty list explicitly blocks synthetic data placeholders. If information is unconfirmed by school authorities, the system displays an official verification badge.
