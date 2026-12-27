<div align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=0:0B1220,45:172554,100:2563EB&height=180&section=header&text=Madanpur%20Rahmania%20High%20School&fontSize=32&fontColor=F8FAFC&fontAlignY=38&desc=Institutional%20Portal%20%7C%20School%20Management%20System&descAlignY=60&descSize=14" width="100%" alt="Madanpur Rahmania High School — institutional portal" />
  <p><strong>A digital portal for school information, academic communication, admissions and administration.</strong></p>
  <p><a href="https://mrhsedubd.vercel.app">Live Portal</a> · <a href="https://github.com/alredowanahmed/mrhs">Source</a></p>
  <p><img src="https://img.shields.io/badge/Next.js-15-111827?style=flat-square&logo=nextdotjs" alt="Next.js 15" /> <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react" alt="React 19" /> <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript" alt="TypeScript" /> <img src="https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=flat-square&logo=supabase" alt="Supabase" /></p>
</div>

## Overview

**Madanpur Rahmania High School (MRHS)** is an institutional website and school-management project for the school in Madanpur, Bandar, Narayanganj, Bangladesh.

The application combines public-facing school information with digital workflows for notices, admissions, academic resources, and administrative operations. Its documentation is organized to help contributors find the relevant design, feature, data-model, and technical references before making changes.

## Institution at a glance

| Detail | Information |
|---|---|
| Institution | Madanpur Rahmania High School |
| Bengali name | মদনপুর রহমানিয়া উচ্চ বিদ্যালয় |
| Location | Madanpur, Bandar, Narayanganj, Bangladesh |
| EIIN | 112380 |
| Dhaka Board Center Code | 848 |
| Established | 1937 |

## Platform areas

The repository's feature inventory documents the following areas. Refer to [docs/FEATURES.md](docs/FEATURES.md) for implementation status and source references.

| Area | Purpose |
|---|---|
| School information | History, mission, vision and institutional profile |
| Notices | Noticeboard, search, categories and downloadable documents |
| Admissions | Online admission information and application workflow |
| Academics | Academic streams, calendar and examination information |
| Teachers and staff | Institutional profiles and administration workflows |
| Downloads | School resources and document access |
| Portals and administration | Role-based management and school operations |
| Localization | Bengali and English content support |

## Technology

- Next.js 15 App Router
- React 19
- TypeScript 5.9
- Tailwind CSS 4
- Supabase SSR, PostgreSQL, Auth and Storage
- QR-code utilities for supported workflows

## Documentation

| Document | What it covers |
|---|---|
| [docs/FEATURES.md](docs/FEATURES.md) | Feature inventory and implementation status |
| [docs/DESIGN.md](docs/DESIGN.md) | Visual system and interface guidance |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Data structures and database model |
| [docs/TECHNICAL.md](docs/TECHNICAL.md) | Application architecture and environment |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Recorded technical decisions |

Start with [PROJECT_INDEX.md](PROJECT_INDEX.md) for a task-to-document lookup guide.

## Local development

**Requirements:** Node.js 20+ recommended and Bun (the repository includes a Bun lockfile).

```bash
git clone https://github.com/alredowanahmed/mrhs.git
cd mrhs
bun install
cp .env.example .env.local
bun run dev
```

Use the supplied environment example to configure Supabase. Never commit real API keys or service-role credentials.

Useful scripts:

| Command | Purpose |
|---|---|
| `bun run dev` | Start the development server |
| `bun run build` | Build the production application |
| `bun run start` | Start the production server |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Run the configured type check |

## Data protection and governance

School systems may process student, guardian, and staff information. Apply least-privilege access, server-side authorization, Supabase Row Level Security, data minimization, secure backups, and appropriate consent/retention policies. Do not expose personal records in screenshots, public issues, or demo environments.

## Live portal

[mrhsedubd.vercel.app](https://mrhsedubd.vercel.app)

## Maintainer

Project maintained by **Protex** · [GitHub profile](https://github.com/alredowanahmed)
