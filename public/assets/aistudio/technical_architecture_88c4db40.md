# Next.js Technical Architecture & Stack Specification

## 1. Recommended Production Technology Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                          PRESENTATION LAYER                            │
│  Next.js 15+ (App Router) • React 19 • TypeScript 5+ • Tailwind CSS v4 │
│  Lucide React Icons • Framer Motion (Micro-interactions)              │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                    INTERNATIONALIZATION & ACCESSIBILITY                 │
│  next-intl (Routing & Translation) • Radix UI Primitives (a11y)        │
│  Hind Siliguri / Noto Sans Bengali (Google Fonts Optimization)         │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                       DATA & CONTENT MANAGEMENT                        │
│  Static Site Generation (SSG) + Incremental Static Regeneration (ISR)  │
│  Content Source: Headless CMS (Payload / Strapi) or MDX/Git-Backed DB │
│  Cloud Object Storage: S3-Compatible Storage for PDF Notices & Media   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                     INFRASTRUCTURE & HOSTING                           │
│  Edge CDN Deployment (Vercel / Cloudflare Pages / Local BD VPS)       │
│  DNS: Cloudflare with Automated SSL, DDoS Protection, & Edge Caching   │
└────────────────────────────────────────────────────────────────────────┘
```

## 2. Rendering Strategies by Page Type
1. **SSG (Static Site Generation):** Static informational pages (`/about`, `/history`, `/facilities`, `/campus`). Compiled at build time for near-instant edge delivery.
2. **ISR (Incremental Static Regeneration):** Notices and galleries (`/notices`, `/gallery`). Revalidated automatically when updates are published without full redeployment.
3. **Client-Side Hydration:** Language toggles, mobile drawer navigation, accessible text-resizing tools.
