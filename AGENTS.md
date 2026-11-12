# AGENTS.md - Permanent Operating Instructions for AI Agents

> **CRITICAL DIRECTIVE**: You MUST follow this protocol in every session. DO NOT scan the whole repository. Always read this file and `/PROJECT_INDEX.md` first.

---

## 1. Fast-Path Workflow (Mandatory)

```
Step 1: Read /AGENTS.md & /PROJECT_INDEX.md
           ↓
Step 2: Lookup Target Area in PROJECT_INDEX.md Task-to-Doc Matrix
           ↓
Step 3: Read ONLY the task-relevant doc (/docs/...) and relevant source file(s)
           ↓
Step 4: Implement requested changes directly with surgical precision
           ↓
Step 5: Verify build (compile_applet + lint_applet co-executed)
           ↓
Step 6: Update affected documentation if features, data model, or rules changed
```

---

## 2. Core Rules & Constraints

1. **Zero Full-Repo Scans**:
   - Never run unbounded recursive searches, `find .`, or mass file reads.
   - Use `/PROJECT_INDEX.md` to locate the exact 1–3 files needed for the task.
2. **Preserve Architecture & Stack**:
   - Next.js 15+ (App Router), React 19, TypeScript, Tailwind CSS v4, Motion, Lucide React.
   - Dual data layer: Supabase PostgreSQL + Local unified store (`/src/lib/data/school-store.ts`) for resilient offline-first fallback and instant cross-tab sync.
   - Never add duplicate dependencies or introduce breaking changes to existing routes or admin workflows.
3. **Preserve Strict Truth & Institutional Integrity**:
   - Madanpur Rahmania High School (EIIN: 112380, BISE Dhaka Center Code: 848, Est. 1937, Bandar, Narayanganj).
   - Never fabricate staff, founder claims, board affiliations, or fake phone numbers. All 33 staff members and center records are drawn from verified primary documents.
4. **Build & Verification Standard**:
   - For Web/Node.js apps: On final verification, co-execute `compile_applet` and `lint_applet` together in the same response.
   - If `.next` gets corrupted or locked due to simultaneous dev server runs, clear `.next` via `rm -rf .next` before compiling.
5. **Keep Documentation In Sync**:
   - When a task adds or modifies a feature, route, schema, or UI rule, update the matching file in `/docs/` during the same turn.
6. **Minimal Explanations**:
   - Provide concise, user-focused summaries upon completion. No verbose chatter.

---

## 3. Documentation Map

| Area / Question | Authoritative File |
|---|---|
| Project Architecture & Technology | `/docs/TECHNICAL.md` |
| Features, Routes & User Workflows | `/docs/FEATURES.md` |
| Design Tokens, Typography & UI Rules | `/docs/DESIGN.md` |
| Database Tables, RLS & Schema | `/docs/DATA_MODEL.md` |
| Architectural Decisions & Fixed Invariants | `/docs/DECISIONS.md` |
| Project Map & Task Lookup Matrix | `/PROJECT_INDEX.md` |
