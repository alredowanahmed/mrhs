# Deployment Guide & Operations Manual
## Madanpur Rahmania High School Platform

---

### 1. Prerequisites
- Node.js 20.x or higher
- Supabase Project (PostgreSQL 15+, Auth, Storage)
- Vercel or Node.js hosting platform (Docker, PM2, or VPS)
- Institutional Domain: `madanpur-rahmania.edu.bd` (or configured custom domain)

---

### 2. Environment Configuration
Create `.env.local` based on `.env.example`:
```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# School Institutional Constants
NEXT_PUBLIC_SCHOOL_EIIN=112380
NEXT_PUBLIC_BOARD_CENTER_CODE=848
```

---

### 3. Database Deployment & Migrations
1. Log into your Supabase Dashboard -> **SQL Editor**.
2. Run the migration script located at `supabase/migrations/001_initial_schema.sql`.
3. Verify that all 9 tables are created with Row Level Security enabled.
4. Create the initial administrative user under **Authentication -> Users**.
5. Assign the `'admin'` role to the newly created user in `user_roles`:
```sql
INSERT INTO public.user_roles (user_id, role)
VALUES ('<USER-UUID-FROM-AUTH>', 'admin');
```

---

### 4. Build & Production Verification
```bash
# Install dependencies
npm install

# Run static linting
npm run lint

# Compile production build
npm run build

# Start production server
npm run start
```

---

### 5. Maintenance & Disaster Recovery
- **Daily Automated Backups:** Supabase automated daily WAL backups.
- **Audit Trails:** Routine inspection of `audit_logs` for any administrative activity.
- **SSL / TLS:** Enforce strict HTTPS with HTTP Strict Transport Security (HSTS).
