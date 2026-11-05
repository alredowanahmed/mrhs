# Row Level Security (RLS) & Security Policy
## Madanpur Rahmania High School (EIIN: 112380)

---

### 1. Security Philosophy
In accordance with zero-trust architecture and OWASP Top 10 recommendations:
1. **Public Read Isolation:** Anonymous users (`anon`) have `SELECT` privileges only on active, published records (`status = 'published'`). Draft, archived, or internal documents are strictly shielded.
2. **Restricted Mutations:** All `INSERT`, `UPDATE`, and `DELETE` queries are denied to anonymous clients. Only authenticated administrators (`authenticated`) possessing the `'admin'` or `'editor'` role in `user_roles` can mutate content.
3. **Contact Inquiries Privacy:** Contact messages from the public website can only be `INSERT`ed by public users (subject to rate limiting & honeypot). Once inserted, only authenticated administrators can `SELECT` or read messages. No visitor can read another visitor's inquiry.
4. **Audit Immutability:** Audit records (`audit_logs`) can be inserted by triggers or authenticated administrative sessions, but can never be deleted or updated by any standard role (`DELETE`/`UPDATE` blocked).

---

### 2. Concrete RLS Policies Matrix

| Table | Anonymous (`anon`) | Authenticated (`authenticated` / editor) | Super Admin (`admin`) |
|---|---|---|---|
| `notices` | SELECT (published only) | SELECT, INSERT, UPDATE | SELECT, INSERT, UPDATE, DELETE |
| `news_articles` | SELECT (published only) | SELECT, INSERT, UPDATE | SELECT, INSERT, UPDATE, DELETE |
| `events` | SELECT (published only) | SELECT, INSERT, UPDATE | SELECT, INSERT, UPDATE, DELETE |
| `gallery_albums` | SELECT (all) | SELECT, INSERT, UPDATE | ALL |
| `media_assets` | SELECT (all) | SELECT, INSERT, UPDATE | ALL |
| `public_downloads` | SELECT (all) | SELECT, INSERT, UPDATE | ALL |
| `contact_messages` | INSERT only | SELECT, UPDATE (status) | ALL |
| `user_roles` | None (denied) | SELECT (own role) | ALL |
| `audit_logs` | None (denied) | None (denied) | SELECT only |

---

### 3. Policy Definitions (SQL)

```sql
-- Helper function to check admin role
CREATE OR REPLACE FUNCTION auth.is_school_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS on all tables
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Notices Policies
CREATE POLICY "Public users can view published notices"
  ON public.notices FOR SELECT
  USING (status = 'published');

CREATE POLICY "Admins can manage all notices"
  ON public.notices FOR ALL
  TO authenticated
  USING (auth.is_school_admin())
  WITH CHECK (auth.is_school_admin());

-- Contact Messages Policies
CREATE POLICY "Public users can submit contact inquiries"
  ON public.contact_messages FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Only admins can view contact messages"
  ON public.contact_messages FOR SELECT
  TO authenticated
  USING (auth.is_school_admin());
```
