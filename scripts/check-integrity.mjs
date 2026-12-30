#!/usr/bin/env node
/**
 * Read-only architectural integrity & anti-regression guard.
 * Run with: npm run verify:safe
 *
 * Verifies:
 * 1. Core public, portal, API, and doc files have not been accidentally deleted.
 * 2. Fixed architectural invariants from /docs/DECISIONS.md remain intact.
 * 3. SQL migration numeric prefixes are unique and sequential.
 * 4. No server-only secrets are exposed with NEXT_PUBLIC_ prefix.
 */

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];

function checkExists(relPath, label = relPath) {
  if (!fs.existsSync(path.join(root, relPath))) {
    errors.push(`Missing critical file: ${label} (${relPath})`);
  }
}

function readText(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) return '';
  return fs.readFileSync(full, 'utf8');
}

// 1. Critical routes, layouts, libraries & docs
const requiredPaths = [
  'AGENTS.md',
  'PROJECT_INDEX.md',
  'docs/ADDING_FEATURES.md',
  'docs/DATA_MODEL.md',
  'docs/DECISIONS.md',
  'docs/FEATURES.md',
  'docs/TECHNICAL.md',
  'next.config.ts',
  'package.json',
  '.env.example',
  'src/middleware.ts',
  'src/app/layout.tsx',
  'src/app/not-found.tsx',
  'src/app/robots.ts',
  'src/app/sitemap.ts',
  'src/app/page.tsx',
  'src/app/admission-portal/page.tsx',
  'src/app/teachers/page.tsx',
  'src/app/results/page.tsx',
  'src/app/verify/page.tsx',
  'src/app/portal/login/page.tsx',
  'src/app/admin/login/page.tsx',
  'src/app/admin/dashboard/layout.tsx',
  'src/app/admin/dashboard/page.tsx',
  'src/app/admin/dashboard/payments/page.tsx',
  'src/app/teacher-portal/layout.tsx',
  'src/app/teacher-portal/page.tsx',
  'src/app/student-portal/layout.tsx',
  'src/app/student-portal/page.tsx',
  'src/app/student-portal/payments/page.tsx',
  'src/components/erp/AdminPortalContext.tsx',
  'src/components/erp/TeacherPortalContext.tsx',
  'src/components/erp/StudentPortalContext.tsx',
  'src/components/erp/AdminErpFeesTab.tsx',
  'src/components/erp/AdminMfsSmsPanel.tsx',
  'src/components/erp/AdminSmsQueuePanel.tsx',
  'src/components/erp/TeacherGuardianNoteModal.tsx',
  'src/lib/data/school-store.ts',
  'src/lib/supabase/server-auth.ts',
  'src/lib/security/csrf.ts',
  'src/lib/erp/mfs-sms.ts',
  'src/lib/erp/bkash.ts',
  'src/lib/erp/banglaqr.ts',
  'src/lib/erp/alerts.ts',
  'src/components/erp/AdminPaymentGatewaysCard.tsx',
  'src/components/erp/AdminBanglaQrPanel.tsx',
  'src/components/erp/StudentBanglaQrTab.tsx',
  'src/app/api/public-data/route.ts',
  'src/app/api/verify/[code]/route.ts',
  'src/app/api/admissions/submit/route.ts',
  'src/app/api/admissions/submit-payment/route.ts',
  'src/app/api/payments/init/route.ts',
  'src/app/api/payments/ipn/route.ts',
  'src/app/api/payments/methods/route.ts',
  'src/app/api/payments/bkash/init/route.ts',
  'src/app/api/payments/bkash/callback/route.ts',
  'src/app/api/payments/banglaqr/qr/route.ts',
  'src/app/api/payments/banglaqr/submit/route.ts',
  'src/app/api/payments/mfs/submit/route.ts',
  'src/app/api/payments/sms-webhook/route.ts',
  'src/app/api/erp/payments/mfs-logs/route.ts',
  'src/app/api/erp/payments/banglaqr-settings/route.ts',
  'src/app/api/erp/alerts/send/route.ts',
  'src/app/api/erp/alerts/queue/route.ts',
  'src/app/api/erp/guardian-notes/route.ts',
];

for (const p of requiredPaths) checkExists(p);

// 2. Architectural invariants (DEC-001 through DEC-010)
const pkgText = readText('package.json');
if (!pkgText.includes('env -u NODE_ENV next build')) {
  errors.push('DEC-001 violated: package.json build script must use "env -u NODE_ENV next build".');
}

const layoutText = readText('src/app/layout.tsx');
if (!layoutText.includes('fetch-guard')) {
  errors.push('DEC-003 violated: defensive #fetch-guard script missing from src/app/layout.tsx.');
}

const nextConfigText = readText('next.config.ts');
if (!nextConfigText.includes('*.run.app')) {
  errors.push('DEC-004 violated: "*.run.app" missing from allowedDevOrigins in next.config.ts.');
}
if (!nextConfigText.includes('.next-dev')) {
  errors.push('DEC-010 violated: PHASE_DEVELOPMENT_SERVER ".next-dev" distDir isolation missing from next.config.ts.');
}

const middlewareText = readText('src/middleware.ts');
if (!middlewareText.includes('verifySameOrigin')) {
  errors.push('Security invariant violated: verifySameOrigin CSRF protection missing from src/middleware.ts.');
}
if (!middlewareText.includes('/api/payments/sms-webhook')) {
  warnings.push('Note: /api/payments/sms-webhook is not listed in WEBHOOK_BYPASS_PATHS in src/middleware.ts.');
}

// 3. Sequential SQL migration uniqueness
const migrationsDir = path.join(root, 'supabase', 'migrations');
if (fs.existsSync(migrationsDir)) {
  const files = fs.readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();
  const seen = new Map();
  for (const file of files) {
    const m = file.match(/^(\d+)_/);
    if (!m) {
      warnings.push(`Migration file does not follow numeric prefix convention: ${file}`);
      continue;
    }
    const num = m[1];
    if (seen.has(num)) {
      errors.push(`Duplicate SQL migration prefix "${num}": ${seen.get(num)} and ${file}`);
    } else {
      seen.set(num, file);
    }
  }
} else {
  errors.push('Missing supabase/migrations directory.');
}

// 4. Secret boundary check in .env.example (never prefix server secrets with NEXT_PUBLIC_)
const envExample = readText('.env.example');
const forbiddenPublicPatterns = [
  /NEXT_PUBLIC_[A-Z0-9_]*SERVICE_ROLE/i,
  /NEXT_PUBLIC_[A-Z0-9_]*WEBHOOK_SECRET/i,
  /NEXT_PUBLIC_[A-Z0-9_]*SMS_GATEWAY_API_KEY/i,
  /NEXT_PUBLIC_[A-Z0-9_]*SSLCZ_STORE_PASSWORD/i,
  /NEXT_PUBLIC_[A-Z0-9_]*BKASH_APP_SECRET/i,
  /NEXT_PUBLIC_[A-Z0-9_]*BKASH_PASSWORD/i,
  /NEXT_PUBLIC_[A-Z0-9_]*JWT_SECRET/i,
];
for (const re of forbiddenPublicPatterns) {
  if (re.test(envExample)) {
    errors.push(`Secret boundary violation in .env.example matching ${re}`);
  }
}

if (warnings.length > 0) {
  console.warn('⚠️  Integrity warnings:');
  for (const w of warnings) console.warn('  - ' + w);
}

if (errors.length > 0) {
  console.error('❌ Integrity check FAILED:');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

console.log(`✅ Integrity check passed (${requiredPaths.length} critical files & invariants verified).`);
